import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { REMINDER } from "../../agentic/tools/skill-reminder/cli.ts";

const guidance = [
	"For authorized delegation, use explore for read-only searches, quick for a small decided edit, bulk for mechanical batches, build for implementation and diagnosis, review for independent review, and pr-review for pull request audits.",
	"Use general-purpose for bounded fallback tasks. Only an autopilot-full coordinator may launch autopilot-owner. Preserve Pi's delegation rules and existing specialist roles.",
	"Load code-design before editing code, including one-line and comment-only changes.",
].join(" ");

export default function (pi: ExtensionAPI) {
	const reminded = new Set<string>();
	pi.on("before_agent_start", event => ({ systemPrompt: event.systemPrompt + "\n\n" + guidance }));
	pi.on("tool_result", (event, ctx) => {
		if (event.isError || (event.toolName !== "write" && event.toolName !== "edit")) return;
		const session = ctx.sessionManager.getSessionId();
		if (reminded.has(session)) return;
		reminded.add(session);
		return { content: [...event.content, { type: "text" as const, text: REMINDER }] };
	});
}
