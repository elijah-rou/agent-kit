import type { Check, Revision } from "./verify.ts";

export const readinessQuery = `
query($owner:String!, $repo:String!, $number:Int!) {
  repository(owner:$owner, name:$repo) {
    pullRequest(number:$number) {
      state isDraft headRefOid baseRefOid baseRefName mergeStateStatus reviewDecision author { login }
      commits(last:1) { nodes { commit { oid statusCheckRollup { state contexts { totalCount } } } } }
      latestOpinionatedReviews(first:100) {
        pageInfo { hasNextPage }
        nodes { state author { login __typename } commit { oid } }
      }
      reviewThreads(first:100) { pageInfo { hasNextPage } nodes { isResolved } }
    }
  }
}
`;

type Page<T> = { pageInfo: { hasNextPage: boolean }; nodes: T[] };
type Review = { state: string; author: { login: string; __typename: string } | null; commit: { oid: string } | null };

export interface Snapshot {
	state: string;
	isDraft: boolean;
	headRefOid: string;
	baseRefOid: string;
	baseRefName: string;
	mergeStateStatus: string;
	reviewDecision: string | null;
	author: { login: string } | null;
	commits: { nodes: { commit: { oid: string; statusCheckRollup: { state: string; contexts: { totalCount: number } } | null } }[] };
	latestOpinionatedReviews: Page<Review>;
	reviewThreads: Page<{ isResolved: boolean }>;
}

export function queryArgs(slug: string, pr: number) {
	const [owner, repo] = slug.split("/");
	return ["api", "graphql", "--hostname", "github.com", "-f", "query=" + readinessQuery, "-f", "owner=" + owner, "-f", "repo=" + repo, "-F", "number=" + pr];
}

export function readSnapshot(text: string): Snapshot {
	const response = JSON.parse(text);
	const pr = response.data?.repository?.pullRequest;
	if (!pr || response.errors?.length || !["OPEN", "CLOSED", "MERGED"].includes(pr.state) ||
		typeof pr.isDraft !== "boolean" || !pr.headRefOid || !pr.baseRefOid || !pr.baseRefName ||
		!Array.isArray(pr.commits?.nodes) || !Array.isArray(pr.reviewThreads?.nodes) ||
		!Array.isArray(pr.latestOpinionatedReviews?.nodes)) throw new Error("Incomplete GitHub response");
	return pr;
}

export function checks(expected: string, pr: Snapshot) {
	const commit = pr.commits.nodes[0]?.commit;
	if (pr.commits.nodes.length !== 1 || pr.headRefOid !== expected || commit?.oid !== expected) return "changed";
	const rollup = commit.statusCheckRollup;
	if (rollup === null) return "absent";
	if (!Number.isSafeInteger(rollup?.contexts?.totalCount) || rollup.contexts.totalCount < 1) return "incomplete";
	switch (rollup.state) {
		case "SUCCESS": return "passed";
		case "PENDING": case "EXPECTED": return "pending";
		case "FAILURE": case "ERROR": return "failed";
		default: return "incomplete";
	}
}

export function reviewBlockers(pr: Snapshot) {
	const reasons: string[] = [];
	const threads = pr.reviewThreads;
	if (threads.pageInfo.hasNextPage !== false || threads.nodes.some(t => t.isResolved !== true)) reasons.push("open or incomplete threads");
	const reviews = pr.latestOpinionatedReviews;
	if (reviews.pageInfo.hasNextPage !== false || reviews.nodes.some(r => !["APPROVED", "DISMISSED"].includes(r.state))
		|| (pr.reviewDecision !== null && pr.reviewDecision !== "APPROVED")) reasons.push("pending, contested or incomplete review");
	return reasons;
}

export function blockers(revision: Revision, local: Check, pr: Snapshot, options: { high?: boolean; noCI?: boolean } = {}) {
	const reasons = reviewBlockers(pr);
	if (local.state !== "pass") reasons.push("missing passing verification for this revision");
	if (pr.state !== "OPEN" || pr.isDraft !== false) reasons.push("expected an open, non-draft PR");
	if (pr.baseRefOid !== revision.base || pr.baseRefName !== revision.target) reasons.push("base changed");
	const ci = checks(revision.head, pr);
	if (ci !== "passed" && !(ci === "absent" && options.noCI)) reasons.push("head or CI " + ci);
	if (pr.mergeStateStatus !== "CLEAN") reasons.push("merge state " + pr.mergeStateStatus);
	if ((options.high || local.risk === "high") && local.verdict !== "countersigned") {
		const author = pr.author?.login.toLowerCase();
		const approval = pr.latestOpinionatedReviews.nodes.some(r => r.state === "APPROVED" && r.commit?.oid === revision.head &&
			r.author?.__typename === "User" && r.author.login && r.author.login.toLowerCase() !== author);
		if (!author || !approval) reasons.push("independent review of this head required");
	}
	return reasons;
}
