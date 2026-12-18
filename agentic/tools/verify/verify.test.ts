import { afterEach, expect, test } from "bun:test";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Database } from "bun:sqlite";
import { revision, snapshot } from "./fixtures.ts";
import { gate, githubSlug, ledgerPath, policyFiles, readLedger, record, VERDICTS, type Entry } from "./verify.ts";

const scratch: string[] = [];
function directory() {
	const root = mkdtempSync(join(tmpdir(), "verification-"));
	scratch.push(root);
	return root;
}
afterEach(() => { for (const path of scratch.splice(0)) rmSync(path, { recursive: true, force: true }); });

test("the verdict is scoped to the full revision and policy is enforced on read", () => {
	const entry: Entry = { ...revision, id: 1, verdict: "live-ui-verified", risk: "routine", evidence: "run" };
	for (const field of ["repo", "head", "pr", "base", "target", "patch"]) {
		expect(gate(revision, { ...entry, [field]: "changed" }, false).state).toBe("void");
	}
	for (const verdict of VERDICTS) {
		expect(gate(revision, { ...entry, verdict }, true).state === "pass").toBe(verdict === "countersigned");
		expect(gate(revision, { ...entry, verdict }, false).state === "pass").toBe(["live-ui-verified", "unit-test-verified", "countersigned"].includes(verdict));
	}
});

test("blocked evidence, approval and failures are preserved and isolated by repository", () => {
	const file = ledgerPath(directory());
	const write = (verdict: Entry["verdict"], patch?: string) => record(file, revision, true, verdict, "proof", false, patch);
	expect(readLedger(file, revision)).toBeNull();
	expect(() => write("unit-test-verified")).toThrow("policy");
	expect(() => write("countersigned", revision.patch)).toThrow("blocked");
	write("verifier-failed");
	expect(() => write("countersigned", revision.patch)).toThrow("blocked");
	write("verifier-blocked");
	write("verifier-blocked");
	expect(() => write("countersigned", revision.base)).toThrow("exact");
	expect(() => record(file, { ...revision, head: revision.base }, true, "countersigned", "proof", true, revision.patch)).toThrow("blocked");
	write("countersigned", revision.patch);
	write("countersigned", revision.patch);
	expect(() => write("countersigned", revision.base)).toThrow("exact");
	expect(readLedger(file, revision)?.verdict).toBe("countersigned");
	expect(readLedger(file, { ...revision, repo: "other/app" })).toBeNull();
	const db = new Database(file, { readonly: true });
	try {
		expect(db.query("SELECT verdict FROM evidence ORDER BY id").values().flat()).toEqual(["verifier-failed", "verifier-blocked", "countersigned"]);
	} finally {
		db.close();
	}
});

test("discovery links, policy text, tools and adapters are protected by exact path", () => {
	const paths = [".pi/skills/verify-app", ".Agents/skills/Verify-app/SKILL.md", ".codex/skills/verify-app/features",
		".agents/skills/verify-app/features/README.md", "skills/verification/SKILL.md", "skills/verification/references/pull-requests.md",
		"agentic/tools/verify/cli.ts", "agentic/tools/verify", "agentic/bin/agentic", "instructions/AGENTS.md",
		"codex/AGENTS.md", "pi/AGENTS.md", "opencode/AGENTS.md", "skills/create-verification/SKILL.md", "skills/maintain-verification/SKILL.md"];
	expect(policyFiles([...paths, "agentic/tools/verifyx", "agentic/bin/agentic-old", ".agents/skills/verify-app/scripts/drive",
		"x/.agents/skills/verify-app", ".agents/skills/other/SKILL.md", "docs/verify.md"])).toEqual(paths);
});

test("only a GitHub origin identifies a ledger", () => {
	for (const address of ["git@github.com:Org/App.git", "https://github.com/org/app", "ssh://git@github.com/org/app.git"]) {
		expect(githubSlug(address)).toBe("org/app");
	}
	for (const address of ["https://other.invalid/o/r", "https://github.com/../repo", "org/app"]) expect(githubSlug(address)).toBeUndefined();
});

