import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { blockReason } from "../../agentic/tools/git-guard/classify.ts";

function command(input: unknown): string {
	return typeof (input as any)?.command === "string" ? (input as any).command : "";
}

function preventsEditorHang(cmd: string): boolean {
	if (!/(^|[;&|\n]\s*)git\s+/.test(cmd)) return false;
	if (/\b(?:GIT_EDITOR|VISUAL|EDITOR)=/.test(cmd)) return false;
	if (/(?:^|\s)(?:-m|-F|--message|--file|--no-edit|--dry-run|--porcelain)(?:\s|=|$)/.test(cmd)) return false;
	return /\bgit\s+(?:commit|rebase\s+-i|tag\s+-a|tag\s+--annotate)\b/.test(cmd);
}

export default function (pi: ExtensionAPI) {
	pi.on("tool_call", event => {
		if (event.toolName !== "bash") return;
		let cmd: string;
		let reason: string | undefined;
		try {
			cmd = command(event.input);
			reason = blockReason(cmd);
		} catch (error) {
			// A guard that fails must refuse, never let the command through unchecked.
			return { block: true, reason: `git-interceptor could not check this command (${(error as Error).message}), so it refused it` };
		}
		if (reason) return { block: true, reason: `git-interceptor: ${reason}` };
		if (preventsEditorHang(cmd)) return { block: true, reason: "git-interceptor blocked interactive git editor; pass -m/--no-edit or set GIT_EDITOR=true" };
	});
}
