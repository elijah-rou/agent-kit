import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import test from "node:test";

const piRoot = new URL("../", import.meta.url);

async function readPiFile(relativePath) {
	const contents = await readFile(new URL(relativePath, piRoot), "utf8");
	assert.ok(contents.length > 0, `${relativePath} must not be empty`);
	return contents;
}

test("Pi exports verification without a specialist or routing layer", async () => {
    const { pi } = JSON.parse(await readPiFile("../package.json"));
    assert.deepEqual(pi.skills, ["./skills/verification"]);
    assert.equal(pi.subagents, undefined);
    assert.equal(pi.prompts, undefined);
    assert.doesNotMatch(pi.extensions.join(" "), /role-guidance|task-class|workflows|task-commands|\*/);
    for (const name of ["git-interceptor", "project-validate", "verification-receipt"])
        assert.ok(pi.extensions.includes("./pi/extensions/" + name + ".ts"));
});

test("the shipped tree and install guide agree with the single-agent manifest", async () => {
    // A clean manifest once hid 15 role files and instructions to install them.
    const retired = ["agents", "../codex/agents", "extensions/role-guidance.ts",
        "extensions/task-class.ts", "extensions/workflows.ts", "WORKTREE_STREAMS.md"];
    for (const path of retired) {
        await assert.rejects(stat(new URL(path, piRoot)), {code: "ENOENT"}, path);
    }
    const guide = await readPiFile("../README.md");
    assert.doesNotMatch(guide, /(?:codex|pi)\/agents\/|pi\.subagents\.agents|role-guidance/);
    assert.match(guide, /skills\/verification/);
});

test("both profiles stay single-agent and retain scope, verification and stop boundaries", async () => {
    const policy = await readPiFile("AGENTS.md");
    assert.equal(policy, await readPiFile("../codex/AGENTS.md"));
    for (const phrase of ["single agent", "Never require a workflow name", "Work locally by default",
        "On stop", "Never weaken a test", "verify ready", "Bind the merge", "countersignature"]) {
        assert.ok(policy.includes(phrase), phrase);
    }
    assert.doesNotMatch(policy, /autopilot-owner|Jev|babysit-and-ship|spawn subagents/i);
});

test("only the two agreed Astra effort settings ship", async () => {
    for (const [file, effort] of [["config", "high"], ["persistent.config", "persistent"]]) {
        const text = await readPiFile("../codex/" + file + ".toml");
        assert.equal(text.trim(), 'model = "gpt-6.3-astra"\nmodel_reasoning_effort = "' + effort + '"');
    }
});
