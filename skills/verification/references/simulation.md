# Choosing where to test

Name one guarantee, a sequence that could break it and an independent way to tell. List the choices the test must control. Inspect the project's tests, replay commands, saved failures, fuzz targets and simulator before choosing a tool.

## What varies?

| Risk | Exercise |
| --- | --- |
| A rule fails for some values | Generate inputs for a property. Include boundaries, collisions and invalid values. Check a round trip or compare with a simpler implementation. |
| Results depend on history | Generate operations against the real system. Keep a small independent model of allowed replies and effects. Account for ambiguous outcomes such as a timeout after commit. |
| Unusual inputs reach untested paths | Fuzz the real implementation with valid and malformed inputs. Prefer a native coverage-guided target with the project's corpus and sanitizers. Minimize and replay the failing input in the affected build. |
| Order, time or faults change the result | Simulate the relevant events deterministically. Record the decisions that control their order. Keep the real state transitions and recovery code in the loop. |

Combine these where useful. A fuzzer can generate a history, a simulator can schedule it and a model can judge the result.

## Who controls the decisive event?

- **Existing harness.** Replay its closest case. Extend the workload, fault choices or assertions there if possible. Keep its scheduler, corpus and replay format.
- **The driver has enough control.** Public operations may suffice. A supported host may also expose the exact task or message ordering at risk. Tear can handle the test on its own if it can generate the relevant cases, force that order when needed, observe the result and replay a failure. Prove the smallest case in disposable state before adopting it.
- **An internal choice is missing.** If the driver cannot select which pending block reaches storage first, extend the project's simulator or build a test adapter at the storage interface. Let the real implementation issue requests. Give the test control over when they complete and which effects survive a crash. If the required change exceeds scope, identify the missing control and limit the claim.
- **Both layers help.** An outer driver can generate client histories while the simulator owns internal scheduling. Give each decision one owner. Preserve both the input and the internal trace so one command can replay the failure. Skip the extra driver when the simulator already covers both.

## Prove the boundary

Define legal faults and recovery assumptions. For a small set of possible orders, enumerate them. Show the intended event in a trace, then check that a controlled fault breaks the expected assertion. Check safety throughout and progress within a bound once faults stop and recovery conditions hold. Replay the minimized failure before and after repair. Report which choices remained outside the test.

For example, to check that an acknowledged write survives leader loss, schedule replication messages and storage completions separately. Crash the leader within the protocol's fault tolerance. Restore a quorum and check the recovered history against acknowledged writes. Verify that a new write completes within the recovery bound.
