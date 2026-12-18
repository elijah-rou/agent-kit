---
name: maintain-verification
description: Audit or update an existing product harness, release check or verification guide as behavior changes. Distinguish stale checks from real regressions. Skip routine unit test edits.
---

# Maintain verification

Run `agentic workspace` from the checkout and read the private project's `AGENTS.md` if present. Compare with the intended base to distinguish existing project checks from tooling added on a working branch. Keep affected project tests and their instructions current in the product patch. Maintain private exercises, experiments and notes in the workspace's separate Git history, including for projects we own. Preserve prior cases and replay commands across tasks. Keep new agent infrastructure there unless the user or project explicitly requests it in the repository. Preserve existing work when ownership is unclear.

For an audit, respect its requested edit scope. A verification-only repair leaves product behavior untouched. If a required file is protected, respect that boundary. Verify the intended edit in a disposable copy if possible, preserve a usable patch and report the unapplied work.

## Trace what changed

Find the existing exercise, its callers, CI entry point, fixtures and documented journeys. Compare the intended contract with current source, tests and actual behavior. Inspect changed entry points and their neighbors. For a full audit, include every mapped feature and check recent changes for missing journeys. Verify that listed commands and links resolve, and that each drive reaches the behavior it claims to test.

Run the original exercise before editing it. If it stops early, exercise the remaining paths independently. Check instance health, build identity, prerequisites and isolated state before attributing a failure to the product. Inspect the real result even when the source looks correct.

Before changing a generator, model, fuzz target or simulator, replay saved cases with the existing runner. Compare the events reached and the assertions exercised after the change. A shorter run can silently drop the recovery phase or stop reversing replies. If a seed, schedule or input no longer replays, reproduce the original defect in isolation before replacing the case. Rerun exploration.

For Tear, consult its guide in `verification`. Replay the token with any required simulator trace. Check exported tests against their pins and run them in the configured runner.

| Finding | Response |
| --- | --- |
| Guide contradicts confirmed intent and working behavior | Correct the instructions and retry them literally. |
| Working behavior is missing coverage or the driver is stale | Fix the selector, fixture, assertion, environment or command. Add the missing path and prove it catches a controlled fault. |
| The product violates the agreed contract | Keep the expected behavior intact. Reproduce and repair within scope. For verification-only work, retain the failing check and report the product defect with evidence. |
| Required external prerequisite is unavailable | Report the affected path, attempted action and exact missing condition. Missing data the harness owns is a fixture failure. |

## Recheck

Run the changed path and affected neighbors from fresh state. Ensure a shared fixture cannot make one test depend on another. For flaky behavior, preserve the failing sequence and reproduce it under controlled conditions. A passing retry alone cannot clear a failure.

Recheck the normal entry point, test selection, exit status, independent effects and cleanup. Preserve evidence of remaining failures. Distinguish confirmed coverage from blocked or untested paths. Keep policy changes visible for independent review. Never weaken an assertion to match a regression or let a changed gate approve itself.
