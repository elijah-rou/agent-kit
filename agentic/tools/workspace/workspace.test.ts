import { afterEach, expect, test } from "bun:test";
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const cli = resolve(import.meta.dir, "../../bin/agentic");
const homes: string[] = [];
afterEach(() => {
	for (const home of homes.splice(0)) rmSync(home, { recursive: true, force: true });
});

function fixture() {
	const home = realpathSync(mkdtempSync(join(tmpdir(), "agent home-")));
	homes.push(home);
	const env = { HOME: home, PATH: process.env.PATH, GIT_CONFIG_NOSYSTEM: "1", GIT_CONFIG_GLOBAL: "/dev/null" };
	const root = join(home, "Projects/agent-workspace");
	const repo = join(home, "Projects/app");
	mkdirSync(repo, { recursive: true });
	const git = (cwd: string, ...args: string[]) => execFileSync("git", args, { cwd, env, encoding: "utf8" }).trim();
	git(repo, "init", "-qb", "main");
	git(repo, "-c", "user.name=Test", "-c", "user.email=test@example.invalid", "commit", "-qm", "Start", "--allow-empty");
	function workspace(cwd: string, ...args: string[]) {
		return spawnSync(cli, ["workspace", ...args], { cwd, env, encoding: "utf8" });
	}
	function lookup(cwd: string, ...args: string[]) {
		const result = workspace(cwd, ...args);
		expect(result.stderr).toBe("");
		expect(result.status).toBe(0);
		return result.stdout.trimEnd();
	}
	return { home, root, repo, git, workspace, lookup };
}

test("fork, upstream clone and linked worktree share private instructions without changing any checkout", () => {
	const { home, root, repo, git, lookup } = fixture();
	git(repo, "remote", "add", "origin", "git@github.com:fork/app.git");
	const fork = lookup(repo);
	expect(fork).toBe(join(root, "projects/github.com/fork/app"));
	git(repo, "remote", "add", "upstream", "https://github.com/Team/App.git");
	const project = lookup(repo);
	expect(project).toBe(join(root, "projects/github.com/team/app"));
	expect(existsSync(root)).toBe(false);
	const worktree = join(home, "another checkout");
	git(repo, "worktree", "add", "-q", "--detach", worktree);
	const subdir = join(worktree, "src");
	mkdirSync(subdir);
	expect(lookup(subdir, "--create")).toBe(project);
	expect(statSync(root).mode & 0o777).toBe(0o700);
	expect(statSync(project).mode & 0o777).toBe(0o700);
	writeFileSync(join(project, "AGENTS.md"), "Check the draft");
	const clone = join(home, "clone");
	git(home, "clone", "-q", repo, clone);
	git(clone, "remote", "set-url", "origin", "ssh://git@github.com/team/app.git");
	for (const cwd of [repo, worktree, clone]) {
		expect(readFileSync(join(lookup(cwd, "--create"), "AGENTS.md"), "utf8")).toBe("Check the draft");
		expect(git(cwd, "status", "--porcelain", "--ignored")).toBe("");
	}
	expect(existsSync(fork)).toBe(false);
});

test("no remote shares context only within the same Git repository", () => {
	const { home, repo, git, lookup } = fixture();
	const other = join(home, "other/app");
	const linked = join(home, "linked");
	git(repo, "worktree", "add", "-q", "--detach", linked);
	git(home, "clone", "-q", repo, other);
	git(other, "remote", "remove", "origin");
	expect(lookup(repo)).toBe(lookup(linked));
	expect(lookup(repo)).not.toBe(lookup(other));
});

