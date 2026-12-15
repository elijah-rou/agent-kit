// Read-only evidence for one revision. The caller owns authorization and the conditional merge.
import type { Gate } from "./verify.ts";

export const readinessQuery = `
query($owner:String!, $repo:String!, $number:Int!) {
  repository(owner:$owner, name:$repo) {
    pullRequest(number:$number) {
      state isDraft headRefOid mergeStateStatus reviewDecision author { login }
      commits(last:1) { nodes { commit { oid statusCheckRollup { state contexts { totalCount } } } } }
      latestOpinionatedReviews(first:100) {
        pageInfo { hasNextPage }
        nodes { state author { login } commit { oid } }
      }
      reviewThreads(first:100) { pageInfo { hasNextPage } nodes { isResolved } }
    }
  }
}
`;

type Page<T> = { pageInfo: { hasNextPage: boolean }; nodes: T[] };
type Review = { state: string; author: { login: string } | null; commit: { oid: string } | null };

export interface Snapshot {
	state: string;
	isDraft: boolean;
	headRefOid: string;
	mergeStateStatus: string;
	reviewDecision: string | null;
	author: { login: string } | null;
	commits: { nodes: { commit: { oid: string; statusCheckRollup: { state: string; contexts: { totalCount: number } } | null } }[] };
	latestOpinionatedReviews: Page<Review>;
	reviewThreads: Page<{ isResolved: boolean }>;
}

export function blockers(expected: string, ledger: Gate, pr: Snapshot): string[] {
	const reasons: string[] = [];
	if (pr.state !== "OPEN" || pr.isDraft !== false) reasons.push("not an open, non-draft PR");
	const commit = pr.commits.nodes[0]?.commit;
	if (pr.headRefOid !== expected || commit?.oid !== expected) reasons.push("head changed");
	if (ledger.state !== "pass" || ledger.sha !== expected) reasons.push("missing passing verification for this head");
	if (commit?.statusCheckRollup?.state !== "SUCCESS" || !(commit.statusCheckRollup.contexts.totalCount > 0)) reasons.push("CI absent, pending or failing");
	if (pr.mergeStateStatus !== "CLEAN") reasons.push("merge state is not clean");
	const threads = pr.reviewThreads;
	if (threads.pageInfo.hasNextPage !== false || threads.nodes.some(t => t.isResolved !== true))
		reasons.push("unresolved or incomplete review threads");
	const reviews = pr.latestOpinionatedReviews;
	const author = pr.author?.login.toLowerCase();
	if (reviews.pageInfo.hasNextPage !== false || reviews.nodes.some(r => r.state === "CHANGES_REQUESTED") ||
		(pr.reviewDecision !== null && pr.reviewDecision !== "APPROVED") ||
		!author || !reviews.nodes.some(r => r.state === "APPROVED" && r.commit?.oid === expected &&
			r.author?.login && r.author.login.toLowerCase() !== author)) {
		reasons.push("independent approval for this head missing, incomplete or contested");
	}
	return reasons;
}
