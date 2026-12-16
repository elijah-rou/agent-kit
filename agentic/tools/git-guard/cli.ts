#!/usr/bin/env bun
import { blockReason } from "./classify.ts";

function deny(reason: string) {
	return JSON.stringify({ hookSpecificOutput: {
		hookEventName: "PreToolUse",
		permissionDecision: "deny",
		permissionDecisionReason: reason,
	} });
}

export function decide(text: string) {
	try {
		const event = JSON.parse(text);
		if (event?.tool_name !== "Bash" || typeof event.tool_input?.command !== "string" ||
			(event.agent_id != null && typeof event.agent_id !== "string")) {
			return deny("Expected a Codex Bash event with a command.");
		}
		const reason = blockReason(event.tool_input.command, event.agent_id == null ? "main" : "child");
		return reason ? deny(reason) : "";
	} catch {
		return deny("Git guard could not read the command.");
	}
}

if (import.meta.main) {
	if (process.argv.length !== 3 || process.argv[2] !== "--codex-hook") {
		console.error("Usage: git-guard --codex-hook < Bash-event.json");
		process.exit(process.argv[2] === "--help" ? 0 : 2);
	}
	try {
		const output = decide(new TextDecoder("utf-8", { fatal: true }).decode(await Bun.stdin.bytes()));
		if (output) console.log(output);
	} catch {
		console.log(deny("Git guard could not read stdin."));
	}
}
