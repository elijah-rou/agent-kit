# Working on Agent Kit

Treat instructions as executable behavior. Keep this repository standalone. Describe the contract for Codex, Pi and OpenCode here. Keep machine-specific installation, credentials, paths and personal identifiers outside the tree. Never edit an active runtime checkout.

- Edit `instructions/AGENTS.md`. All three client paths must remain relative symlinks to this file. Keep repository instructions separate.
- Keep the [six shared skills](README.md#what-loads) available through ordinary requests. Put specialized details in short linked references. Keep operational knowledge about this repository in [verify-agent-kit](.agents/skills/verify-agent-kit/SKILL.md).
- Use precise names and executable checks. Avoid explanatory code comments. Update the guide, tests and real entry points together. Check removal from disk and runtime discovery.
- Use a separate `agent/<topic>` worktree. Compare the whole change against its base, including dependencies and removed behavior. Use an imperative commit subject. Include the tested revision, results, tradeoffs and rollback in the PR.

## Validation

Run `scripts/validate` on the exact commit. It checks staged and unstaged whitespace, the index and working tree for private data, the skill and client resource contracts, and all test suites. To exercise installed Pi, set `PI_SKILLS_TEST_RUNTIME_PATH` to its `dist/core/skills.js` and `PI_BASH_OPERATIONS_TEST_RUNTIME_PATH` to its `dist/index.js`. Report any skipped coverage. A full detached verification needs both runtime paths.

Run the trusted base's repository verification against a clean detached head. Inspect changed instructions against the requested outcomes and distinguish loading from observed behavior. Exercise [skill selection](.agents/skills/verify-agent-kit/references/skill-trials.md) when changing instructions or skill discovery. Before pushing, scan commit metadata with `python3 skills/verification/scripts/scan-public-safety --commits origin/main..HEAD --known origin/main`.

## Review

Check for dependencies on consumers, inconsistent instructions, stale documentation, exposed identifiers, missing proof and changes to verification policy. Review gate and hook changes independently, including the Pi and OpenCode adapters. Verification policy changes require explicit user countersignature on the exact patch before landing. See [the landing procedure](skills/verification/references/pull-requests.md).
