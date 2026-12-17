import { test, expect, afterEach } from "bun:test";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { check } from "./check-skills.ts";
import { spawnSync } from "node:child_process";

const paths: string[] = [];
afterEach(() => { for (const dir of paths.splice(0)) rmSync(dir, { recursive: true, force: true }); });

function checkout() {
	const root = mkdtempSync(join(tmpdir(), "catalog-"));
	paths.push(root);
	for (const file of ["AGENTS.md", "README.md", "package.json", "skills", ".agents", "codex", "pi", "opencode", "instructions", "agentic", "scripts"]) {
		cpSync(resolve(import.meta.dir, "..", file), join(root, file), { recursive: true, verbatimSymlinks: true });
	}
	check(root);
	return root;
}

test("undeclared resources cannot survive by hiding outside the manifest", () => {
	const root = checkout();
	const dir = join(root, "codex/agents");
	mkdirSync(dir);
	expect(() => check(root)).toThrow("Codex resources");
	rmSync(dir, { recursive: true, verbatimSymlinks: true });
	writeFileSync(join(root, "pi/extensions/extra.ts"), "");
	expect(() => check(root)).toThrow("Pi extensions");
});

test("reject hidden commands, grants, broken references, nested skills and links", () => {
	const root = checkout();
	const dir = join(root, "skills/verification/references");
	const file = join(dir, "extra.md");
	for (const text of ["!\x60cmd\x60", "~~~!\nrun\n~~~", "[missing](missing.md)", "---\nhooks: []\n---"]) {
		writeFileSync(file, text);
		expect(() => check(root)).toThrow();
	}
	rmSync(file);
	writeFileSync(join(dir, "SkILL.md"), "hidden");
	expect(() => check(root)).toThrow();
	rmSync(join(dir, "SkILL.md"));
	symlinkSync("../SKILL.md", join(dir, "link"));
	expect(() => check(root)).toThrow("Linked");
	rmSync(join(dir, "link"));
	writeFileSync(join(root, "skills/verification/SKILL.md"), "---\nname: verification\ndescription: Test\nallowed-tools: all\n---\n");
	expect(() => check(root)).toThrow("metadata");
});

test("every shared skill stays implicitly available and its guidance reachable", () => {
	const root = checkout();
	const manifest = join(root, "package.json");
	const data = JSON.parse(readFileSync(manifest, "utf8"));
	const original = data.pi.skills;
	for (const skill of original) {
		data.pi.skills = original.filter((item: string) => item !== skill);
		writeFileSync(manifest, JSON.stringify(data));
		expect(() => check(root)).toThrow("Pi skills");
	}
	data.pi.skills = [...original, original[0]];
	writeFileSync(manifest, JSON.stringify(data));
	expect(() => check(root)).toThrow("Pi skills");
	data.pi.skills = original;
	writeFileSync(manifest, JSON.stringify(data));
	const instructions = join(root, "instructions/AGENTS.md");
	const guidance = readFileSync(instructions, "utf8");
	for (const skill of original) {
		writeFileSync(instructions, guidance.replaceAll("`" + skill.slice("./skills/".length) + "`", "missing"));
		expect(() => check(root)).toThrow("Missing skill guidance");
	}
	writeFileSync(instructions, guidance);
	const skill = join(root, "skills/code-design");
	const file = join(skill, "references/unlinked.md");
	writeFileSync(file, "[loop](unlinked.md)");
	expect(() => check(root)).toThrow("Unreachable reference");
	rmSync(file);
	mkdirSync(join(skill, "agents"));
	writeFileSync(join(skill, "agents/openai.yaml"), "policy:\n  allow_implicit_invocation: false\n");
	expect(() => check(root)).toThrow("invocation policy");
	writeFileSync(join(skill, "agents/openai.yaml"), "interface:\n  display_name: Code design\n");
	expect(check(root)).toHaveLength(original.length + 1);
});

