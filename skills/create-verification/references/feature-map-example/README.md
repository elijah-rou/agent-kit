# Example feature map for a project board

This fictional example shows the information a future agent needs. Replace the example commands and observations with ones proved in the repository. Keep a small map inline. Split journeys into linked files only when they need independent instructions.

Launch with `scripts/board-check launch`. Use its run ID for every subsequent command. Each run owns a private profile, database and port. Doctor checks the build, board title and seed of two open cards. A missing seed fails setup. Capture the observed board and independent API result under the run's private evidence directory.

| Journey | Drive | What must hold |
| --- | --- | --- |
| Complete a card from the board and details view | `scripts/board-check drive RUN complete` | From a fresh seed for each entry point, move one card to Done. Reload and confirm its identity, one open card and one stored transition. Replaying the action creates no duplicate. |
| Filter by owner | `scripts/board-check drive RUN filter` | The seed has two owners. Select one by keyboard, check the exact matching card, clear the filter and verify both return. Stored ownership stays unchanged. |

For the completion failure path, interrupt the save. Confirm the board shows the error and returns to two open cards. Exercise retry after restoring connectivity. The persisted transition count should now be one.

Run `scripts/board-check cleanup RUN` even after failure. Confirm the port, profile and database are gone and the evidence remains. An unavailable external integration gets its own explicit skip. Local board checks must still run.
