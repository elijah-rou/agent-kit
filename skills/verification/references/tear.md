# Testing with Tear

Identify the choices the host exposes and the effects the test can observe. A Tear model can drive a project's simulator through an adapter when it adds useful client histories. Keep internal scheduling with the simulator. A replay token captures Tear's choices. Retain any separate simulator input needed to reproduce the run.

Check the test commands, lockfile and existing harness. You can install and keep Tear in the private workspace even if the project uses another framework. From the target, run `agentic workspace --create`. Create an experiment under the returned directory's `experiments/`, install there and pass the target checkout or binary explicitly. Pin the development dependency (`@anomaly/tear` for TypeScript). Commit the manifest, lockfile, generator or model, minimized cases and replay instructions to workspace Git. Keep installed packages and failure caches untracked.

Reuse the experiment across revisions. Recheck the target build and replay the saved case before expanding exploration. Keep the model after adding a native regression. When the project already uses Tear, follow its conventions for project tests. Introduce Tear into the product only on explicit request.

Read `node_modules/@anomaly/tear/skills/tear/SKILL.md` or run the local `tear skill` (with Bun, `bunx --no-install tear skill`). For technical details, use local help and select the installed version's tag in the [Tear book](https://github.com/anomalyco/tear/tree/v0.4.0/web/book/src/content/docs). Follow the user's scope for stopping and repairs. Report defects found during test-only work. Never mask one with `knownBug` to get a pass.

## Start small

- **Property tests** use the existing runner (`@anomaly/tear/pbt` and its runner adapter in TypeScript). Start with one generator and one rule such as a round trip. Include boundaries and collisions.
- **Model tests** drive the real implementation through a host. Start fresh each trial with one host, two to four actions, one or two named invariants and about ten steps. Inspect replies and check observable state after each step settles. Track only facts needed to judge the result. Substitute external services at the network boundary.
- **Overlapping calls** belong in the first pass when production allows them. For a local host (`*.tear.ts`), declare `concurrency: 2` and verify the calls overlap. Check the whole round without assuming reply order. For a queue, count successful claims for one job across both workers. A final owner field alone can hide a double claim.
- **Task ordering** inside an application needs a host scheduler that controls the relevant tasks. Only then use `--schedule random` or `--schedule pct`. Verify the interleaving with a trace or coverage label.

TypeScript models require Bun. Run explicit files, for example `tear test tests/queue.tear.ts --runs 200`. Omit `--concurrency` to use the local model's declared width or narrow it for comparison. Systems reject that flag. Expand one dimension per pass.

For `tear test`, exit 0 means pass, 1 means failure, 2 is inconclusive and 3 indicates usage or infrastructure trouble. Check the executed steps and failure kind. A host that failed to start produced exit 1 and a replay token with zero steps. Report that blockage separately. A substitute harness can isolate the logic while the original replay remains unverified.

## Match the control to the failure

| Case | What to drive and check |
| --- | --- |
| CLI arguments | Generate argument arrays in the project's test runner. Spawn the real command without a shell. One saved argument `"a b"` became two on readback when the command flattened its arguments. Check a fresh invocation and the stored data. |
| Timers | On a local host with `clock: "virtual"`, use `w.env.advance(ms)` to cross exact deadlines. Check just before and at expiry. This clock and a runtime scheduler cannot both own the host. Confirm the failure under the project's runtime too. |
| Messages | A system (`*.system.ts`) takes one action per step. Hold a link with `w.env.hold("sender>printer")`, send a job, confirm cancellation through another client, then release the link. With `horizonMs: 0`, advance time explicitly. Check that only a second, uncancelled job prints. |
| Browser | Use `browser()` from `@anomaly/tear-browser` with compatible Chromium. Submit two lookups through the controls. Answer the actual pending calls in both orders. Compare the visible result with the latest selection. Use `--record` to inspect the failing frame. |

Count trials that reached the risk. In the browser example, the older reply arrived last in 93 of 200 passing trials. A run that only returned replies in submission order would miss the bug. If a coverage label includes a witness token, try replaying it against a controlled fault. A passing cancellation witness exposed the printer defect in six steps, one fewer than the original failure.

## Worked example with SQLite

In a disposable Tear 0.4.0 model, a transfer of 10 should change balances from `[100, 0]` to `[90, 10]` exactly once. Two planted faults needed different controls.

- **Duplicate transfer.** Tear shrank five steps to `loseReply(1) → restart → retry(1)`. The host dropped the reply after commit. Deduplicating from memory produced `[80, 20]` with one receipt. Checking each balance caught the duplicate. Replay passed once the ledger consulted the receipt stored with the transfer.
- **Lost transfer.** The public model passed 200 trials with syncing disabled. A test adapter recorded actual writes and flushes through SQLite's virtual file system. Tear could then choose `submit(1) → powerCut(keep receipts)`. After acknowledgement, only the receipt page among the pending writes survived. SQLite's integrity check passed with the receipt present and balances still at `[100, 0]`. Replay passed with syncing restored because the adapter preserved every flushed write.

Use a coverage label such as `w.collect("retry-after-restart")` when the sequence actually occurs. In this run, 113 of 200 trials exercised that sequence. None of the public operations could choose which page survived.

## Reproduce and retain

Prove the check catches the prior defect or a controlled fault in a scratch copy. Inspect and rerun the printed replay command. Confirm the same assertion fails. After fixing the defect or removing the planted bug, replay the same case and rerun exploration. Investigate divergent replays.

- **Property** (`tpbt2_`). Use `PBT_REPLAY` with the original runner and property. Preserve the shrunk input as an explicit example, such as `.example([...])` in TypeScript. Keep the local failure cache private.
- **Model** (`tpbt1_`). Use `tear test` with the original file, test ID, flags and `--replay` token. Add `--twice` to compare replays. Keep an ordinary regression when it reliably catches the defect. Preserve all valid outcomes. If either worker may win, assert one winner and matching ownership without fixing the winner's identity. Retain the model and replay when the schedule matters.

For supported TypeScript models, pin the shrunk case **after** verifying the fix. For example, `tear pin FILE TOKEN --id double-claim --kind property --runner bun` records a passing replay in `tear.pins.json`. A `bug` pin expects a failing replay. Export with `tear export --pins`, check with `tear export --pins --check` and run the generated test. Bun exports need `@anomaly/tear/bun/preload` in the test preloads. Confirm the regression still catches the original fault.

Report the revision, tool version, invariant, actual trial and step counts where available, and limits on what was controlled. Keep the seed, minimized case and replay command with the private evidence. Distinguish planted faults from product defects.
