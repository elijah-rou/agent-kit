import { test, expect } from "bun:test";
import { join } from "node:path";
import { decide } from "./cli.ts";

function event(command: string, extra = {}) {
	return JSON.stringify({ tool_name: "Bash", tool_input: { command }, ...extra });
}

test("malformed input is denied without echoing the payload", () => {
	for (const text of ["", "{private", "null", "{}", event("echo private", { agent_id: false })]) {
		const result = JSON.parse(decide(text)).hookSpecificOutput;
		expect(result.permissionDecision).toBe("deny");
		expect(result.permissionDecisionReason).not.toContain("private");
	}
});

test("a native child cannot gain publication privileges through a name", () => {
	expect(decide(event("git push"))).toBe("");
	expect(decide(event("git push", { agent_id: "x", agent_type: "main" }))).toContain("deny");
	expect(decide(event("git status", { agent_id: "x" }))).toBe("");
});

test("the actual hook reads Bash events and leaves ordinary permission checks intact", () => {
	for (const [input, reason] of [[event("git diff"), ""], [event("git commit -n"), "deny"], [event("git push --no-verify"), "deny"], ["{", "deny"]]) {
		const run = Bun.spawnSync([process.execPath, join(import.meta.dir, "cli.ts"), "--codex-hook"], { stdin: Buffer.from(input) });
		expect(run.exitCode).toBe(0);
		if (!reason) expect(run.stdout.length).toBe(0);
		else expect(JSON.parse(run.stdout.toString()).hookSpecificOutput).toMatchObject({ hookEventName: "PreToolUse", permissionDecision: reason });
	}
});