test("version guides, exercises and dependency pins together without touching product history or committing outputs", () => {
	const { home, repo, root, git, lookup, workspace } = fixture();
	git(repo, "remote", "add", "origin", "https://github.com/target/evidence.git");
	const original = git(repo, "rev-parse", "HEAD");
	const project = lookup(repo);
	mkdirSync(project, { recursive: true, mode: 0o700 });
	writeFileSync(join(project, "AGENTS.md"), "Release steps");
	expect(lookup(repo)).toBe(project);
	expect(existsSync(join(root, ".git"))).toBe(false);
	expect(lookup(repo, "--create")).toBe(project);
	expect(git(project, "rev-parse", "--show-toplevel")).toBe(root);
	expect(git(root, "remote")).toBe("");
	expect(git(root, "ls-files")).toBe("");
	expect(workspace(root, "--create").status).toBe(1);
	for (const path of ["verification", "experiments", "evidence", "experiments/node_modules"]) mkdirSync(join(project, path));
	for (const path of ["verification/run", "experiments/model.ts", "experiments/bun.lock", "experiments/package.json",
		"evidence/run.json", ".env", "experiments/node_modules/installed", "debug.log"]) writeFileSync(join(project, path), "fixture");
	expect(git(project, "ls-files", "-o", "--exclude-standard", "--", ".").split("\n")).toEqual([
		"AGENTS.md", "experiments/bun.lock", "experiments/model.ts", "experiments/package.json", "verification/run",
	]);
	git(root, "add", "--", ".gitignore", "projects");
	git(root, "-c", "user.name=Test", "-c", "user.email=test@example.invalid", "commit", "-qm", "Save experiment");
	const version = git(root, "rev-parse", "HEAD");
	const privateTree = join(home, "private-tree");
	git(root, "worktree", "add", "-q", "--detach", privateTree);
	expect(workspace(privateTree, "--create").status).toBe(1);
	writeFileSync(join(root, ".gitignore"), "custom\n");
	expect(lookup(repo, "--create")).toBe(project);
	expect(readFileSync(join(root, ".gitignore"), "utf8")).toBe("custom\n");
	expect(git(root, "rev-parse", "HEAD")).toBe(version);
	expect(git(project, "show", "HEAD:./AGENTS.md")).toBe("Release steps");
	expect(git(repo, "rev-parse", "HEAD")).toBe(original);
	expect(git(repo, "status", "--porcelain", "--ignored")).toBe("");
});

test("only a standalone repository at the workspace root can own project files", () => {
	const { repo, root, git, lookup, workspace } = fixture();
	mkdirSync(root, { mode: 0o700 });
	symlinkSync(join(repo, ".git"), join(root, ".git"));
	expect(workspace(repo, "--create").status).toBe(1);
	rmSync(join(root, ".git"));
	git(repo, "worktree", "add", "-q", "--detach", root);
	expect(workspace(repo, "--create").status).toBe(1);
	git(repo, "worktree", "remove", root);
	const path = lookup(repo, "--create");
	git(path, "init", "-q");
	expect(workspace(repo).status).toBe(1);
});

test("remote text cannot supply directories or disclose credentials", () => {
	const { root, repo, git, lookup } = fixture();
	git(repo, "remote", "add", "origin", "https://private-value@example.invalid/team/app.git");
	const first = lookup(repo);
	expect(first).not.toContain("private-value");
	git(repo, "remote", "set-url", "origin", "https://example.invalid/team/app.git");
	expect(lookup(repo)).toBe(first);
	git(repo, "remote", "set-url", "origin", "https://github.com/../../escape");
	const second = lookup(repo, "--create");
	expect(second).not.toBe(first);
	expect(second.startsWith(join(root, "projects") + "/")).toBe(true);
	expect(second).not.toContain("escape");
});

test("refuse a bare repository and leave an existing shared directory alone", () => {
	const { home, root, repo, git, workspace } = fixture();
	const bare = join(home, "bare");
	git(home, "init", "--bare", "-q", bare);
	expect(workspace(bare, "--create").status).toBe(1);
	expect(existsSync(root)).toBe(false);
	mkdirSync(root);
	chmodSync(root, 0o755);
	expect(workspace(repo, "--create").status).toBe(1);
	expect(statSync(root).mode & 0o777).toBe(0o755);
	expect(readdirSync(root)).toEqual([]);
});

test("reject ambiguous destinations before writing or returning a path", () => {
	const { home, root, repo, git, workspace } = fixture();
	for (const [cwd, args] of [[home, ["--create"]], [repo, ["--guess"]]] as const) {
		expect(workspace(cwd, ...args).status).not.toBe(0);
	}
	expect(existsSync(root)).toBe(false);
	mkdirSync(root, { mode: 0o700 });
	symlinkSync(repo, join(root, "projects"));
	for (const args of [[], ["--create"]]) {
		const result = workspace(repo, ...args);
		expect(result.status).toBe(1);
		expect(result.stdout).toBe("");
	}
	expect(readdirSync(repo)).toEqual([".git"]);
	rmSync(join(root, "projects"));
	git(join(home, "Projects"), "init", "-q");
	expect(workspace(repo, "--create").status).toBe(1);
	expect(readdirSync(root)).toEqual([]);
});

test("existing private context cannot redirect discovery into the product", () => {
	const { repo, lookup, workspace } = fixture();
	const project = lookup(repo, "--create");
	for (const name of ["AGENTS.md", "verification", "experiments"]) {
		const path = join(project, name);
		symlinkSync(repo, path);
		expect(workspace(repo).status).toBe(1);
		expect(workspace(repo, "--create").status).toBe(1);
		rmSync(path);
	}
	expect(readdirSync(repo)).toEqual([".git"]);
});
