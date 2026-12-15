import { expect, test } from "bun:test";
import { blockers, type Snapshot } from "./ready.ts";
import { gate, evidenceCell } from "./verify.ts";

const a = "a".repeat(40);
const b = "b".repeat(40);
const patchId = "c".repeat(40);
const verdict = (sha: string) => ({
	pr: 7, sha, verifier: "verifier", verdict: "unit-test-verified", evidence: evidenceCell("tests.log", patchId),
});
const page = <T>(nodes: T[]) => ({ pageInfo: { hasNextPage: false }, nodes });

function approved(oid: string): Snapshot {
	return {
		headRefOid: oid, state: "OPEN", isDraft: false, mergeStateStatus: "CLEAN",
		author: { login: "author" }, reviewDecision: "APPROVED",
		commits: { nodes: [{ commit: { oid, statusCheckRollup: { state: "SUCCESS", contexts: { totalCount: 2 } } } }] },
		reviewThreads: page([]),
		latestOpinionatedReviews: page([{
			state: "APPROVED", commit: { oid }, author: { login: "reviewer" },
		}]),
	};
}

test("replay a passing product check, late rejection, rebase and delayed green result", () => {
	const rows = [verdict(a)];
	const check = (sha: string, pr: Snapshot) => blockers(sha, gate(rows, 7, sha, () => ({ patchId, policyFiles: [] })), pr);
	const first = approved(a);
	const reviews = first.latestOpinionatedReviews.nodes;
	const review = reviews.pop()!;
	expect(check(a, first).join()).toContain("approval");
	reviews.push({ ...review, state: "CHANGES_REQUESTED" });
	expect(check(a, first).join()).toContain("approval");
	const next = approved(b);
	expect(check(a, next).join()).toContain("head changed");
	expect(check(b, next).join()).toContain("verification");
	rows.push(verdict(b));
	next.commits = first.commits;
	expect(check(b, next).join()).toContain("head changed");
	next.commits = approved(b).commits;
	next.latestOpinionatedReviews.nodes = [review];
	expect(check(b, next).join()).toContain("approval");
	next.latestOpinionatedReviews = approved(b).latestOpinionatedReviews;
	expect(check(b, next)).toEqual([]);
	expect(check(b, next)).toEqual([]);
	expect(rows).toHaveLength(2);
});

const cases: Record<string, (p: Snapshot) => void> = {
	draft: p => p.isDraft = true,
	closed: p => p.state = "CLOSED",
	conflict: p => p.mergeStateStatus = "DIRTY",
	unknown: p => p.mergeStateStatus = "UNKNOWN",
	missingCI: p => p.commits.nodes[0].commit.statusCheckRollup = null,
	empty: p => p.commits.nodes[0].commit.statusCheckRollup!.contexts.totalCount = 0,
	pending: p => p.commits.nodes[0].commit.statusCheckRollup!.state = "PENDING",
	failure: p => p.commits.nodes[0].commit.statusCheckRollup!.state = "FAILURE",
	self: p => p.author = { login: "Reviewer" },
	unresolved: p => p.reviewThreads.nodes.push({ isResolved: false }),
	truncated: p => p.latestOpinionatedReviews.pageInfo.hasNextPage = true,
	missingThreads: p => p.reviewThreads.pageInfo.hasNextPage = true,
	requested: p => p.reviewDecision = "CHANGES_REQUESTED",
};
for (const [name, alter] of Object.entries(cases)) {
	test("green product verification still blocks on " + name, () => {
		const pr = approved(a);
		alter(pr);
		const result = gate([verdict(a)], 7, a, () => ({ patchId, policyFiles: [] }));
		expect(blockers(a, result, pr).length).toBeGreaterThan(0);
	});
}
