import { expect, test } from "bun:test";
import { main, parseArgs } from "../../vendor/watch-pr/cli.ts";
import { fakeReader, pendingCheck, passingCheck } from "../../vendor/watch-pr/fakes.test-helper.ts";

// Replay the foreground wait without a network, scheduler or wall-clock delay.
async function scenario(outcome: "complete" | "stop" | "timeout") {
	const reader = fakeReader();
	let time = 0;
	let polls = 0;
	const signals: boolean[] = [];
	const run = main(["--terminal-only", "--owner", "owner", "--repo", "repo", "--pr", "7", "--interval", "10", "--timeout", "60"], {
		reader: {
			...reader,
			async checksFastPath() {
				polls++;
				return { kind: "checks", checks: [outcome === "complete" && polls === 3 ? passingCheck() : pendingCheck()] };
			},
		},
		clock: {
			now: () => time,
			observedAt: () => new Date(time * 1000).toISOString(),
			async sleep(seconds) {
				if (outcome === "stop") throw new Error("cancelled");
				time += seconds;
			},
		},
		stdout: line => signals.push(JSON.parse(line).terminal),
		stderr: line => { throw new Error(line); },
	});
	if (outcome === "stop") await expect(run).rejects.toThrow("cancelled");
	else expect(await run).toBe(outcome === "complete" ? 0 : 5);
	expect(reader.calls).not.toContain("openPullRequests");
	return { signals, time, polls };
}

test("one target, duplicate pending observations, one terminal notification", async () => {
	const { signals, polls } = await scenario("complete");
	expect(polls).toBe(3);
	expect(signals).toEqual([true]);
});
test("stop cancels the wait before another poll", async () => {
	expect((await scenario("stop")).polls).toBe(1);
});
test("a stalled check returns control at the deadline", async () => {
	expect((await scenario("timeout")).time).toBe(60);
});

test("background waiting cannot silently select a queue or run indefinitely", () => {
	const io = { stdout() {}, stderr() {} };
	for (const args of [[], ["--pr", "7", "--stack"], ["--pr", "7", "--queued-stack"]]) {
		expect(() => parseArgs(["--terminal-only", ...args], io)).toThrow();
	}
	expect(parseArgs(["--terminal-only", "--pr", "7"], io).polling.timeout).toBe(900);
});
