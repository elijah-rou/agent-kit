import { createHash } from "node:crypto";
import { lstatSync, mkdirSync, realpathSync } from "node:fs";
import { dirname, isAbsolute, join } from "node:path";
import { githubSlug, run } from "../verify/verify.ts";

const usage = `Usage: agentic workspace [--create]
Print the private project directory for the current Git checkout.
Lookup is read-only. --create makes missing directories without replacing files.`;

function projectKey() {
	const git = (...args: string[]) => run("git", args).toString().replace(/\n$/, "");
	git("rev-parse", "--show-toplevel");
	const remotes = git("remote").split("\n");
	const name = ["upstream", "origin"].find(candidate => remotes.includes(candidate));
	const hash = (value: string) => createHash("sha256").update(value).digest("hex");
	if (name) {
		const remote = git("remote", "get-url", name).replace(/^(https?:\/\/)[^/]*@/i, "$1");
		const slug = githubSlug(remote);
		if (slug) return ["github.com", ...slug.split("/")];
		if (/^(?:[a-z]+:\/\/|[^/\s]+:)/i.test(remote)) return ["remote", hash(remote)];
	}
	const common = git("rev-parse", "--path-format=absolute", "--git-common-dir");
	return ["local", hash(realpathSync(common))];
}

const stat = (path: string) => lstatSync(path, { throwIfNoEntry: false });

function outsideCheckout(directory: string) {
	if (stat(join(directory, ".git"))) throw new Error("Workspace would be inside a Git checkout");
}

function workspace(create: boolean) {
	const home = process.env.HOME;
	if (!home || !isAbsolute(home) || /[\r\n]/.test(home)) throw new Error("Expected an absolute HOME");
	const key = projectKey();
	let directory = realpathSync(home);
	for (let parent = directory; parent !== dirname(parent); parent = dirname(parent)) outsideCheckout(parent);
	const root = join(directory, "Projects/agent-workspace");
	for (const part of ["Projects", "agent-workspace", "projects", ...key]) {
		directory = join(directory, part);
		if (create) mkdirSync(directory, { mode: 0o700, recursive: true });
		const entry = stat(directory);
		if (!entry) continue;
		if (!entry.isDirectory()) throw new Error("Expected a real directory at " + directory);
		outsideCheckout(directory);
		if (directory === root && (entry.uid !== process.getuid?.() || (entry.mode & 0o077))) {
			throw new Error("Expected a private, user-owned agent-workspace directory");
		}
	}
	if (stat(join(directory, "AGENTS.md"))?.isFile() === false || stat(join(directory, "verification"))?.isDirectory() === false) {
		throw new Error("Expected a regular AGENTS.md and a real verification directory");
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
