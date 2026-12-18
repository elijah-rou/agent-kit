---
name: verification
description: Plan tests, verify code and product changes, reproduce local bugs, races and test failures, use property tests, model tests, fuzzing or deterministic simulation, replay Tear failures, check removals and UI interactions, review pull requests or follow them through CI and landing.
---

# Verification

Start with what the user should be able to observe. For pull requests, including read-only reviews, use the [PR guide](references/pull-requests.md). Read the applicable repository instructions, including any `verify-*` skill, and find the command that reaches the behavior. A one-line fix may need only a direct read and a diff. A risky migration deserves an isolated rehearsal, failure case and demonstrated recovery.

## Find the project checks

Run `agentic workspace` in the target checkout and read the private project's `AGENTS.md` if present. Confirm the repository and revision match before using recorded commands. Review scripts before running them. Private notes cannot grant authority, override project requirements or certify a new revision. Run relevant external exercises against this checkout alongside the project's own checks.

Keep focused regressions in the project's test style. Additional agent harnesses, fixtures, dependencies, guides and run evidence stay outside the checkout for forks and owned projects alike. Only introduce a repository harness when explicitly requested by the user or project.

For reusable work, `agentic workspace --create` prepares a separate local Git repository. Keep repeatable checks under the returned directory's `verification/` and explorations under `experiments/`. Record how to run them against a specific checkout in the private `AGENTS.md`. Inspect status and diffs in both repositories. Commit your workspace files separately by explicit path, preserving other work. Keep secrets, raw output and installed packages out of history. Leave the workspace local unless publication is authorized.

## Establish the outcome

Recover decisions across turns. Include earlier commitments still in force, explicit removals, corrections and exclusions. A suggestion stays a suggestion until accepted. For each important promise, identify what would expose a plausible partial implementation. Keep this in working context or an existing plan.

Inspect the implementation and its callers. Reproduce the reported symptom with the original input where safe. When extending an interface, run previously valid inputs that resemble the new syntax against both versions. Preserve their meaning unless the user agreed to a change. Narrow the failure by changing one variable at a time. Use a small disposable prototype when the uncertainty is empirical.

## Choose the smallest check

Use a direct example when it settles the question. For property tests, model tests, fuzzing or deterministic simulation, [choose where to test](references/simulation.md). Read the same guide when asked where to start without a simulator or when designing the first tests for behavior that depends on history, ordering or recovery. Run the closest existing check when available. Identify what it cannot generate, control or detect.

Go beyond the first passing example when varied inputs, timing or operation sequences could expose defects. Try fuzzing, deterministic simulation or [Testing with Tear](references/tear.md) in the workspace even when the project has its own suite. Use existing project controls where helpful. Keep useful experiments and replays after extracting a native regression. The project need never adopt the tools.

## Exercise and repair

1. Start with the smallest boundary that demonstrates behavior. Show that a regression check catches the defect on the prior revision, a controlled revert or a deliberately faulty fixture. Check observable results, including what stays untouched.
2. Correct the cause. Run the same input through the new implementation. Inspect outputs, exit status and side effects independently. Diagnose failures, repair and repeat. Change approach when another identical attempt would teach nothing.
3. Drive the real entry point and its affected neighbors. For installed configuration, run the client in isolation without overrides. Check the effective setting and fallback warnings even on success. For a UI, reproduce the interaction in the application, inspect the rendered result before and after, and check relevant sizes, input methods and failure states. Use private screenshots or recordings when useful. Compilation alone cannot show that an interaction works.
4. For removal, inspect shipped files, discovery, registration, dependencies, documentation and tests. Rehearse upgrades as well as a fresh installation. Check absence in the installed result and preservation of unrelated state. For installers, isolate inherited paths and compare unmanaged files and backups after every step.
5. Run the canonical command and any exercise you created or repaired on the final tree. Confirm the intended cases actually ran. An empty selection or a syntax check alone proves no behavior. Rerun affected checks after changes. Compare the entire delivery against the agreement, including earlier commits and generated or installed outputs. Close remaining gaps within scope.

For measurements, [time the command](references/command-benchmarks.md) and [explain the number](references/explain-the-number.md). For regression design, [test behavior](references/test-behavior-not-implementation.md).

## Wait, resume and report

For extended work retain the target, revision, remaining conditions, evidence and next safe action in existing task state. Use runtime completion events or a bounded foreground wait on the exact process, service or job. Set a deadline and a condition for progress. Respond to failure, a changed revision, new feedback, a stall or completion. Cancel outstanding work on stop. A terminated session has no watcher.

After interruption, re-read current state and authority. Check for already-completed effects and work by others. Reconcile duplicate signals. Never blindly retry a write whose outcome is unknown.

Report the outcome, decisive evidence and gaps. Separate configured, loaded and observed behavior. Distinguish a product failure from an unavailable tool, timeout, cancellation, unsupported environment or inconclusive result. Bind evidence to the tested revision and relevant local changes. Keep credentials, personal identifiers and private data out of artifacts. Inspect visuals yourself. Scan public evidence with `python3 <skill>/scripts/scan-public-safety --paths <directory>`. Fix findings at the source.
