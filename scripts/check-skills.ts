import { isDeepStrictEqual } from "node:util";
import { existsSync, readlinkSync, lstatSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

function requireSame(actual: string[], expected: string[], label: string) {
	if (JSON.stringify([...actual].sort()) !== JSON.stringify([...expected].sort())) {
		throw new Error(label + " differs from the published contract");
	}
}

export function check(root: string) {
	const read = (name: string) => readFileSync(join(root, name), "utf8");
	const shared = ["code-design", "create-verification", "diagnosis", "maintain-verification", "product-design", "verification"];
	const expected = shared.map(name => "skills/" + name + "/SKILL.md");
	expected.push(".agents/skills/verify-agent-kit/SKILL.md");
	const aliases = ["codex", "pi", "opencode"].map(client => client + "/AGENTS.md");
	for (const path of aliases) {
		const file = join(root, path);
		if (!lstatSync(file).isSymbolicLink() || readlinkSync(file) !== "../instructions/AGENTS.md") {
			throw new Error("Instruction link must point to ../instructions/AGENTS.md in " + path);
		}
	}
	const links = new Map<string, string[]>();
	const found: string[] = [];
	function inspect(file: string) {
		const stat = lstatSync(join(root, file));
		if (aliases.includes(file)) return;
		if (stat.isSymbolicLink()) throw new Error("Linked instruction or resource " + file);
		if (stat.isDirectory()) {
			for (const name of readdirSync(join(root, file))) inspect(join(file, name));
			return;
		}
		if (/\/agents\/openai\.yaml$/i.test(file)) {
			const policy = Bun.YAML.parse(read(file))?.policy;
			if (policy?.allow_implicit_invocation === false) throw new Error("Explicit-only invocation policy in " + file);
		}
		if (!/\.md$/i.test(file)) return;
		const targets: string[] = [];
		links.set(file, targets);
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
			targets.push(relative(root, target));
			if (relative(root, target).startsWith("..") || !existsSync(target)) throw new Error("Broken reference in " + file + " to " + link);
		}
	}
	for (const name of ["AGENTS.md", "README.md", "skills", ".agents", "instructions", "codex", "pi", "opencode"]) inspect(name);
	requireSame(found, expected, "Skill discovery");
	for (const entry of expected) {
		const prefix = dirname(entry) + "/references/";
		const reached = new Set([entry]);
		for (const page of reached) {
			for (const target of links.get(page) ?? []) if (target.startsWith(prefix)) reached.add(target);
		}
		for (const file of links.keys()) {
			if (file.startsWith(prefix) && !reached.has(file)) throw new Error("Unreachable reference " + file);
		}
	}
	requireSame(readdirSync(join(root, "skills")).filter(name => !name.endsWith("-LICENSE")), shared, "Shared skills");
	requireSame(readdirSync(join(root, "codex")), ["AGENTS.md", "config.toml", "persistent.config.toml"], "Codex resources");
	requireSame(readdirSync(join(root, "instructions")), ["AGENTS.md"], "Shared instructions");
	if (!lstatSync(join(root, "instructions/AGENTS.md")).isFile()) throw new Error("Missing shared instructions");
	const guidance = read("instructions/AGENTS.md");
	for (const name of shared) {
		if (!guidance.includes("`" + name + "`")) throw new Error("Missing skill guidance for " + name);
	}
	requireSame(readdirSync(join(root, "opencode")), ["AGENTS.md", "git-guard.ts", "opencode.json"], "OpenCode resources");
	const { pi } = JSON.parse(read("package.json"));
	requireSame(Object.keys(pi), ["skills", "extensions", "themes"], "Pi resources");
	requireSame(pi.skills, shared.map(name => "./skills/" + name), "Pi skills");
	requireSame(pi.extensions, readdirSync(join(root, "pi/extensions")).filter(path => path.endsWith(".ts")).map(path => "./pi/extensions/" + path), "Pi extensions");
	for (const effort of ["high", "persistent"]) {
		const name = effort === "high" ? "config.toml" : "persistent.config.toml";
		const profile = Bun.TOML.parse(read("codex/" + name));
		requireSame(Object.keys(profile), ["model", "model_reasoning_effort"], "Model settings");
		if (profile.model !== "gpt-6.3-astra" || profile.model_reasoning_effort !== effort) throw new Error("Unexpected profile " + name);
	}
	const openCode = JSON.parse(read("opencode/opencode.json"));
	if (!isDeepStrictEqual(openCode, {
		$schema: "https://opencode.ai/config.json",
		model: "openai/gpt-6.3-astra",
		providers: { openai: { models: { "gpt-6.3-astra": { settings: { reasoningEffort: "high" } } } } },
	})) throw new Error("Unexpected OpenCode profile");
	return found;
}

if (import.meta.main) console.log(check(resolve(import.meta.dir, "..")).join("\n"));
