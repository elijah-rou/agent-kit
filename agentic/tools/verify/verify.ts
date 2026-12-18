import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { Database } from "bun:sqlite";

export const VERDICTS = ["live-ui-verified", "unit-test-verified", "countersigned", "type-check-only", "verifier-blocked", "verifier-failed"] as const;
export type Verdict = typeof VERDICTS[number];
export const SHA = /^[a-f0-9]{40}$/;
export const SLUG = /^[\w-][\w.-]*\/[\w-][\w.-]*$/;

export function rejectDuplicates(tokens: readonly { kind: string; name?: string }[]) {
	const seen = new Set<string>();
	for (const token of tokens) {
		if (token.kind !== "option" || !token.name) continue;
		if (seen.has(token.name)) throw new Error("Repeated option --" + token.name);
		seen.add(token.name);
	}
}

export const POLICY_PATHS = [
	".*/skills/verify-*",
	".*/skills/verify-*/SKILL.md",
	".*/skills/verify-*/features",
	".*/skills/verify-*/features/README.md",
	"skills/verification/SKILL.md",
	"skills/verification/references/pull-requests.md",
	"skills/create-verification/SKILL.md", "skills/maintain-verification/SKILL.md",
	"instructions/AGENTS.md", "codex/AGENTS.md", "pi/AGENTS.md", "opencode/AGENTS.md",
	"agentic/tools/verify/", "agentic/bin/agentic",
];

const patterns = POLICY_PATHS.map(path => {
	const source = path.replace(/\/$/, "").split("*").map(s => s.replaceAll(".", "\\.")).join("[^/]*");
	return new RegExp("^" + source + (path.endsWith("/") ? "(?:/|$)" : "$"), "i");
});

export const KIT_POLICY = [
	"AGENTS.md", "scripts/validate", "scripts/check-skills.ts", "scripts/check-public-safety",
	".agents/skills/verify-agent-kit/scripts/verify-kit", "agentic/tools/workspace/cli.ts",
];

export function policyFiles(files: string[], kit = false) {
	return files.filter(file => patterns.some(pattern => pattern.test(file))
		|| (kit && KIT_POLICY.some(path => path.toLowerCase() === file.toLowerCase())));
}

export function githubSlug(remote: string) {
	const match = /^(?:https:\/\/|ssh:\/\/git@|git@)github\.com[/:]([\w.-]+\/[\w.-]+?)(?:\.git)?\/?$/.exec(remote.trim());
	return match && SLUG.test(match[1]) ? match[1].toLowerCase() : undefined;
}

export function run(program: string, args: string[], input?: Buffer) {
	const result = spawnSync(program, args, { input, timeout: 30_000, maxBuffer: 64 * 1024 * 1024 });
	if (result.error) throw result.error;
	if (result.status !== 0) throw new Error(result.stderr.toString().trim() || program + " failed");
	return result.stdout;
}

export function inspectPatch(base: string, head: string) {
	if (!SHA.test(base) || !SHA.test(head)) throw new Error("Invalid PR revision");
	const delta = run("git", ["--no-replace-objects", "diff", "--no-relative", "--raw", "-z", "--no-abbrev",
		"--no-renames", "--no-ext-diff", "--no-textconv", "--ignore-submodules=none", "-O/dev/null", base + "..." + head, "--"]);
	const fields = delta.toString().split("\0");
	if (fields.pop() !== "" || !fields.length || fields.length % 2) throw new Error("Expected one nonempty PR patch");
	const paths: string[] = [];
	for (let i = 0; i < fields.length; i += 2) {
		if (!/^:\d{6} \d{6} [a-f0-9]{40} [a-f0-9]{40} [ADMT]$/.test(fields[i]) || !fields[i + 1]) throw new Error("Invalid PR delta");
		paths.push(fields[i + 1]);
	}
	const patch = run("git", ["hash-object", "--stdin"], delta).toString().trim();
	if (!SHA.test(patch)) throw new Error("Invalid PR fingerprint");
	const marker = ".agents/skills/verify-agent-kit/SKILL.md";
	const kit = run("git", ["--no-replace-objects", "ls-tree", "--full-tree", "--name-only", base, "--", marker]).toString().trim() === marker;
	return { patch, policy: policyFiles(paths, kit), paths };
}

export type Revision = { repo: string; pr: number; head: string; base: string; target: string; patch: string };
export type Entry = Revision & { id: number; verdict: Verdict; evidence: string; risk: "routine" | "high" };
export type Check = { state: "none" | "void" | "fail" | "pass"; verdict?: Verdict; risk: Entry["risk"] };

export function gate(revision: Revision, entry: Entry | null, policy: boolean): Check {
	if (!entry) return { state: "none", risk: policy ? "high" : "routine" };
	const { verdict, risk } = entry;
	if (!sameRevision(revision, entry)) return { state: "void", risk, verdict };
	const passes = verdict === "countersigned" || (!policy && (verdict === "unit-test-verified" || verdict === "live-ui-verified"));
	return { state: passes ? "pass" : "fail", verdict, risk };
}

function sameRevision(a: Revision, b: Revision) {
	return a.repo === b.repo && a.pr === b.pr && a.head === b.head && a.base === b.base && a.target === b.target && a.patch === b.patch;
}

function latest(db: Database, { repo, pr }: Revision) {
	return db.query<Entry, [string, number]>("SELECT * FROM evidence WHERE repo=? AND pr=? ORDER BY id DESC LIMIT 1").get(repo, pr);
}

export function readLedger(file: string, revision: Revision) {
	if (!existsSync(file)) return null;
	const db = new Database(file, { readonly: true });
	try {
		return latest(db, revision);
	} finally {
		db.close();
	}
}

export function ledgerPath(common: string) {
	return join(common, "agentic", "verification.sqlite");
}

export function record(file: string, revision: Revision, policy: boolean, verdict: Verdict, evidence: string, high: boolean, approvedPatch?: string) {
	if (!VERDICTS.includes(verdict) || !evidence.trim()) throw new Error("A verdict and evidence are required");
	if (policy && (verdict === "unit-test-verified" || verdict === "live-ui-verified")) {
		throw new Error("Verification policy changed. Record verifier-blocked and obtain explicit user review of this patch.");
	}
	mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
	const db = new Database(file);
	try {
		db.run("PRAGMA busy_timeout=3000");
		db.run(`CREATE TABLE IF NOT EXISTS evidence (
			id INTEGER PRIMARY KEY, repo TEXT, pr INTEGER, head TEXT, base TEXT, target TEXT,
			patch TEXT, verdict TEXT, evidence TEXT, risk TEXT, recorded_at TEXT DEFAULT CURRENT_TIMESTAMP)`);
		db.transaction(() => {
			const prior = latest(db, revision);
			const current = prior && sameRevision(revision, prior) ? prior : null;
			const risk = high || policy || current?.risk === "high" ? "high" : "routine";
			if (verdict === "countersigned" && approvedPatch !== revision.patch) throw new Error("Expected the user's exact --patch");
			if (current?.verdict === verdict && current.evidence === evidence && current.risk === risk) return;
			if (verdict === "countersigned" && current?.verdict !== "verifier-blocked") {
				throw new Error("A countersign requires a blocked verdict for this revision");
			}
			db.query("INSERT INTO evidence (repo,pr,head,base,target,patch,verdict,evidence,risk) VALUES (?,?,?,?,?,?,?,?,?)")
				.run(revision.repo, revision.pr, revision.head, revision.base, revision.target, revision.patch, verdict, evidence, risk);
		}).immediate();
	} finally {
		db.close();
	}
}
