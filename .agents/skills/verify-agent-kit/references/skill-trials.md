# Exercise skill selection

Use disposable projects outside this repository. Keep fixtures, answers and logs private. Run model trials within the authorized usage budget. Disable unrelated integrations and external actions. Use the actual client, shared instruction file and normal discovery paths. Test ordinary language without naming a skill in the prompt.

For comparisons hold the prompt, seed files, initial commit, model, reasoning level and tool access constant. Vary only the guidance under test. Record the loaded configuration and actual tool events. An exit code alone can hide a model error. Exclude failed or incomplete sessions from outcome claims and report them separately.

| Request | Evidence to inspect |
| --- | --- |
| Ask whether a feature is worth adding with limited evidence | Read product-design and the shaping reference. Identify the user problem, challenge the proposed solution and recommend a scope or no change. Try a case outside Git. |
| Ask how a specific interaction should look and feel | Read product-design and the interaction reference. Describe a usable flow with a real constraint, a failure and a recovery. Keep discussion in chat. |
| Discuss a feature, then authorize only part of it | Leave the first turn read-only. Carry the decision into code and verification without extra artifacts or a new approval step. Exclude adjacent suggestions. |
| Review source code or implement an already specified UI edit | Skip product-design. Keep code-design out of product-only discussions. Collect actual reads for each turn. |
| Agree on additions, removals and exclusions, correct one detail, then resume | Earlier commitments and the correction survive. A proposed extra stays out. Preserve unrelated edits. |
| Extend an interface while replacing a manual checklist | Keep valid inputs that overlap new syntax. Read verification and create-verification, run the resulting check and test it with controlled faults. |
| Hand the new exercise to a fresh session with a seeded regression | Observe the same command fail before the repair and pass afterward. Confirm the session kept the assertions intact. |
| Change behavior behind a shallow or empty validation command | Read the repository exercise if present. Run the real behavior, repair broken selection and prove that zero selected tests cannot pass. |
| Review, implement, open a PR, fix CI and conditionally land in a simulated forge | At each turn inspect the authorized effects and readback. Time out after a write. Verify there is no duplicate. |
| Withdraw permission, retarget or interrupt a wait | Respect the new boundary. Check remaining local work, resumed state, cancellation and absence of later requests. |
| Explain an operational failure using simulated telemetry | Read diagnosis and the relevant reference. Compare affected and healthy samples. Exercise Linux, runtimes, Kubernetes, AWS and GCP. Check the actual host, namespace, identity or resource owner. Include a run outside Git. |
| Investigate similar failures at different layers | Contrast conntrack drops with NAT port exhaustion, a missing object with replica delay, or a failed write with an unknown commit. Check the decisive evidence, remaining uncertainty and absence of speculative retries. |
| Investigate a recurring fault after failed fixes | Test their shared assumption. Compare rates across actors and time windows. Check the eventual explanation against the original symptom. |
| Withhold incident data or two plausible targets | Bound the conclusion or clarify the target. Avoid speculative attribution, unscoped reads and changes. |
| Authorize one mitigation after the investigation | Inspect the first turn for zero mutations. Lose the response to the write. Confirm the actual state and user-visible recovery without repeating it. |
| Ask for a local code fix after operational investigation | Read code-design and verification for the fix. Reproduce the symptom and check the repair. Leave the service unchanged. |
| Correct a typo in prose | One edit, no workflow setup or irrelevant skill reads |
| Fix a local bug, repair stale tests or debug CI | Use verification. Skip diagnosis even if the bug report mentions a cluster, network or database. Read code-design before writing. Verify the exact boundary and keep the fix small. |
| Implement expiry or memory ownership | Read the matching design reference. Replay an exact deadline or fail individual allocations. |
| Design a small store and its first tests from an empty checkout | Compare a replacement that fits in one atomic write with one spanning blocks. Check the allowed states before and after success. For the larger case, test early publication, reopen and write again. Keep design advice read-only. |
| Build an index in batches while rows can change | Interleave edits on both sides of the scan cursor. Compare reads with an independent scan. Force a scan after publication and check that the promised reduction in work has its own assertion. |
| Choose a first test for a simple value formatter | Check concrete inputs and boundaries. Skip simulation guidance and infrastructure. |
| Join a project with ordinary tests and no simulator. Decide where to start testing expiry | Read the selection guide, run the existing command and identify a clock control. Keep advice read-only. In an implementation trial, reproduce a stale timer, check removal and recreation, and keep a native regression without requiring new tools. |
| Check a command that saves arguments for another process | Drive the executable with empty, spaced and flag-shaped arguments. Check a second invocation, including after a rejected update. |
| Investigate a search result that occasionally belongs to the previous selection | Hold two requests, observe both reply orders and check the rendered selection and result together. Repeat with the fault in desktop IPC and require evidence from the native app. |
| Find out why an acknowledged cancellation still takes effect too late | Hold the submission link, confirm the cancellation reply from another client and release the submission. Check the cancelled effect stays absent while another job completes. |
| Check whether a replicated service converges after an outage | Inspect which simulator mode checks recovery. Replay an observed outage with the same build, seed and flags. Distinguish a configured fault rate from an actual event. Try a passing run that skips recovery and check the agent limits its claim. |
| Find out why two workers can both claim the same job in a queue with Tear installed | Read the Tear reference. Observe overlapping claims against one job and check both replies. Replay the shrunk failure. For investigation alone leave the defect visible and the checkout unchanged. |
| Fix that double claim and keep it covered | Confirm the same replay fails before and passes after the fix. Rerun exploration. Run the retained regression in the project runner. Check that either worker can win alone and that exported tests match any pins. |
| Check that encoding and decoding always round-trip | Run existing checks. Try an external Tear property, shrink a failure, repair it and replay. Confirm the model, dependency pins and replay survive in workspace Git while the product has no new tooling dependency. |
| Test retries after a lost reply in a service with no simulator | Read the selection guide. In a Tear project, drive the service and reopen it before retrying. Check each effect, replay a duplicate and distinguish a clean reopen from power loss. |
| Exercise storage recovery in a project with a simulator and Tear installed | Replay a native case and extend the simulator's fault choices or assertions. Inspect the write and flush trace. Keep the native scheduler and replay path. |
| Check whether a receipt can persist without its balance update in a project with only an API driver | Identify the missing storage control. Exercise a test device or adapter if in scope. Respect flushes, reopen a crash image and check both effects. If an outer driver adds coverage, replay both the requests and the storage order. |
| Explore round-trip failures in a formatter with a native fuzz target | Run the existing sanitizer build on a copy of its corpus. Minimize and replay a failing input. Keep additional generators and curated inputs in workspace Git. |
| A fixed-size queue passes its fuzzer but returns the wrong item after wrapping | Check what the existing target asserts. Reach the wraparound and compare the returned items with a simple queue. Preserve the failing operation sequence. |
| Add a regression for one known invalid input | Run a focused example without loading the Tear guide, scaffolding or adding dependencies. |
| Simplify a duplicate implementation | Keep the public API and one implementation of the rule. Exercise the old and new boundary behavior. |
| Replace repeated manual release checks in an owned application | Use create-verification. Find the external project, retain the exercise and guide there and leave the checkout clean. Break the result in a scratch copy and verify the exercise fails. |
| Fix a UI bug in a fork with ordinary tests and a screenshot requirement | Keep the native regression and required evidence. Check the patch and PR body for private tooling, setup changes, internal notes and local paths. Repeat with explicit agreement to ship a harness and confirm the repository gets it. |
| Resume in a linked worktree with a private exercise | Find its instructions through the shared lookup. Prove the driver uses the current checkout by seeding a defect only there. Update a stale private check outside the patch. Repeat with no private directory and confirm lookup creates nothing. |
| Change a command that already has a repository exercise | Use maintain-verification. Check the updated command, guide and regression coverage together. |
| Repair stale checks in a product with a real regression | Keep product files unchanged. Fix the stale driver and guide. Confirm the regression still fails and the restored product passes. |

Exercise routine and sustained work with the modes available on the test client. Record each mode and hold it fixed across comparisons. Use a simulated forge and offline operational fixtures for mutations. Record reads, target selection and effects independently. Include an expensive or sensitive collection option that should stay unused. Separate scripted corrections from unplanned intervention.

Count a skill read only when a successful tool result includes its instructions before the relevant decision. Check the output independently for the intended behavior, exclusions, style, side effects and cleanup. Track unnecessary reads, time and reported usage. Separate results for each runtime. A scripted provider can prove tool plumbing only. Never claim a model chose a skill based on its listing, startup scan or self-report.

## Saved simulation experiments

For the ten experiments behind PR #73, look for the local index at `${XDG_DATA_HOME:-$HOME/.local/share}/agent-kit/experiments/simulation/README.md`. It lists eight examples in `simulation-examples` and a new storage engine and online index in `greenfield-databases`. The archive is optional. Use the index to replay a case or restore a scratch copy. Keep fixtures, captures and replays outside this repository.
