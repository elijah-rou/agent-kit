# Choosing where to test

Name one guarantee, a sequence that could break it and an independent way to tell. List the choices the test must control. Inspect the project's tests, replay commands, saved failures, fuzz targets and simulator before choosing a tool.

Use the private workspace to try multiple approaches. Run a fuzzer against the parser and a model against the operations it produces, for example. Keep drivers, curated corpora, seeds, schedules, tool versions and replay commands together under `experiments/` in workspace Git. Preserve useful negative results and what a run could not reach. Isolate mutable runs and keep raw captures local. If instrumentation requires edits, apply them in a disposable copy and retain the adapter or patch privately.

## Before the first implementation

Trace one operation that could fail partway through. State what a caller may observe on each side of the critical event. For design advice, describe the smallest check. When implementing, exercise the real path and show that the check catches a plausible mistake.

- **Recovery.** Suppose a store promises atomic, durable replacement of two records. Before acknowledgement, recovery may return either complete pair. After success, require the new pair. In a disposable copy, try publishing before the data is durable, then separately try replying before publication is durable. Reopen through normal recovery, make another change and interrupt it again.
- **A new path with a fallback.** During an online index build, edit rows on both sides of the scan cursor. Compare queries with an independent scan before and after publication. If the index promises less work, count entries visited on a selective query. Force the fallback in a disposable copy. Correct rows alone can hide an index that never serves reads.

## Starting in an unfamiliar project

1. Pick one costly failure the team has seen or a guarantee a change puts at risk. Trace the operation from caller to effect. Check tests, callers and documentation for the allowed outcomes, including after a timeout or recovery. Flag an ambiguous guarantee before turning it into an assertion.
2. Run the project's usual command. Confirm the runtime and which tests ran. Look for controls the project already has, such as fake time, a test transport or a replaceable device. If there is no relevant test, exercise the smallest real entry point.
3. Reproduce one failure or plant a fault in a disposable copy. If the event occurs and the test passes, inspect what it observes and asserts. If the test cannot reach the event, control the smallest missing decision. If many histories remain plausible, try generating them in isolation.
4. Replay the smallest case in the project's runner when possible. For a fix, keep the regression that fails before and passes after. For advice, report the evidence and leave the checkout alone. Keep the exploration available privately even when the native test covers the discovered bug.

For example, a cache promised 100 ms from the latest write. Its read and removal tests passed. A native timer test caught an old expiry deleting a replacement. After that fix, Tear found another path in a disposable copy. Write, wait 1 ms, remove, recreate, then wait 99 ms. The first timer deleted the new entry a millisecond early. Both regressions ran with the project's own clock controls.

## What varies?

| Risk | Exercise |
| --- | --- |
| A rule fails for some values | Generate inputs for a property. Include boundaries, collisions and invalid values. Check a round trip or compare with a simpler implementation. |
| Results depend on history | Generate operations against the real system. Keep a small independent model of allowed replies and effects. Account for ambiguous outcomes such as a timeout after commit. |
| Unusual inputs reach untested paths | Fuzz the real implementation with valid and malformed inputs. Prefer a native coverage-guided target with the project's corpus and sanitizers. Minimize and replay the failing input in the affected build. |
| Order, time or faults change the result | Simulate the relevant events deterministically. Record the decisions that control their order. Keep the real state transitions and recovery code in the loop. |

Combine these where useful. A fuzzer can generate a history, a simulator can schedule it and a model can judge the result.

## Who controls the decisive event?

- **Existing harness.** Replay its closest case. Extend the workload, fault choices or assertions there if possible. Keep its scheduler, corpus and replay format. A ring buffer fuzzer that checks only length can miss an overwrite returning the wrong item. Compare reads with an independent queue.
- **The driver has enough control.** Public operations may suffice. A supported host may also expose the exact task or message ordering at risk. Tear can handle the test on its own if it can generate the relevant cases, force that order when needed, observe the result and replay a failure. Prove the smallest case in disposable state before adopting it.
- **An internal choice is missing.** If the driver cannot select which pending block reaches storage first, extend the project's simulator or build a test adapter at the storage interface. Let the real implementation issue requests. Give the test control over when they complete and which effects survive a crash. If the required change exceeds scope, identify the missing control and limit the claim.
- **Both layers help.** An outer driver can generate client histories while the simulator owns internal scheduling. Give each decision one owner. Preserve both the input and the internal trace so one command can replay the failure.

## Prove the boundary

Define legal faults and recovery assumptions. For a small set of possible orders, enumerate them. Show the intended event in a trace, then check that a controlled fault breaks the expected assertion. Include a control that must still succeed. Replay the minimized failure before and after repair. Report which choices remained outside the test.

For an existing simulator, record the revision, build mode, seed, overrides and stopping condition. Check which assertions ran. In a TigerBeetle VOPR exercise, crash-only mode with a 200-request limit and no time to run reported `PASSED (0 ticks)`. Verify the workload and fault occurred. Distinguish convergence from a skipped recovery check or a state the simulator judged unrecoverable. Report simulated ticks separately from trials.

Check safety throughout a fault and bounded progress once recovery is possible. For example, crash a leader within the protocol's fault tolerance. Restore a quorum, compare recovered history with acknowledged writes and verify that a new write completes within the recovery bound.
