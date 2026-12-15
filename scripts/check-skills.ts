import { existsSync, lstatSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

function requireSame(actual: string[], expected: string[], label: string) {
	if (JSON.stringify([...actual].sort()) !== JSON.stringify([...expected].sort())) {
		throw new Error(label + " differs from the published contract");
	}
}

export function check(root: string) {
	const read = (name: string) => readFileSync(join(root, name), "utf8");
	const expected = ["skills/verification/SKILL.md", ".agents/skills/verify-agent-kit/SKILL.md"];
	const found: string[] = [];
	function inspect(file: string) {
		const stat = lstatSync(join(root, file));
		if (stat.isSymbolicLink()) throw new Error("Linked instruction or resource " + file);
		if (stat.isDirectory()) {
			for (const name of readdirSync(join(root, file))) inspect(join(file, name));
			return;
		}
		if (!/\.md$/i.test(file)) return;
		const text = read(file);
		if (/!\x60|(?:\x60{3,}|~{3,})\s*!/.test(text)) throw new Error("Embedded shell in " + file);
		if (/(^|\/)skill\.md$/i.test(file)) {
			found.push(file);
			const match = /^---\nname: ([a-z0-9-]+)\ndescription: ([a-zA-Z][^\n:#]{1,1023})\n---\n/.exec(text);
			if (!match || !file.endsWith("/" + match[1] + "/SKILL.md")) throw new Error("Invalid skill metadata in " + file);
		} else if (text.trimStart().startsWith("---")) throw new Error("Unexpected metadata in " + file);
		for (const [, link] of text.matchAll(/\]\(([^)\s]+)\)/g)) {
			if (/^(https?:|#)/.test(link)) continue;
			const target = resolve(root, dirname(file), link.split("#")[0]);
			if (relative(root, target).startsWith("..") || !existsSync(target)) throw new Error("Broken reference in " + file + " to " + link);
		}
	}
	for (const name of ["AGENTS.md", "README.md", "skills", ".agents", "codex", "pi"]) inspect(name);
	requireSame(found, expected, "Skill discovery");
	requireSame(readdirSync(join(root, "skills")).filter(name => !name.endsWith("-LICENSE")), ["verification"], "Shared skills");
	requireSame(readdirSync(join(root, "codex")), ["AGENTS.md", "config.toml", "persistent.config.toml"], "Codex resources");
	const { pi } = JSON.parse(read("package.json"));
	requireSame(Object.keys(pi), ["skills", "extensions", "themes"], "Pi resources");
	requireSame(pi.skills, ["./skills/verification"], "Pi skills");
	requireSame(pi.extensions, readdirSync(join(root, "pi/extensions")).filter(path => path.endsWith(".ts")).map(path => "./pi/extensions/" + path), "Pi extensions");
	for (const effort of ["high", "persistent"]) {
		const name = effort === "high" ? "config.toml" : "persistent.config.toml";
		const profile = Bun.TOML.parse(read("codex/" + name));
		requireSame(Object.keys(profile), ["model", "model_reasoning_effort"], "Model settings");
		if (profile.model !== "gpt-6.3-astra" || profile.model_reasoning_effort !== effort) throw new Error("Unexpected profile " + name);
	}
	if (read("codex/AGENTS.md") !== read("pi/AGENTS.md")) throw new Error("Runtime instructions differ");
	return found;
}

if (import.meta.main) console.log(check(resolve(import.meta.dir, "..")).join("\n"));
