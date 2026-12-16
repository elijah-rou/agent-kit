#!/usr/bin/env bun
import { parseArgs } from "node:util";
import { blockers, fetchSnapshot } from "./ready.ts";
import { gate, githubSlug, inspectPatch, ledgerPath, KIT_POLICY, POLICY_PATHS, readLedger, record, rejectDuplicates, run, SHA, VERDICTS, type Verdict } from "./verify.ts";

const usage = `Usage: agentic verify <command> PR [options]
  status PR                 Show the prior head and changed fields when local evidence is stale.
  record PR --head SHA --verdict KIND --evidence TEXT [--risk high] [--patch ID]
  ready PR --head SHA [--risk high] [--no-ci]

Run in the repository with origin's PR head and base fetched. Status and ready only read.
Record stores local evidence for an open PR. Use a full SHA. Verdicts:
  ${VERDICTS.join(", ")}
For consequential work set --risk high. Confirm the reviewer is independent.
Use --no-ci only after confirming this repository has no CI for the change.
A countersign needs a blocked verdict and the user's explicit review of the same patch.
Policy paths require a countersign (case-insensitive, * within a segment):
  ${POLICY_PATHS.join("\n  ")}
In Agent Kit also protect:
  ${KIT_POLICY.join("\n  ")}
No command authorizes publication or landing.`;

function parse(args: string[]) {
	const { positionals, values, tokens } = parseArgs({ args, tokens: true, allowPositionals: true, options: {
		head: { type: "string" }, risk: { type: "string" }, verdict: { type: "string" },
		evidence: { type: "string" }, patch: { type: "string" }, "no-ci": { type: "boolean" },
	} });
	rejectDuplicates(tokens);
	const [command, number] = positionals;
	const allowed = command === "ready" ? ["head", "risk", "no-ci"] : command === "record" ? ["head", "risk", "verdict", "evidence", "patch"] : [];
	const invalid = positionals.length !== 2 || !["record", "status", "ready"].includes(command)
		|| !/^[1-9]\d*$/.test(number) || !Number.isSafeInteger(Number(number))
		|| Object.keys(values).some(key => !allowed.includes(key))
		|| (command !== "status" && !SHA.test(values.head ?? ""))
		|| (values.risk !== undefined && values.risk !== "high")
		|| (command === "record" && (!VERDICTS.includes(values.verdict as Verdict) || !values.evidence?.trim()
			|| (values.verdict === "countersigned" ? !SHA.test(values.patch ?? "") : values.patch !== undefined)));
	if (invalid) throw new Error(usage);
	return { command, pr: Number(number), ...values };
}

async function verify(options: ReturnType<typeof parse>) {
	const { command, pr, head: expected, risk, verdict, evidence, patch: approved } = options;
	const git = (...args: string[]) => run("git", args).toString().trim();
	const repo = githubSlug(git("remote", "get-url", "origin"));
	if (!repo) throw new Error("Expected a GitHub origin");
	const file = ledgerPath(git("rev-parse", "--path-format=absolute", "--git-common-dir"));
	const read = () => JSON.parse(run("gh", ["pr", "view", String(pr), "-R", "github.com/" + repo, "--json", "headRefOid,baseRefOid,baseRefName,state"]).toString());
	const before = read();
	const { headRefOid: head, baseRefOid: base, baseRefName: target, state } = before;
	if (!target || !state || (expected && expected !== head)) throw new Error("Missing PR details or head changed");
	if (command !== "status" && state !== "OPEN") throw new Error("PR is " + state);
	const { patch, policy, paths } = inspectPatch(base, head);
	const revision = { repo, pr, head, base, target, patch };
	const after = read();
	if (after.headRefOid !== head || after.baseRefOid !== base || after.baseRefName !== target || after.state !== state) {
		throw new Error("PR changed while reading the diff. Fetch the current revisions and recheck.");
	}
	const high = risk === "high" || paths.some(p =>
		/^(agentic\/tools\/(git-guard|rulesets)(\/|$)|opencode\/git-guard\.ts$|pi\/extensions\/git-interceptor\.ts$)/i.test(p));
	console.log(`${repo}#${pr} ${state} head ${head} base ${target} ${base} patch ${patch}`);
	if (policy.length) {
		const preview = policy.slice(0, 3);
		const omitted = policy.length - preview.length;
		console.log("Verification policy changed", preview.join(", ") + (omitted ? ` (+${omitted} more)` : ""));
	}
	if (command === "record") {
		record(file, revision, !!policy.length, verdict as Verdict, evidence!, high, approved);
		console.log("Recorded locally", verdict);
		return 0;
	}
	const entry = readLedger(file, revision);
	const local = gate(revision, entry, !!policy.length);
	console.log("Local evidence", local.state, local.verdict ?? "", high || policy.length ? "high" : local.risk);
	if (command === "status") {
		if (entry && local.state === "void") {
			const fields = Object.keys(revision) as (keyof typeof revision)[];
			const changed = fields.filter(key => revision[key] !== entry[key]);
			const previous = SHA.test(entry.head) ? entry.head : "(invalid head)";
			console.log("Previous evidence for", previous, "differs in", changed.join(", "));
		}
		return local.state === "pass" ? 0 : 1;
	}
	const snapshot = await fetchSnapshot(revision);
	const reasons = blockers(revision, local, snapshot, { high, noCI: options["no-ci"] });
	if (readLedger(file, revision)?.id !== entry?.id) reasons.push("local evidence changed");
	if (reasons.length) throw new Error(reasons.join(", "));
	console.log("Preflight passed. Confirm authority and condition the merge on", head);
	return 0;
}

if (process.argv[2] === "--help") {
	console.log(usage);
} else {
	let opts;
	try {
		opts = parse(process.argv.slice(2));
	} catch (error) {
		console.error((error as Error).message);
		process.exit(2);
	}
	try {
		process.exitCode = await verify(opts);
	} catch (error) {
		console.error("verify:", (error as Error).message);
		process.exitCode = 1;
	}
}
