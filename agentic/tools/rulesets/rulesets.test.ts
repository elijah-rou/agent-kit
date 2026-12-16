import { describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import * as rulesets from "./rulesets.ts";
import { desiredRuleset, ruleDiff, settingsDiff, verified } from "./rulesets.ts";

describe("agentic-backstop ruleset", () => {
	test("protects the default branch without bypass and without requiring pull requests or checks", () => {
		const ruleset = desiredRuleset();
		expect(ruleset.bypass_actors).toEqual([]);
		expect(ruleset.conditions.ref_name.include).toEqual(["~DEFAULT_BRANCH"]);
		expect(ruleset.rules.map((rule) => rule.type)).toEqual(["deletion", "non_fast_forward", "required_linear_history"]);
	});

	test("the merge-gate tier is gone: --tier is a usage error before any GitHub call, and no verdict status is required", () => {
		expect("VERDICT_CONTEXT" in rulesets).toBe(false);
		for (const tier of ["merge-gate", "baseline"]) {
			// PATH holds no gh, so reaching GitHub would fail with exit 1, not 2.
			const run = spawnSync(process.execPath, [join(import.meta.dir, "cli.ts"), "plan", "o/r", "--tier", tier], { encoding: "utf8", env: { PATH: "/nonexistent" } });
			expect(run.status).toBe(2);
			expect(run.stderr).toContain("Usage: rulesets <plan | apply> <owner/repo>\n");
		}
	});

	test("the diff reports missing and additional rule types; verification needs every desired type", () => {
		const desired = desiredRuleset().rules;
		expect(ruleDiff([{ type: "deletion" }, { type: "creation" }], desired)).toEqual({ add: ["non_fast_forward", "required_linear_history"], additional: ["creation"] });
		expect(ruleDiff(desired, desired)).toEqual({ add: [], additional: [] });
		expect(ruleDiff([...desired, { type: "pull_request", parameters: { required_approving_review_count: 0 } }, { type: "required_status_checks" }], desired)).toEqual({ add: [], additional: ["pull_request", "required_status_checks"] });
		expect(verified([{ type: "deletion" }, { type: "non_fast_forward" }], desired)).toBe(false);
		expect(verified([{ type: "deletion" }, { type: "non_fast_forward" }, { type: "required_linear_history" }, { type: "pull_request" }], desired)).toBe(true);
	});

	test("a ruleset that is not enforced, can be bypassed, or targets another branch is not up to date", () => {
		const desired = desiredRuleset();
		expect(settingsDiff(desired, desired)).toEqual([]);
		expect(settingsDiff({ ...desired, conditions: { ref_name: { exclude: [], include: ["~DEFAULT_BRANCH"] } } }, desired)).toEqual([]);
		expect(settingsDiff({ ...desired, enforcement: "disabled" }, desired)).toEqual(["enforcement"]);
		expect(settingsDiff({ ...desired, enforcement: "evaluate", bypass_actors: [{ actor_id: 5, actor_type: "RepositoryRole", bypass_mode: "always" }] }, desired)).toEqual(["enforcement", "bypass_actors"]);
		expect(settingsDiff({ ...desired, conditions: { ref_name: { include: ["refs/heads/dev"], exclude: [] } } }, desired)).toEqual(["conditions"]);
		expect(settingsDiff({}, desired)).toEqual(["enforcement", "bypass_actors", "conditions"]);
	});
});

function simulate(mode: string, action = "apply") {
	const dir = mkdtempSync(join(tmpdir(), "rulesets-"));
	const desired = desiredRuleset();
	const stored = { ...desired, id: 7, source: "org/app", source_type: "Repository" };
	if (mode === "extra") stored.rules.push({ type: "pull_request", parameters: { required_approving_review_count: 2 } }, { type: "required_status_checks" });
	if (mode === "changed") stored.conditions.ref_name.include = ["refs/heads/production"];
	const pages = mode === "empty" || mode === "unrelated" ? [[]] : [[], [stored]];
	const active = stored.rules.map(rule => ({ ...rule, ruleset_id: mode === "unrelated" ? 6 : 7 }));
	try {
		writeFileSync(join(dir, "gh"), `#!/bin/sh
set -eu
case " $* " in
 *" -X "*) /bin/cat >>"$HOME/write"; echo '${JSON.stringify(stored)}' ;;
 *"rulesets/7"*) echo '${JSON.stringify(stored)}' ;;
 *"rulesets"*"--slurp"*) echo '${JSON.stringify(pages)}' ;;
 *"rulesets"*) echo '${JSON.stringify(pages.flat())}' ;;
 *"rules/branches/"*) echo '${JSON.stringify(active)}' ;;
 *) echo '{"full_name":"${mode === "redirect" ? "other/app" : "org/app"}","default_branch":"main","visibility":"public"}' ;;
esac
`, { mode: 0o755 });
		const result = spawnSync(process.execPath, [join(import.meta.dir, "cli.ts"), action, "org/app"], {
			env: { PATH: dir, HOME: dir }, encoding: "utf8",
		});
		const file = join(dir, "write");
		return { status: result.status, out: result.stdout + result.stderr, written: existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : null };
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
}

test("applying the baseline leaves stricter checks, required reviews and other targets alone", () => {
	const extra = simulate("extra");
	expect(extra.written).toBeNull();
	expect(extra.status).toBe(0);
	expect(extra.out).toContain("pull_request");
	for (const mode of ["changed", "redirect"]) {
		const result = simulate(mode);
		expect(result.written).toBeNull();
		expect(result.status).toBe(1);
	}
});

test("a plan never writes, creation checks its own active rules and a replay is a no-op", () => {
	expect(simulate("empty", "plan").written).toBeNull();
	const first = simulate("empty");
	expect(first.written).toEqual(desiredRuleset());
	expect(first.status).toBe(0);
	expect(simulate("existing").written).toBeNull();
	expect(simulate("unrelated").status).toBe(1);
});