function fixture() {
	const root = directory();
	const repo = join(root, "app");
	const bin = join(root, "bin");
	mkdirSync(repo);
	mkdirSync(bin);
	const env = { HOME: root, PATH: bin + ":" + process.env.PATH, GIT_CONFIG_NOSYSTEM: "1" };
	const git = (...args: string[]) => execFileSync("git", args, { cwd: repo, env, encoding: "utf8" }).trim();
	git("init", "-qb", "main");
	git("config", "user.name", "Fixture");
	git("config", "user.email", "fixture@example.invalid");
	git("remote", "add", "origin", "https://github.com/org/app.git");
	const commit = (message: string) => {
		git("add", ".");
		git("commit", "-qm", message);
		return git("rev-parse", "HEAD");
	};
	mkdirSync(join(repo, ".agents/skills"), { recursive: true });
	symlinkSync("one", join(repo, ".agents/skills/verify-app"));
	writeFileSync(join(repo, "file"), "a\n");
	const base = commit("initial");
	writeFileSync(join(repo, "file"), "b\n");
	const head = commit("change");
	const view = (fields = {}, name = "view") => writeFileSync(join(root, name), JSON.stringify({ headRefOid: head, baseRefOid: base, baseRefName: "main", state: "OPEN", ...fields }));
	view();
	const graph = (data: unknown) => writeFileSync(join(root, "graph"), JSON.stringify({ data: { repository: { pullRequest: data } } }));
	graph(snapshot({ ...revision, base, head }));
	writeFileSync(join(bin, "gh"), `#!/bin/sh
set -eu
case "$1 $2" in
 "pr view") cat "$HOME/view"; if [ -e "$HOME/next" ]; then mv "$HOME/next" "$HOME/view"; fi ;;
 "api graphql") cat "$HOME/graph" ;;
 *) exit 2 ;;
esac
`, { mode: 0o755 });
	const from = (cwd: string, ...args: string[]) => spawnSync(process.execPath, [join(import.meta.dir, "../../bin/agentic"), "verify", ...args], { cwd, env, encoding: "utf8" });
	const cli = (...args: string[]) => from(repo, ...args);
	const submit = (sha = head, kind = "unit-test-verified", ...extra: string[]) => cli("record", "7", "--head", sha, "--verdict", kind, "--evidence", "run.log", ...extra);
	const file = ledgerPath(join(repo, ".git"));
	return { repo, head, base, view, graph, cli, submit, commit, git, from, entry: () => readLedger(file, revision) };
}

test("record, status and ready exercise the real Git diff and never write to the forge", () => {
	const f = fixture();
	const ready = () => f.cli("ready", "7", "--head", f.head);
	expect(f.cli("status", "7").status).toBe(1);
	expect(f.cli("ready", "7").status).toBe(2);
	expect(f.cli("publish", "7").status).toBe(2);
	expect(f.submit(f.base).status).toBe(1);
	expect(f.submit().status).toBe(0);
	const initial = f.entry();
	expect(f.cli("status", "7").status).toBe(0);
	expect(ready().status).toBe(0);
	expect(f.entry()).toEqual(initial);
	expect(f.submit(f.head, "unit-test-verified", "--risk", "high").status).toBe(0);
	expect(f.submit().status).toBe(0);
	expect(ready().stderr).toContain("independent");
	f.graph({ ...snapshot({ ...revision, base: f.base, head: f.head }), reviewDecision: "CHANGES_REQUESTED" });
	expect(ready().stderr).toContain("contested");
	expect(f.git("status", "--porcelain")).toBe("");
});

