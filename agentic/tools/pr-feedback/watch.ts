import { parseArgs } from "node:util";
import { setTimeout as sleep } from "node:timers/promises";
import { checks, fetchSnapshot, reviewBlockers, type Snapshot } from "../verify/ready.ts";
import { rejectDuplicates, SLUG, SHA } from "../verify/verify.ts";

const usage = `Usage: agentic watch-pr PR --repo owner/name --head SHA [--base BRANCH | --checks-only] [--timeout SECONDS] [--interval SECONDS]
Read one PR until checks settle or action is needed. Prints one JSON result.
A full watch pins the named base branch or the first observed target and base commit.
Defaults to 900 seconds, polling every 15 seconds. No write or approval.
Exit 0 settled, 1 needs attention, 2 invalid arguments, 5 timeout, 130 cancelled.`;

export function parse(args: string[]) {
	const { values, positionals, tokens } = parseArgs({ args, tokens: true, allowPositionals: true, options: {
		repo: { type: "string" }, head: { type: "string" }, base: { type: "string" }, "checks-only": { type: "boolean" },
		timeout: { type: "string", default: "900" }, interval: { type: "string", default: "15" },
	} });
	rejectDuplicates(tokens);
	const { repo, head, base } = values;
	const timeout = Number(values.timeout);
	const interval = Number(values.interval);
	const pr = Number(positionals[0]);
	if (positionals.length !== 1 || !Number.isSafeInteger(pr) || pr < 1 || !/^[1-9]\d*$/.test(positionals[0])
		|| !repo || !SLUG.test(repo) || !head || !SHA.test(head)
		|| (base !== undefined && (!base.trim() || values["checks-only"]))
		|| !Number.isInteger(timeout) || timeout < 1 || timeout > 86400
		|| !Number.isInteger(interval) || interval < 1 || interval > 3600) throw new Error(usage);
	return { repo, pr, head, base, timeout: timeout * 1000, interval: interval * 1000, checksOnly: values["checks-only"] };
}

type Target = ReturnType<typeof parse>;

export function outcome(target: Target, pr: Snapshot) {
	if (pr.headRefOid !== target.head || (target.base && target.base !== pr.baseRefName)) return "changed";
	if (pr.state === "MERGED") return "merged";
	if (pr.state !== "OPEN") return "closed";
	const ci = checks(target.head, pr);
	if (ci === "failed" || ci === "changed" || ci === "incomplete") return ci;
	if (!target.checksOnly && (pr.isDraft || reviewBlockers(pr).length || pr.mergeStateStatus === "DIRTY")) return "attention";
	if (ci === "pending" || ci === "absent") return ci;
	if (!target.checksOnly && pr.mergeStateStatus !== "CLEAN") return pr.mergeStateStatus === "UNKNOWN" ? "pending" : "attention";
	return "passed";
}

const runtime = {
	now: () => performance.now(),
	read: (target: Target, signal: AbortSignal) => fetchSnapshot(target, signal),
	wait: (ms: number, signal: AbortSignal) => sleep(ms, undefined, { signal }),
};

export async function watch(target: Target, cancel: AbortSignal, io = runtime) {
	const deadline = io.now() + target.timeout;
	const signal = AbortSignal.any([cancel, AbortSignal.timeout(target.timeout)]);
	let last: string | undefined;
	let base = target.base;
	let baseOid: string | undefined;
	try {
		while (!signal.aborted && io.now() < deadline) {
			const pr = await io.read(target, signal);
			if (signal.aborted || io.now() >= deadline) break;
			if (!target.checksOnly) {
				base ??= pr.baseRefName;
				baseOid ??= pr.baseRefOid;
			}
			last = baseOid && pr.state === "OPEN" && baseOid !== pr.baseRefOid ? "changed" : outcome({ ...target, base }, pr);
			if (last !== "pending" && last !== "absent") {
				return { result: last, observedHead: pr.headRefOid, observedBase: pr.baseRefName, observedBaseOid: pr.baseRefOid };
			}
			const remaining = deadline - io.now();
			if (remaining > 0) await io.wait(Math.min(remaining, target.interval), signal);
		}
	} catch (error) {
		if (!signal.aborted) throw error;
	}
	return { result: cancel.aborted ? "cancelled" : "timeout", last };
}

export async function main(args: string[]) {
	if (args[0] === "--help") return console.log(usage), 0;
	let target: Target;
	try {
		target = parse(args);
	} catch {
		return console.error(usage), 2;
	}
	const cancel = new AbortController();
	const stop = () => cancel.abort();
	process.once("SIGINT", stop);
	process.once("SIGTERM", stop);
	const { repo, pr, head } = target;
	try {
		const event = await watch(target, cancel.signal);
		console.log(JSON.stringify({ repo, pr, head, ...event }));
		switch (event.result) {
			case "merged": case "passed": return 0;
			case "timeout": return 5;
			case "cancelled": return 130;
			default: return 1;
		}
	} catch (error) {
		console.log(JSON.stringify({ repo, pr, head, result: "error", error: (error as Error).message }));
		return 1;
	} finally {
		process.off("SIGINT", stop);
		process.off("SIGTERM", stop);
	}
}
