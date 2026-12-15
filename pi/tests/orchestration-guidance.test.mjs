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

test("both profiles stay single-agent and retain scope, verification and stop boundaries", async () => {
    const policy = await readPiFile("AGENTS.md");
    assert.equal(policy, await readPiFile("../codex/AGENTS.md"));
    for (const dir of ["agents", "../codex/agents"]) {
        await assert.rejects(stat(new URL(dir, piRoot)), {code: "ENOENT"});
    }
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