test("moving either ref, retargeting or closing during diff retrieval invalidates evidence", () => {
	const f = fixture();
	for (const change of [{ headRefOid: f.base }, { baseRefOid: f.head }, { state: "CLOSED" }, { baseRefName: "other" }]) {
		f.view();
		f.view(change, "next");
		expect(f.submit().stderr).toContain("changed while reading");
		expect(f.entry()).toBeNull();
	}
	f.view();
	expect(f.submit().status).toBe(0);
	f.view({ state: "CLOSED" }, "next");
	expect(f.cli("status", "7").stderr).toContain("changed while reading");
	f.view({ state: "MERGED" });
	expect(f.submit().status).toBe(1);
});

test("empty or unavailable diffs fail closed and whitespace changes invalidate evidence", () => {
	const f = fixture();
	f.view({ baseRefOid: f.head });
	expect(f.submit().status).toBe(1);
	f.view({ baseRefOid: "f".repeat(40) });
	expect(f.submit().status).toBe(1);
	expect(f.entry()).toBeNull();
	f.view();
	expect(f.submit().status).toBe(0);
	const patch = f.entry()!.patch;
	writeFileSync(join(f.repo, "file"), " b\n");
	const next = f.commit("indent");
	f.view({ headRefOid: next });
	expect(f.cli("status", "7").stdout).toContain("void");
	expect(f.submit(next).status).toBe(0);
	expect(f.entry()!.patch).not.toBe(patch);
});

test("status identifies the previous evidence across pushes without carrying it forward", () => {
	const f = fixture();
	expect(f.submit().status).toBe(0);
	const prior = f.entry();
	expect(f.cli("status", "7").stdout).not.toContain("Previous evidence");
	f.git("commit", "--allow-empty", "-qm", "new head, same patch");
	const empty = f.git("rev-parse", "HEAD");
	writeFileSync(join(f.repo, "pin"), "v2\n");
	const update = f.commit("update pin");
	for (const [head, fields] of [[empty, "head"], [update, "head, patch"]]) {
		f.view({ headRefOid: head });
		f.graph(snapshot({ ...revision, base: f.base, head }));
		const status = f.cli("status", "7");
		expect(status.status).toBe(1);
		expect(status.stdout).toContain(`Previous evidence for ${f.head} differs in ${fields}\n`);
		expect(status.stdout).not.toContain("run.log");
		expect(f.cli("ready", "7", "--head", head).stderr).toContain("missing passing verification");
		expect(f.entry()).toEqual(prior);
	}
});

test("status distinguishes a moved base and a new target even with an unchanged head and patch", () => {
	const f = fixture();
	expect(f.submit().status).toBe(0);
	f.git("switch", "-qc", "release", f.base);
	writeFileSync(join(f.repo, "other"), "release\n");
	const base = f.commit("advance release");
	f.view({ baseRefName: "release", baseRefOid: base });
	const status = f.cli("status", "7");
	expect(status.status).toBe(1);
	expect(status.stdout).toContain(`Previous evidence for ${f.head} differs in base, target\n`);
});

test("status withholds malformed previous heads and private evidence", () => {
	const f = fixture();
	const stale = { ...revision, base: f.base, head: "untrusted\nhead" };
	record(ledgerPath(join(f.repo, ".git")), stale, false, "verifier-failed", "private receipt", false);
	const status = f.cli("status", "7");
	expect(status.status).toBe(1);
	expect(status.stdout).toContain("Previous evidence for (invalid head) differs in head, patch");
	expect(status.stdout).not.toContain("untrusted");
	expect(status.stdout).not.toContain("private receipt");
});

test("the policy preview counts paths beyond those shown", () => {
	const f = fixture();
	const add = (name: string) => symlinkSync("check", join(f.repo, ".agents/skills/verify-" + name));
	for (const name of ["a", "b", "c"]) add(name);
	const preview = "Verification policy changed .agents/skills/verify-a, .agents/skills/verify-b, .agents/skills/verify-c";
	f.view({ headRefOid: f.commit("three checks") });
	expect(f.cli("status", "7").stdout).toContain(preview + "\n");
	add("d");
	add("e");
	f.view({ headRefOid: f.commit("two more checks") });
	expect(f.cli("status", "7").stdout).toContain(preview + " (+2 more)\n");
});

