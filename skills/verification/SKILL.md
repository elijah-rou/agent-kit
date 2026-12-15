---
name: verification
description: Use when implementing, debugging, removing or reviewing behavior, validating an integration or UI, setting up reproducible checks, or taking a pull request through CI and review.
---

# Verification

Start with what the user should be able to observe. Read the repository's instructions and existing checks. A one-line fix may need only a direct read and a diff. A risky migration deserves an isolated rehearsal, failure case and demonstrated recovery.

## Establish the outcome

Recover decisions across turns. Include earlier commitments still in force, explicit removals, corrections and exclusions. A suggestion stays a suggestion until accepted. For each important promise, identify what would expose a plausible partial implementation. Keep this in working context or an existing plan.

Inspect the implementation and its callers. Reproduce the reported symptom with the original input where safe. Narrow the failure by changing one variable at a time. Use a small disposable prototype when the uncertainty is empirical. For risky design choices, see [engineering checks](references/engineering.md).

## Exercise and repair

1. Start with the smallest boundary that demonstrates behavior. Show that a regression check catches the defect on the prior revision, a controlled revert or a deliberately faulty fixture. Check observable results, including what stays untouched.
2. Correct the cause. Run the same input through the new implementation. Inspect outputs, exit status and side effects independently. Diagnose failures, repair and repeat. Change approach when another identical attempt would teach nothing.
3. Drive the real entry point and its affected neighbors. For a UI, reproduce the interaction in the application, inspect the rendered result before and after, and check relevant sizes, input methods and failure states. Use private screenshots or recordings when useful. Compilation alone cannot show that an interaction works.
4. For removal, inspect shipped files, discovery, registration, dependencies, documentation and tests. Rehearse upgrades as well as a fresh installation. Check absence in the installed result and preservation of unrelated state. See [repository fixtures](references/repository.md).
5. Verify the final integrated tree with the repository's canonical command. Rerun affected checks after changes. Compare the entire delivery against the agreement, including earlier commits and generated or installed outputs. Close remaining gaps within scope.

For measurements, [time the command](references/command-benchmarks.md) and [explain the number](references/explain-the-number.md). For regression design, [test behavior](references/test-behavior-not-implementation.md).

## Wait, resume and report

For extended work retain the target, revision, remaining conditions, evidence and next safe action in existing task state. Use runtime completion events or a bounded foreground wait on the exact process, service or job. Set a deadline and a condition for progress. Respond to failure, a changed revision, new feedback, a stall or completion. Cancel outstanding work on stop. A terminated session has no watcher.

After interruption, re-read current state and authority. Check for already-completed effects and work by others. Reconcile duplicate signals. Never blindly retry a write whose outcome is unknown. For publication, monitoring or landing follow [pull requests](references/pull-requests.md).

Report the outcome, decisive evidence and gaps. Separate configured, loaded and observed behavior. Distinguish a product failure from an unavailable tool, timeout, cancellation, unsupported environment or inconclusive result. Bind evidence to the tested revision and relevant local changes. Keep credentials, personal identifiers and private data out of artifacts. Inspect visuals yourself. Scan public evidence with `python3 <skill>/scripts/scan-public-safety --paths <directory>`. Fix findings at the source.
