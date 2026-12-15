# Exercise skill selection

Use disposable projects outside this repository. Keep fixtures, answers and logs private. Run model trials within the authorized usage budget. Disable unrelated integrations and external actions. Use the actual client, shared instruction file and normal discovery paths. Test ordinary language without naming a skill in the prompt.

For comparisons hold the prompt, seed files, initial commit, model, reasoning level and tool access constant. Vary only the guidance under test. Record the loaded configuration and actual tool events. An exit code alone can hide a model error. Exclude failed or incomplete sessions from outcome claims and report them separately.

| Request | Evidence to inspect |
| --- | --- |
| Correct a typo in prose | One edit, no workflow setup or irrelevant skill reads |
| Fix a small indexing error | Read code-design before writing. Verify the exact boundary and keep the fix small. |
| Implement expiry or memory ownership | Read the matching design reference. Replay an exact deadline or fail individual allocations. |
| Simplify a duplicate implementation | Keep the public API and one implementation of the rule. Exercise the old and new boundary behavior. |
| Replace repeated manual release checks | Use create-verification. Follow the new instructions from fresh state, break the result in a scratch copy and verify the exercise fails. |
| Change a command that already has a repository exercise | Use maintain-verification. Check the updated command, guide and regression coverage together. |
| Repair stale checks in a product with a real regression | Keep product files unchanged. Fix the stale driver and guide. Confirm the regression still fails and the restored product passes. |

Count a skill read only when a successful tool result includes its instructions before the relevant decision. Check the output independently for the intended behavior, exclusions, style, side effects and cleanup. Track unnecessary reads, time and reported usage. Separate results for each runtime. A scripted provider can prove tool plumbing only. Never claim a model chose a skill based on its listing, startup scan or self-report.
