---
name: create-verification
description: Build and prove a reusable product harness for new apps, recurring manual release checks or missing end-to-end coverage. Skip ordinary unit tests, one-off checks and updates to existing exercises.
---

# Create a verification exercise

Start with the smallest runnable check a fresh session can repeat. Inspect existing tests, CI, scripts and repository instructions. Run `agentic workspace` from the checkout and read the private project's `AGENTS.md` if present. Reuse what works. When an existing exercise has fallen behind, use maintain-verification.

## Discover the real path

Identify who uses the feature, its entry points and the observable result. Find the actual build, startup, test and teardown commands, versions, inputs, fixtures, state locations and failure modes. Trace them to source and run them. Decide which result a stub or broken implementation could fake.

Read the relevant recipe before choosing a harness.

- [Commands, terminals and installers](references/cli-tui.md)
- [Web, desktop and editor interfaces](references/web.md)
- [Libraries, services, storage and concurrency](references/systems.md), including property tests, model tests, fuzzing and deterministic simulation
- [Games and real-time simulation](references/games.md)

## Leave a working exercise

Use the project's existing targets for normal regressions. For a new agent exercise, run `agentic workspace --create` in the checkout. Put the runner and fixtures under `verification/` in the returned directory. Keep exploratory models, fuzzers and simulators under `experiments/`. Record the proven command, prerequisites and expected results in its project-level `AGENTS.md`. Preserve existing notes. Commit the reusable files and dependency pins to the private workspace's own Git history. This applies equally to owned projects and forks.

Pass the current checkout or build explicitly. Keep mutable state separate per run. If private storage is unavailable, exercise a disposable copy outside the checkout and report what could not be retained. Never add a pointer or ignore rule to the target as a workaround. Only install a new harness in the repository when the user or project explicitly requests that deliverable. Follow its conventions and keep product code untouched for verification-only work.

- Launch in disposable, isolated state. Seed the data the exercise requires. Check the actual revision, toolchain, instance ownership and meaningful readiness before driving it. Bound waits and report the cause of failure.
- Drive the public entry point with representative valid and invalid inputs. Assert both the user-visible result and an independent side effect such as persisted data. Prove expected failures happen for the right reason.
- Give the next agent one noninteractive entry point. A larger harness can expose launch, doctor, focused drives, filtered tests, repeat, all and cleanup as needed. For multiple paths, map each journey to prerequisites, commands, expected effects and hazards. See the [worked example](references/feature-map-example/README.md).
- Identify passed, failed and unavailable cases. A missing seed or empty test selection is a broken check. Name genuinely external prerequisites for a skip. Never count skipped coverage as verified.
- Clean up only resources this run owns, including on failure. Keep needed evidence private, separate from disposable state and safe to retain.

## Prove the exercise

Follow the written steps in a fresh environment. Confirm the intended tests actually ran. Make a controlled fault in a scratch copy, observe the expected failure and restore the good version. Run again to detect state leakage. Check that evidence survived, no resources leaked and unrelated state stayed intact after both outcomes. Inspect the full target diff and untracked files for private additions. Document commands actually exercised and any missing proof. Changes to verification policy need independent review under the applicable repository rules.