test.each([
	["code-design", "determinism"],
	["create-verification", "cli-tui"],
	["create-verification", "systems"],
	["create-verification", "web"],
	["diagnosis", "cloud"],
	["diagnosis", "containers"],
	["diagnosis", "database"],
	["diagnosis", "intermittent"],
	["diagnosis", "kubernetes"],
	["diagnosis", "linux"],
	["diagnosis", "network"],
	["diagnosis", "object-storage"],
	["product-design", "feature-shaping"],
	["product-design", "interaction-design"],
	["verification", "simulation"],
	["verification", "tear"],
])("%s is shared and links to its %s guide", (skill, reference) => {
	const root = checkout();
	const entry = "skills/" + skill + "/SKILL.md";
	expect(check(root)).toContain(entry);
	rmSync(join(root, "skills", skill, "references", reference + ".md"));
	expect(() => check(root)).toThrow("Broken reference in " + entry);
});

test("each client uses the same relative link to a regular instruction file", () => {
	for (const client of ["codex", "pi", "opencode"]) {
		const root = checkout();
		const path = join(root, client, "AGENTS.md");
		const body = readFileSync(path);
		rmSync(path);
		writeFileSync(path, body);
		expect(() => check(root)).toThrow("Instruction link");
		rmSync(path);
		symlinkSync(join(root, "instructions/AGENTS.md"), path);
		expect(() => check(root)).toThrow("Instruction link");
		rmSync(path);
		expect(() => check(root)).toThrow();
	}
	const root = checkout();
	const source = join(root, "instructions/AGENTS.md");
	rmSync(source);
	symlinkSync("../AGENTS.md", source);
	expect(() => check(root)).toThrow();
});

test("client exports exclude workstation profiles and model settings", () => {
	const root = checkout();
	for (const [path, kind] of [
		["codex/config.toml", "Codex"],
		["codex/persistent.config.toml", "Codex"],
		["pi/settings.json", "Pi"],
		["pi/models.json", "Pi"],
		["opencode/opencode.json", "OpenCode"],
		["opencode/opencode.jsonc", "OpenCode"],
	]) {
		const file = join(root, path);
		writeFileSync(file, "");
		expect(() => check(root)).toThrow(kind + " resources");
		rmSync(file);
	}
	const file = join(root, "package.json");
	const manifest = JSON.parse(readFileSync(file, "utf8"));
	manifest.pi.defaultModel = "example";
	writeFileSync(file, JSON.stringify(manifest));
	expect(() => check(root)).toThrow("Pi resources");
});

test("the trusted verifier rejects a missing report, a partial run and an empty selection", () => {
	const root = mkdtempSync(join(tmpdir(), "verify-suites-"));
	paths.push(root);
	const report = join(root, "suite.xml");
	const verifier = resolve(import.meta.dir, "../.agents/skills/verify-agent-kit/scripts/verify-kit");
	const inspect = (...files: string[]) => spawnSync("python3", ["-c", [
		"import sys, runpy, pathlib",
		"read = runpy.run_path(sys.argv[1])['read_suite']",
		"read(pathlib.Path(sys.argv[2]), set(sys.argv[3:]))",
	].join("\n"), verifier, report, ...files], { encoding: "utf8" });
	const selected = "scripts/opencode.test.ts";
	expect(inspect(selected).stderr).toContain("Missing test report");
	const run = spawnSync(process.execPath, ["test", selected, "--reporter=junit", "--reporter-outfile=" + report], { cwd: resolve(import.meta.dir, "..") });
	expect(run.status).toBe(0);
	expect(inspect(selected).status).toBe(0);
	expect(inspect(selected, "scripts/check-skills.test.ts").stderr).toContain("Test selection changed");
	writeFileSync(report, '<testsuites tests="0" skipped="0" failures="0"/>');
	expect(inspect().stderr).toContain("Empty or incomplete report");
});
