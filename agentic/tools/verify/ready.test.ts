import { expect, test } from "bun:test";
import { blockers, fetchSnapshot, readSnapshot, type Snapshot } from "./ready.ts";
import { revision, review, snapshot } from "./fixtures.ts";
import type { Check } from "./verify.ts";

const local: Check = { state: "pass", verdict: "unit-test-verified", risk: "routine" };
const check = (pr: Snapshot, high = false) => blockers(revision, local, pr, { high });

test("routine work can finish without a second account, subject to repository policy", () => {
	const pr = snapshot();
	expect(check(pr)).toEqual([]);
	pr.reviewDecision = "REVIEW_REQUIRED";
	expect(check(pr).length).toBeGreaterThan(0);
	pr.reviewDecision = "APPROVED";
	pr.latestOpinionatedReviews.nodes.push(review());
	expect(check(pr)).toEqual([]);
	pr.latestOpinionatedReviews.nodes[0].state = "CHANGES_REQUESTED";
	expect(check(pr).join()).toContain("contested");
});

test("consequential work requires current independent evidence", () => {
	const pr = snapshot();
	expect(check(pr, true).join()).toContain("independent");
	expect(blockers(revision, { ...local, risk: "high" }, pr).join()).toContain("independent");
	const stale = review(revision.base);
	for (const item of [stale, { ...review(), author: { login: "Author", __typename: "User" } },
		{ ...review(), author: { login: "other", __typename: "Bot" } }, { ...review(), state: "DISMISSED" }]) {
		pr.latestOpinionatedReviews.nodes = [item];
		expect(check(pr, true).join()).toContain("independent");
	}
	pr.latestOpinionatedReviews.nodes = [review()];
	expect(check(pr, true)).toEqual([]);
	pr.latestOpinionatedReviews.nodes.length = 0;
	const signed: Check = { state: "pass", verdict: "countersigned", risk: "high" };
	expect(blockers(revision, signed, pr)).toEqual([]);
	pr.reviewDecision = "REVIEW_REQUIRED";
	expect(blockers(revision, signed, pr).length).toBeGreaterThan(0);
});

test("no CI needs an explicit absence, passing local evidence and clean protection state", () => {
	const pr = snapshot();
	const commit = pr.commits.nodes[0].commit;
	commit.statusCheckRollup = null;
	expect(check(pr).join()).toContain("absent");
	const checkAbsent = (state: Check["state"]) => blockers(revision, { ...local, state }, pr, { noCI: true });
	expect(checkAbsent("pass")).toEqual([]);
	for (const state of ["none", "void", "fail"] as const) expect(checkAbsent(state).join()).toContain("verification");
	pr.mergeStateStatus = "BLOCKED";
	expect(checkAbsent("pass")).toContain("merge state BLOCKED");
});

const cases: Record<string, (p: Snapshot) => void> = {
	draft: p => p.isDraft = true,
	closed: p => p.state = "CLOSED",
	conflict: p => p.mergeStateStatus = "DIRTY",
	unknown: p => p.mergeStateStatus = "UNKNOWN",
	base: p => p.baseRefOid = revision.head,
	retarget: p => p.baseRefName = "other",
	rebase: p => p.headRefOid = revision.base,
	delayed: p => p.commits.nodes[0].commit.oid = revision.base,
	empty: p => p.commits.nodes[0].commit.statusCheckRollup!.contexts.totalCount = 0,
	pending: p => p.commits.nodes[0].commit.statusCheckRollup!.state = "PENDING",
	failure: p => p.commits.nodes[0].commit.statusCheckRollup!.state = "FAILURE",
	unresolved: p => p.reviewThreads.nodes.push({ id: "open", isResolved: false }),
	truncated: p => p.latestOpinionatedReviews.pageInfo.hasNextPage = true,
	missingThreads: p => p.reviewThreads.pageInfo.hasNextPage = true,
	requested: p => p.reviewDecision = "CHANGES_REQUESTED",
};
for (const [name, alter] of Object.entries(cases)) {
	test("a passing test still blocks on " + name, () => {
		const pr = snapshot();
		alter(pr);
		expect(blockers(revision, local, pr, { noCI: true }).length).toBeGreaterThan(0);
	});
}

