# Reproducible repository checks

Keep product knowledge in the repository. Document the canonical validation command, focused commands, prerequisites, known hazards and a short exercise using the real entry point. Add a small repository verification skill only when the exercise benefits from one. Link the command from local instructions. Keep exact commands beside the behavior they cover and update them with interface changes.

- For a CLI, run it as a user would with real arguments and stdin. Capture exit code, stdout, stderr and the independent read of any changed file or external state. Exercise invalid input and interruption.
- For an installer, create disposable home, state, cache, tools and destination roots. Clear inherited overrides. Check canonical paths, symlink targets, existing Git metadata and backups. Seed an unmanaged file and an earlier managed version. Exercise fresh setup, repeated setup, migration, uninstall and restore. Compare sentinels after every step.
- For an interactive service, allocate a private profile, fixture data and a free port. Wait for a meaningful readiness response with a deadline. Exercise the actual client journey, including keyboard and failure recovery where relevant. Refresh or reopen to confirm persistence. Inspect adjacent views and the rendered result.
- For a worker, replay startup, timeout, duplicate delivery, cancellation, interruption and restart. Assert downstream effects and prove late results cannot restore invalid evidence.

Record the tested revision, fixture, command, observation and gaps outside the checkout when evidence needs to survive cleanup. Stop only processes started for the exercise. Release ports, temporary credentials, stores and worktrees even on failure. Check that unrelated resources remain intact.

If a failure recurs, isolate the missing feedback. Fix a product defect in the product, an unreliable check in its fixture, and a surprising local convention in local instructions. Use a concrete example when it changes behavior. Remove stale guidance. Avoid a recurring report or a new general rule for one incident.
