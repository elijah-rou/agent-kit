import type { Snapshot } from "./ready.ts";
import type { Revision } from "./verify.ts";

export const revision: Revision = {
	repo: "org/app", pr: 7, target: "main",
	base: "a".repeat(40), head: "b".repeat(40), patch: "c".repeat(40),
};

export function snapshot(ref = revision): Snapshot {
	return {
		headRefOid: ref.head, baseRefOid: ref.base, baseRefName: ref.target, state: "OPEN", isDraft: false,
		mergeStateStatus: "CLEAN", author: { login: "author" }, reviewDecision: null,
		commits: { nodes: [{ commit: { oid: ref.head, statusCheckRollup: { state: "SUCCESS", contexts: { totalCount: 2 } } } }] },
		reviewThreads: { pageInfo: { hasNextPage: false }, nodes: [] },
		latestOpinionatedReviews: { pageInfo: { hasNextPage: false }, nodes: [] },
	};
}

export function review(oid = revision.head) {
	return { state: "APPROVED", author: { login: "peer", __typename: "User" }, commit: { oid } };
}
