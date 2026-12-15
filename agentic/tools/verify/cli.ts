#!/usr/bin/env bun
import { spawnSync } from "node:child_process";
import { blockers, readinessQuery } from "./ready.ts";
import { openStore } from "../../vendor/orch/store.ts";
import { changedPaths, countersignEvidence, evidenceCell, gate, githubSlug, isVerdict, orchStore, patchIdOf, POLICY_PATHS, policyFiles, policyRefusal, readLedger, VERDICTS } from "./verify.ts";

const USAGE = `Usage: verify <record | status | ready> <pr> [options]

Record and check verdicts in the merge ledger, kept in git's common directory. A ledger pass alone
does not establish CI, independent review or permission to land.

  record <pr> --verdict <verdict> --evidence <path or https URL> [--patch <patch ID>] [--repo owner/repo]
      Run only as a fresh verifier that did not write the change, after running the repository's
      verification skill against the pull request's head. Writes the ledger row bound to the
      head SHA and patch ID (git patch-id --verbatim, so whitespace counts). Local only: it
      publishes nothing.
      Verdicts: ${VERDICTS.join(", ")}.
      A pull request whose diff touches a policy path sets the verification policy its own verdict
      rests on: record refuses every passing verdict for it but countersigned. Policy paths (a
      trailing / covers everything below it, * matches within one path segment, case ignored):
        ${POLICY_PATHS.join("\n        ")}
      countersigned is the coordinator's, not the verifier's: it records the user's approval in
      words of a pull request a fresh verifier marked verifier-blocked, and is refused unless a
      verifier-blocked verdict covers the same patch and --patch names that patch in full: the
      patch ID shown to the user with the head they approved. A changed patch needs new words from
      the user. Its evidence cites the user's message; record appends the blocked verdict's
      verifier ID and evidence to it, since the countersign replaces that row.
  ready <pr> --head <full SHA>
      Read-only preflight for the origin repository. Requires a passing local verdict,
      green CI, clean merge state, resolved threads and independent GitHub approval
      of this exact revision. Never publishes, merges or grants permission.
  status <pr> [--repo owner/repo]
      Shows whether the verdict for the current head passes and still covers its patch. A new
      push, rebase, or changed patch voids it. For a pull request whose diff touches a policy path,
      only countersigned passes, however the row was written.

Exit status: 0 done (status: a passing verdict covers the head and its patch), 1 failure or no
passing verdict, 2 usage error.
`;

function run(command: string, args: string[], input?: string): string {
	const result = spawnSync(command, args, { input, encoding: "utf8" });
	if (result.status !== 0) throw new Error(`${command} ${args.join(" ")}: ${(result.stderr || result.stdout).trim()}`);
	return result.stdout;
}

function git(args: string[]): string | undefined {
	const result = spawnSync("git", args, { encoding: "utf8" });
	return result.status === 0 ? result.stdout.trim() || undefined : undefined;
}

function option(args: string[], name: string): string | undefined {
	const index = args.indexOf(name);
	return index === -1 ? undefined : args[index + 1];
}

