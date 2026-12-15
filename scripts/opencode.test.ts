import { expect, test } from "bun:test";
import guard from "../opencode/git-guard.ts";

test("the OpenCode permission hook narrows shell access only", async () => {
	type Event = { action: string; resources: string[]; effect: string; message?: string };
	let check: (event: Event) => void;
	await guard.setup({ permission: {
		async hook(name, handle) {
			expect(name).toBe("evaluate");
			check = handle;
		},
	} });
	const original = { action: "shell", resources: ["git commit -n"], effect: "deny", message: "Existing rule" };
	check!(original);
	expect(original.message).toBe("Existing rule");
	for (const effect of ["allow", "ask", "deny"]) {
		const read = { action: "shell", resources: ["git status", "git log -n 2"], effect };
		check!(read);
		expect(read.effect).toBe(effect);
		const skill = { action: "skill", resources: ["git commit -n"], effect };
		check!(skill);
		expect(skill.effect).toBe(effect);
	}
	for (const command of ["git commit -n", "git push --no-verify", "git -c core.hooksPath=/dev/null commit"]) {
		const event: Event = { action: "shell", resources: ["git status", command], effect: "allow" };
		check!(event);
		expect(event.effect).toBe("deny");
		expect(event.message).toContain("git guard");
	}
});
