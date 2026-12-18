import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { lstatSync, mkdirSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, sep } from "node:path";
import { githubSlug, run } from "../verify/verify.ts";

const usage = `Usage: agentic workspace [--create]
Print the private project directory for the current Git checkout.
Lookup is read-only. --create prepares a private local Git repository and project
directories without staging, committing or publishing anything.`;

const ignores = `node_modules/
.venv/
__pycache__/
.cache/
.tear-failures/
target/
coverage/
evidence/
*.log
.env
.env.*
.npmrc
.DS_Store
!/projects/github.com/*/
!/projects/github.com/*/*/
`;

function projectKey(root: string) {
	const git = (...args: string[]) => run("git", args).toString().replace(/\n$/, "");
	git("rev-parse", "--show-toplevel");
	const common = realpathSync(git("rev-parse", "--path-format=absolute", "--git-common-dir"));
	if (common === join(root, ".git")) throw new Error("Run from a product repository outside the private workspace");
	const remotes = git("remote").split("\n");
	const name = ["upstream", "origin"].find(candidate => remotes.includes(candidate));
	const hash = (value: string) => createHash("sha256").update(value).digest("hex");
	if (name) {
		const remote = git("remote", "get-url", name).replace(/^(https?:\/\/)[^/]*@/i, "$1");
		const slug = githubSlug(remote);
		if (slug) return ["github.com", ...slug.split("/")];
		if (/^(?:[a-z]+:\/\/|[^/\s]+:)/i.test(remote)) return ["remote", hash(remote)];
	}
	return ["local", hash(common)];
}

const stat = (path: string) => lstatSync(path, { throwIfNoEntry: false });

function outsideCheckout(directory: string) {
	if (stat(join(directory, ".git"))) throw new Error("Workspace would be inside a Git checkout");
}

function workspaceGit(root: string, ...args: string[]) {
	return execFileSync("git", args, {
		cwd: root, encoding: "utf8", stdio: "pipe", timeout: 10_000,
		env: { HOME: process.env.HOME, PATH: process.env.PATH },
	}).trimEnd();
}

function checkRoot(root: string) {
	const metadata = join(root, ".git");
	const entry = stat(metadata);
	if (entry && (!entry.isDirectory() ||
		workspaceGit(root, "rev-parse", "--path-format=absolute", "--show-toplevel", "--git-common-dir") !== root + "\n" + metadata)) {
		throw new Error("Expected a standalone repository at the private workspace root");
	}
	if (stat(join(root, ".gitignore"))?.isFile() === false) throw new Error("Expected a regular workspace .gitignore");
}

function workspace(create: boolean) {
	const home = process.env.HOME;
	if (!home || !isAbsolute(home) || /[\r\n]/.test(home)) throw new Error("Expected an absolute HOME");
	let directory = realpathSync(home);
	for (let parent = directory; parent !== dirname(parent); parent = dirname(parent)) outsideCheckout(parent);
	const root = join(directory, "Projects/agent-workspace");
	const cwd = realpathSync(process.cwd());
	if (cwd === root || cwd.startsWith(root + sep)) throw new Error("Run from the target checkout outside the private workspace");
	const key = projectKey(root);
	for (const part of ["Projects", "agent-workspace", "projects", ...key]) {
		directory = join(directory, part);
		if (create) mkdirSync(directory, { mode: 0o700, recursive: true });
		const entry = stat(directory);
		if (!entry) continue;
		if (!entry.isDirectory()) throw new Error("Expected a real directory at " + directory);
		if (directory === root) {
			if (entry.uid !== process.getuid?.() || (entry.mode & 0o077)) {
				throw new Error("Expected a private, user-owned agent-workspace directory");
			}
			checkRoot(root);
		} else {
			outsideCheckout(directory);
		}
	}
	if (stat(join(directory, "AGENTS.md"))?.isFile() === false) throw new Error("Expected a regular project AGENTS.md");
	for (const name of ["verification", "experiments", "evidence"]) {
		const path = join(directory, name);
		if (stat(path)?.isDirectory() === false) throw new Error("Expected a real directory at " + path);
		outsideCheckout(path);
	}
	if (create) {
		if (!stat(join(root, ".git"))) workspaceGit(root, "init", "-q", "-b", "main");
		const file = join(root, ".gitignore");
		if (!stat(file)) writeFileSync(file, ignores, { flag: "wx", mode: 0o600 });
	}
	return directory;
}

const args = process.argv.slice(2);
if (args.length === 1 && ["-h", "--help"].includes(args[0])) {
	console.log(usage);
} else if (args.length > 1 || (args.length === 1 && args[0] !== "--create")) {
	console.error(usage);
	process.exitCode = 2;
} else {
	try {
		console.log(workspace(args[0] === "--create"));
	} catch (error) {
		console.error(error instanceof Error ? error.message : String(error));
		process.exitCode = 1;
	}
}
