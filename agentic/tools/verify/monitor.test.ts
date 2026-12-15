import { expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { parse, watch, outcome } from "../pr-feedback/watch.ts";
import { snapshot, revision } from "./fixtures.ts";

const args = ["7", "--repo", revision.repo, "--head", revision.head, "--timeout", "60", "--interval", "10"];
const target = parse(args);

async function replay(event: "done" | "stalled" | "stop" | "late" | "review" | "head" | "failed") {
	const cancel = new AbortController();
	let polls = 0;
	let time = 0;
	const output = await watch(target, cancel.signal, {
		now: () => time,
		async read() {
			polls++;
			const pr = snapshot();
			if (polls < 3 || event === "stalled") pr.commits.nodes[0].commit.statusCheckRollup!.state = "PENDING";
			else if (event === "late") time = target.timeout;
			else if (event === "review") pr.reviewDecision = "CHANGES_REQUESTED";
			else if (event === "head") pr.headRefOid = revision.base;
			else if (event === "failed") pr.commits.nodes[0].commit.statusCheckRollup!.state = "FAILURE";
			return pr;
		},
		async wait(ms) {
			if (event === "stop") cancel.abort();
			time += ms;
		},
	});
	return { result: output.result, polls, time };
}

test("a single terminal result follows duplicate observations", async () => {
	expect(await replay("done")).toEqual({ result: "passed", polls: 3, time: 20_000 });
	expect((await replay("review")).result).toBe("attention");
	expect((await replay("head")).result).toBe("changed");
	expect((await replay("failed")).result).toBe("failed");
});

test("timeouts reject late success and stop prevents another read", async () => {
	expect(await replay("stalled")).toEqual({ result: "timeout", polls: 6, time: 60_000 });
	expect((await replay("late")).result).toBe("timeout");
	expect((await replay("stop")).polls).toBe(1);
	expect((await replay("stop")).result).toBe("cancelled");
	expect((await replay("done")).result).toBe("passed");
});

test("CI-only monitoring stays distinct from landing", () => {
	const pr = snapshot();
	pr.reviewDecision = "REVIEW_REQUIRED";
	expect(outcome(target, pr)).toBe("attention");
	expect(outcome({ ...target, checksOnly: true }, pr)).toBe("passed");
	pr.state = "MERGED";
	expect(outcome(target, pr)).toBe("merged");
	pr.state = "CLOSED";
	expect(outcome(target, pr)).toBe("closed");
});

test("unknown scope and unbounded waits are rejected", () => {
	for (const bad of [[], ["7"], [...args, "8"], [...args, "--all"], [...args, "--timeout", "0"], [...args, "--interval", "-1"]]) {
		expect(() => parse(bad)).toThrow();
	}
});

test("a second repository or head cannot redirect a watch", () => {
	expect(() => parse([...args, "--repo", "other/app"])).toThrow();
	expect(() => parse([...args, "--head=" + revision.base])).toThrow();
	const feedback = join(import.meta.dir, "../pr-feedback/cli.ts");
	const run = spawnSync(process.execPath, [feedback, "7", "--repo", revision.repo, "--repo", "other/app"], { env: { PATH: "/nonexistent" } });
	expect(run.status).toBe(2);
});

test("a full watch binds the destination even when the head stays the same", async () => {
	const expected = parse([...args, "--base", "main"]);
	const changed = snapshot({ ...revision, target: "release" });
	expect(outcome(expected, changed)).toBe("changed");
	expect(outcome({ ...target, checksOnly: true }, changed)).toBe("passed");
	expect(() => parse([...args, "--base", "main", "--base", "release"])).toThrow();
	expect(() => parse([...args, "--base", "main", "--checks-only"])).toThrow();
	for (const change of [{ baseRefName: "release" }, { baseRefOid: revision.head }]) {
		const first = snapshot();
		first.commits.nodes[0].commit.statusCheckRollup!.state = "PENDING";
		const queue = [first, Object.assign(snapshot(), change)];
		const event = await watch(target, new AbortController().signal, {
			now: () => 0, read: async () => queue.shift()!, wait: async () => {},
		});
		expect(event).toMatchObject({ result: "changed", observedHead: revision.head, observedBase: change.baseRefName ?? "main" });
		expect(queue).toHaveLength(0);
	}
});
