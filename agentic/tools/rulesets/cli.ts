#!/usr/bin/env bun
import { spawnSync } from "node:child_process";
import { desiredRuleset, ruleDiff, RULESET_NAME, settingsDiff, verified, type Rule, type Ruleset } from "./rulesets.ts";
import { SLUG } from "../verify/verify.ts";

const USAGE = `Usage: rulesets <plan | apply> <owner/repo>

Inspect the "${RULESET_NAME}" ruleset on the default branch of a GitHub.com repository.
The baseline protects against deletion and force-pushes and requires linear history.

plan   Report missing and additional protections without writing.
apply  With explicit authorization, create a missing baseline and check the active rules.
       Existing policies are never replaced. Resolve incompatible rules separately.

Exit 0 success, 1 unavailable or incompatible state, 2 usage, 3 rulesets unavailable.
`;

function fail(message: string, code = 1): never {
	console.error(`rulesets: ${message}`);
	process.exit(code);
}

function gh<T>(args: string[], input?: Ruleset): T {
	const result = spawnSync("gh", ["api", ...args, "--hostname", "github.com"], {
		input: JSON.stringify(input), encoding: "utf8", timeout: 30_000,
	});
	if (result.error) fail(result.error.message);
	if (result.status !== 0) fail(result.stderr.trim() || "GitHub request failed", /HTTP 403/.test(result.stderr) ? 3 : 1);
	return JSON.parse(result.stdout) as T;
}

const [command, repo, ...extra] = process.argv.slice(2);
if (command === "--help") {
	console.log(USAGE);
	process.exit(0);
}
if (extra.length || !["plan", "apply"].includes(command) || !repo || !SLUG.test(repo)) fail(USAGE, 2);

const path = "repos/" + repo;
const { full_name, default_branch: branch } = gh<{ full_name: string; default_branch: string }>([path]);
if (full_name?.toLowerCase() !== repo.toLowerCase() || !branch) fail("repository moved or has no default branch");

type Stored = Ruleset & { id: number; source: string; source_type: string };
const pages = gh<Stored[][]>([path + "/rulesets", "--paginate", "--slurp"]);
if (!pages.length || !pages.every(Array.isArray)) fail("incomplete rulesets response");
const matches = pages.flat().filter(item => item.name === RULESET_NAME);
if (matches.length > 1) fail("ambiguous ruleset name");
const desired = desiredRuleset();
console.log(`${repo} (${branch}) ${RULESET_NAME}`);
if (!matches.length && command === "plan") {
	console.log("Missing baseline", desired.rules.map(r => r.type).join(", "));
	process.exit(0);
}

function checkId(id: number) {
	if (!Number.isSafeInteger(id) || id < 1) fail("invalid ruleset ID");
	return id;
}

const current = matches.length
	? gh<Stored>([path + "/rulesets/" + checkId(matches[0].id)])
	: gh<Stored>(["-X", "POST", path + "/rulesets", "--input", "-"], desired);
const id = checkId(current.id);
if (current.name !== RULESET_NAME || current.target !== "branch" || current.source_type !== "Repository" ||
	current.source?.toLowerCase() !== repo.toLowerCase() || (matches.length && matches[0].id !== id)) fail("ruleset target differs");

const { add, additional } = ruleDiff(current.rules, desired.rules);
const differences = [...settingsDiff(current, desired), ...add];
if (additional.length) console.log("Preserving additional rules", additional.join(", "));
if (differences.length) {
	console.log("Differences", differences.join(", "));
	if (command === "apply") fail("review existing policy separately");
} else if (command === "apply") {
	const rules = gh<(Rule & { ruleset_id: number })[]>([path + "/rules/branches/" + encodeURIComponent(branch)]);
	if (!verified(rules.filter(rule => rule.ruleset_id === id), desired.rules)) fail("baseline rules are not active on " + branch);
	console.log("Verified ruleset", id);
} else console.log("Baseline configured");
