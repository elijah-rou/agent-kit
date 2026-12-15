import { test, expect, afterEach } from "bun:test";
import { cpSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { check } from "./check-skills.ts";

const paths: string[] = [];
afterEach(() => { for (const dir of paths.splice(0)) rmSync(dir, { recursive: true, force: true }); });

function checkout() {
	const root = mkdtempSync(join(tmpdir(), "catalog-"));
	paths.push(root);
	for (const file of ["AGENTS.md", "README.md", "package.json", "skills", ".agents", "codex", "pi", "agentic", "scripts"]) {
		cpSync(resolve(import.meta.dir, "..", file), join(root, file), { recursive: true });
	}
	expect(check(root)).toHaveLength(2);
	return root;
}

test("undeclared resources cannot survive by hiding outside the manifest", () => {
	const root = checkout();
	const dir = join(root, "codex/agents");
	mkdirSync(dir);
	expect(() => check(root)).toThrow("Codex resources");
	rmSync(dir, { recursive: true });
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
	writeFileSync(file, "# Guide\n");
	writeFileSync(join(dir, "SkILL.md"), "hidden");
	expect(() => check(root)).toThrow();
	rmSync(join(dir, "SkILL.md"));
	symlinkSync("../SKILL.md", join(dir, "link"));
	expect(() => check(root)).toThrow("Linked");
	rmSync(join(dir, "link"));
	writeFileSync(join(root, "skills/verification/SKILL.md"), "---\nname: verification\ndescription: Test\nallowed-tools: all\n---\n");
	expect(() => check(root)).toThrow("metadata");
});
