import { blockReason } from "../agentic/tools/git-guard/classify.ts";

type Decision = { action: string; resources: readonly string[]; effect: string; message?: string };
type Permissions = { hook(name: "evaluate", handle: (input: Decision) => void): Promise<unknown> };

export default {
	id: "agent-kit-git-guard",
	async setup({ permission }: { permission: Permissions }) {
		await permission.hook("evaluate", event => {
			if (event.action !== "shell" || event.effect === "deny") return;
			for (const command of event.resources) {
				const reason = blockReason(command);
				if (!reason) continue;
				event.effect = "deny";
				event.message = reason;
				return;
			}
		});
	},
};