test("moving a discovery link out of policy still requires explicit countersign", () => {
	const f = fixture();
	f.git("mv", ".agents/skills/verify-app", "elsewhere");
	const head = f.commit("rename");
	f.view({ headRefOid: head });
	expect(f.submit(head).stderr).toContain("policy");
	expect(f.submit(head, "verifier-blocked").status).toBe(0);
	const id = f.entry()!.patch;
	expect(f.submit(head, "countersigned", "--patch", id).status).toBe(0);
	expect(f.cli("status", "7").status).toBe(0);
});

test("a repeated option cannot override the approved target or verdict", () => {
	const f = fixture();
	expect(f.submit(f.base, "unit-test-verified", "--head", f.head).status).toBe(2);
	expect(f.submit(f.head, "verifier-failed", "--verdict=unit-test-verified").status).toBe(2);
	expect(f.entry()).toBeNull();
});

test("nested calls see the whole revision regardless of Git display settings", () => {
	const f = fixture();
	const nested = join(f.repo, "nested");
	mkdirSync(nested);
	writeFileSync(join(nested, "file\nwith spaces"), "changed");
	f.git("mv", ".agents/skills/verify-app", "moved");
	const head = f.commit("change a protected path elsewhere");
	f.view({ headRefOid: head });
	const initial = f.cli("status", "7").stdout;
	expect(initial).toContain(".agents/skills/verify-app");
	f.git("config", "diff.relative", "true");
	f.git("config", "diff.algorithm", "histogram");
	f.git("config", "diff.orderFile", "order");
	writeFileSync(join(f.repo, "order"), "nested/*\n");
	expect(f.from(nested, "status", "7").stdout).toBe(initial);
	const result = f.from(nested, "record", "7", "--head", head, "--verdict", "unit-test-verified", "--evidence", "run");
	expect(result.stderr).toContain("policy");
	expect(f.entry()).toBeNull();
});

test("only the kit's own root rules and verification drivers are policy", () => {
	const f = fixture();
	writeFileSync(join(f.repo, "AGENTS.md"), "project rules");
	mkdirSync(join(f.repo, "agentic/tools/workspace"), { recursive: true });
	writeFileSync(join(f.repo, "agentic/tools/workspace/cli.ts"), "ordinary");
	const ordinary = f.commit("project guidance");
	f.view({ headRefOid: ordinary });
	expect(f.submit(ordinary).status).toBe(0);
	mkdirSync(join(f.repo, ".agents/skills/verify-agent-kit/scripts"), { recursive: true });
	writeFileSync(join(f.repo, ".agents/skills/verify-agent-kit/SKILL.md"), "trusted");
	let base = f.commit("identify the kit");
	mkdirSync(join(f.repo, "scripts"));
	for (const path of ["AGENTS.md", "scripts/validate", "scripts/check-skills.ts", ".agents/skills/verify-agent-kit/scripts/verify-kit", "agentic/tools/workspace/cli.ts"]) {
		writeFileSync(join(f.repo, path), "changed");
		const head = f.commit("change " + path);
		f.view({ headRefOid: head, baseRefOid: base });
		expect(f.cli("status", "7").stdout).toContain(path);
		expect(f.submit(head).stderr).toContain("policy");
		base = head;
	}
});

test("all guard entry points require independent review", () => {
	for (const path of ["opencode/git-guard.ts", "pi/extensions/git-interceptor.ts", "agentic/tools/git-guard/cli.ts"]) {
		const f = fixture();
		mkdirSync(join(f.repo, path, ".."), { recursive: true });
		writeFileSync(join(f.repo, path), "changed");
		const head = f.commit("change " + path);
		f.view({ headRefOid: head });
		f.graph(snapshot({ ...revision, base: f.base, head }));
		expect(f.submit(head).status).toBe(0);
		expect(f.entry()!.risk).toBe("high");
		expect(f.cli("ready", "7", "--head", head).stderr).toContain("independent");
	}
});