test("a partial GraphQL response cannot pass", () => {
	const valid = { data: { repository: { pullRequest: snapshot() } } };
	expect(readSnapshot(JSON.stringify(valid))).toEqual(snapshot());
	for (const data of [{}, { ...valid, errors: [{}] }, { data: { repository: { pullRequest: { headRefOid: revision.head } } } }]) {
		expect(() => readSnapshot(JSON.stringify(data))).toThrow("Incomplete");
	}
});

function pages() {
	const first = snapshot();
	const next = snapshot();
	for (const pr of [first, next]) {
		const start = pr === first ? 0 : 100;
		const ids = Array.from({ length: start ? 1 : 100 }, (_, i) => String(i + start));
		pr.reviewThreads = {
			totalCount: 101, pageInfo: { hasNextPage: !start, endCursor: start ? null : "t1" },
			nodes: ids.map(id => ({ id, isResolved: true })),
		};
		pr.latestOpinionatedReviews = {
			totalCount: 101, pageInfo: { hasNextPage: !start, endCursor: start ? null : "r1" },
			nodes: ids.map(id => ({ ...review(start ? revision.head : revision.base), id })),
		};
	}
	return [first, next];
}

async function fetchPages(...pages: Snapshot[]) {
	const calls: string[][] = [];
	const result = await fetchSnapshot(revision, undefined, async args => {
		calls.push(args);
		return JSON.stringify({ data: { repository: { pullRequest: pages.shift() } } });
	});
	return { result, calls };
}

test("a current approval and unresolved feedback can each be on the second page", async () => {
	const [first, next] = pages();
	const { result, calls } = await fetchPages(first, next);
	expect(calls).toHaveLength(2);
	expect(calls[1]).toContain("threads=t1");
	expect(calls[1]).toContain("reviews=r1");
	expect(result.reviewThreads.nodes).toHaveLength(101);
	expect(check(result, true)).toEqual([]);
	next.reviewThreads.nodes[0].isResolved = false;
	expect(check((await fetchPages(first, next)).result).join()).toContain("threads");
	next.reviewThreads.nodes[0].isResolved = true;
	next.latestOpinionatedReviews.nodes[0].state = "CHANGES_REQUESTED";
	expect(check((await fetchPages(first, next)).result).join()).toContain("contested");
});

test("the two review connections finish independently", async () => {
	for (const field of ["latestOpinionatedReviews", "reviewThreads"] as const) {
		const [first, next] = pages();
		for (const item of [first, next]) {
			item[field].nodes = [];
			item[field].pageInfo.hasNextPage = false;
			item[field].totalCount = 0;
		}
		const { result, calls } = await fetchPages(first, next);
		expect(calls).toHaveLength(2);
		expect(result[field].nodes).toEqual([]);
		expect(check(result)).toEqual([]);
	}
});

test("pagination rejects a changed target, incomplete results and repeated pages", async () => {
	for (const change of [
		{ baseRefName: "release" }, { baseRefOid: revision.head }, { headRefOid: revision.base }, { state: "CLOSED" },
	]) {
		const [first, next] = pages();
		await expect(fetchPages(first, Object.assign(next, change))).rejects.toThrow("changed");
	}
	const [first, next] = pages();
	await expect(fetchPages(first, first)).rejects.toThrow();
	first.reviewThreads.pageInfo.endCursor = null;
	await expect(fetchPages(first, next)).rejects.toThrow();
	first.reviewThreads.pageInfo.endCursor = "t1";
	next.latestOpinionatedReviews.nodes[0].id = "1";
	await expect(fetchPages(first, next)).rejects.toThrow();
	next.latestOpinionatedReviews.nodes.length = 0;
	await expect(fetchPages(first, next)).rejects.toThrow();
	next.latestOpinionatedReviews.totalCount = 100;
	await expect(fetchPages(first, next)).rejects.toThrow();
});