async function main(args: string[]): Promise<number> {
	const [command, prArg] = args;
	if (args.includes("--help")) return console.log(USAGE), 0;
	const pr = Number(prArg);
	if (!["record", "status", "ready"].includes(command) || !Number.isSafeInteger(pr) || pr <= 0) return console.error(USAGE), 2;

	const commonDir = git(["rev-parse", "--path-format=absolute", "--git-common-dir"]);
	if (!commonDir) throw new Error("run inside the repository's checkout; the ledger lives in its git directory");
	const origin = git(["remote", "get-url", "origin"]);
	const slug = option(args, "--repo") ?? (origin ? githubSlug(origin) : undefined);
	if (!slug || !/^[\w.-]+\/[\w.-]+$/.test(slug)) throw new Error("cannot tell the GitHub repository; pass --repo owner/repo");
	const expected = option(args, "--head");
	if (command === "ready" && (!expected || !/^[0-9a-f]{40}$/.test(expected) || !origin || githubSlug(origin) !== slug)) {
		return console.error("ready requires --head <full SHA> and the current repository origin"), 2;
	}
	const store = orchStore(commonDir);

	const readHead = () => JSON.parse(run("gh", ["pr", "view", String(pr), "-R", slug, "--json", "headRefOid,headRefName,state"])) as { headRefOid: string; headRefName: string; state: string };

	const head = readHead();
	if (!/^[0-9a-f]{40}$/.test(head.headRefOid)) throw new Error("missing or invalid pull request revision");
	// gh resolves a PR number separately for each request. A rebase can preserve the patch ID.
	const diff = (): string => {
		const text = run("gh", ["pr", "diff", String(pr), "-R", slug]);
		const after = readHead();
		if (after.headRefOid !== head.headRefOid || after.state !== head.state) {
			throw new Error(`${slug}#${pr} changed while reading the diff. Recheck the current head before retrying.`);
		}
		return text;
	};

	if (command === "status" || command === "ready") {
		if (command === "ready" && head.headRefOid !== expected) throw new Error("head changed before preflight");
		const result = gate(readLedger(store), pr, head.headRefOid, () => {
			// The patch and the policy files come from one fetch of the diff, as in record.
			const text = diff();
			return { patchId: patchIdOf(text), policyFiles: policyFiles(changedPaths(text)) };
		});
		const state = result.patchChanged ? "void, patch changed" : result.policyRefused ? "fail, the pull request changes the verification policy, so only countersigned passes" : result.state;
		console.log(`${slug}#${pr} (${head.state}, ${head.headRefName} at ${head.headRefOid.slice(0, 12)}): ledger ${state}${result.verdict ? ` (${result.verdict} on ${result.sha?.slice(0, 12)})` : ""}`);
		if (command === "ready" && expected) {
			const [owner, repo] = slug.split("/");
			const response = JSON.parse(run("gh", ["api", "graphql", "-f", "query=" + readinessQuery,
				"-f", "owner=" + owner, "-f", "repo=" + repo, "-F", "number=" + pr]));
			const snapshot = response.data?.repository?.pullRequest;
			if (!snapshot || response.errors?.length) throw new Error("incomplete GitHub preflight");
			const failed = blockers(expected, result, snapshot);
			if (failed.length) return console.error("Blocked: " + failed.join(", ")), 1;
			console.log("Checks passed for " + expected + ". No action taken. Confirm scope and use a conditional merge.");
			return 0;
		}
		return result.state === "pass" ? 0 : 1;
	}

	if (head.state !== "OPEN") throw new Error(`${slug}#${pr} is ${head.state}; verdicts are for open pull requests`);

	const verdict = option(args, "--verdict");
	const evidence = option(args, "--evidence");
	if (!verdict || !isVerdict(verdict) || !evidence || (verdict !== "countersigned" && args.includes("--patch"))) return console.error(USAGE), 2;
	// The patch and the policy files come from one fetch of the diff, so they describe the same patch.
	const diffText = diff();
	const patch = patchIdOf(diffText);
	const refusal = policyRefusal(verdict, policyFiles(changedPaths(diffText)));
	if (refusal) throw new Error(`${slug}#${pr}: ${refusal}`);
	let recorded = evidence;
	if (verdict === "countersigned") {
		const signed = countersignEvidence(readLedger(store), pr, head.headRefOid, patch, option(args, "--patch"), evidence);
		if (!signed.ok) throw new Error(`${slug}#${pr}: ${signed.reason}`);
		recorded = signed.evidence;
	}

	const ledger = openStore(store);
	try {
		// Idempotent: a repository's first verdict creates its store.
		await ledger.init();
		await ledger.ledger.record({ pr, sha: head.headRefOid, verdict, evidence: evidenceCell(recorded, patch), verifier: process.env.AGENTIC_AGENT_ID ?? "agentic-verify" });
	} finally {
		await ledger.close();
	}
	console.log(`${slug}#${pr}: recorded ${verdict} on ${head.headRefOid.slice(0, 12)} (patch ${patch.slice(0, 12)}); check it before merging with "agentic verify status ${pr}"`);
	return 0;
}

if (import.meta.main) {
	try {
		process.exit(await main(process.argv.slice(2)));
	} catch (error) {
		console.error(`verify: ${(error as Error).message}`);
		process.exit(1);
	}
}
