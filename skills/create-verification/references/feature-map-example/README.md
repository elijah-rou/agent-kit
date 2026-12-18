# Example feature map for a project board

This fictional example lives in the private project's `AGENTS.md`. Replace the commands and observations with ones proved against the target. Keep a small map inline. Split journeys into linked files only when they need independent instructions.

From the target checkout, locate the private runner and launch the current build.

```sh
project=$(agentic workspace) || exit 1
runner="$project/verification/board-check"
checkout=$(git rev-parse --show-toplevel) || exit 1
"$runner" launch --checkout "$checkout"
```

Use the returned run ID for every subsequent command. Each run owns a private profile, database and port. Doctor checks the build, board title and seed of two open cards. A missing seed fails setup. Capture the observed board and independent API result under the run's private evidence directory.

| Journey | Drive | What must hold |
| --- | --- | --- |
| Complete a card from the board and details view | `"$runner" drive RUN complete` | From a fresh seed for each entry point, move one card to Done. Reload and confirm its identity, one open card and one stored transition. Replaying the action creates no duplicate. |
| Filter by owner | `"$runner" drive RUN filter` | The seed has two owners. Select one by keyboard, check the exact matching card, clear the filter and verify both return. Stored ownership stays unchanged. |

For the completion failure path, interrupt the save. Confirm the board shows the error and returns to two open cards. Exercise retry after restoring connectivity. The persisted transition count should now be one.

Run `"$runner" cleanup RUN` even after failure. Confirm the port, profile and database are gone and the evidence remains. An unavailable external integration gets its own explicit skip. Local board checks must still run.
