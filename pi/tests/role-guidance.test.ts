import { expect, test } from "bun:test";
import register from "../extensions/role-guidance.ts";

test("preserves Pi context and adds one reminder per session after the first successful edit", () => {
	const handlers = new Map();
	register({ on: (name, handler) => handlers.set(name, handler) } as any);
	const prompt = handlers.get("before_agent_start")({ systemPrompt: "original" }).systemPrompt;
	expect(prompt).toStartWith("original");
	expect(prompt).toContain("pr-review");
	const run = (toolName: string, id: string, isError = false) =>
		handlers.get("tool_result")({ toolName, content: [{ type: "text", text: "result" }], isError },
			{ sessionManager: { getSessionId: () => id } });
	expect(run("read", "a")).toBeUndefined();
	expect(run("write", "a", true)).toBeUndefined();
	expect(run("edit", "a").content[1].text).toContain("code-design");
	expect(run("write", "a")).toBeUndefined();
	expect(run("write", "b").content[0].text).toBe("result");
});
