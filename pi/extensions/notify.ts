import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { execFile } from "node:child_process";

function notify() {
	const options = { timeout: 2000 };
	if (process.platform === "darwin") {
		execFile("osascript", ["-e", 'display notification "Turn finished" with title "Pi"'], options);
	} else if (process.platform === "linux") {
		execFile("notify-send", ["Pi", "Turn finished"], options);
	}
}

export function registerNotifications(pi: ExtensionAPI, send: () => void) {
	let pending = false;
	pi.on("agent_start", () => { pending = false; });
	pi.on("agent_end", (_, ctx) => { pending = ctx.mode === "tui" && ctx.hasUI; });
	pi.on("agent_settled", (_, ctx) => {
		const deliver = pending && ctx.mode === "tui" && ctx.hasUI;
		pending = false;
		if (deliver) send();
	});
	pi.on("session_shutdown", () => { pending = false; });
}

export default function (pi: ExtensionAPI) {
	registerNotifications(pi, notify);
}
