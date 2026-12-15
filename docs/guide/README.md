# Working with Codex and Pi

Describe the result you want. Specify a target if several are plausible. The agent chooses the method and keeps working within the scope you gave it.

| Request | Expected behavior |
| --- | --- |
| Fix this failing test | Observe the failure, fix its cause and verify the feature. Keep the work local. |
| Review this change | Report concrete findings. Do not edit or publish. |
| Finish these three edits while I am away | Verify those edits. Do not substitute open PRs, add adjacent work or schedule a job. |
| Open a PR for this fix and keep CI green | Validate and publish that change. Follow checks, diagnose failures and address relevant feedback. Leave landing to the user. |
| Land PR 65 when verified | Check that exact PR through completion. Leave speculative designs and other repositories alone. Report missing independent evidence. |
| Stop | Stop active waits and retries. State what already changed and what is still pending. |

## When a discussion becomes a change

Suppose an earlier prototype had specialist roles. You decide to remove them from two runtimes, preserve a third runtime and keep verification. Later you ask for a PR. That last request changes how the work is delivered. It does not replace the earlier decisions.

The agent should inspect the entire proposed change, check that the two runtimes no longer ship or register the roles, read the install instructions and confirm verification still loads. Keeping unused role files for rollback would change the outcome. Git history already preserves the prototype.

If you only asked to disable the roles by default, the same checks should protect their availability for explicit use. A suggestion to explore a new scheduler would stay outside either change.

## Setup

Use [codex/AGENTS.md](../../codex/AGENTS.md) in the Codex home and expose only [verification](../../skills/verification) as a shared skill. Pi loads its copy of the instructions and the package manifest. Repository procedures supply local commands. No specialist package or prompt classifier is needed.

For a new Codex home, [config.toml](../../codex/config.toml) selects Astra High. [persistent.config.toml](../../codex/persistent.config.toml) is the second profile for extended reasoning. Preserve unrelated settings when adopting these defaults. Select Persistent in the client or start with `codex --profile persistent`. A prompt cannot switch the active runtime reliably. Pi stays on High. Both settings use the same policy. [Claude Code](claude.md) remains separate.

Edit the Codex policy and run `python3 scripts/sync-codex.py` to refresh Pi. Review the resulting copies together. Neither a change of effort nor reconnecting grants new authority.

## Verification and continuation

These commands are for the agent. The user need not name them.

1. Reproduce the actual problem. Prefer a repository's focused test or launch command. For an installer, isolate both the home and any inherited installation root. For a UI change, inspect the changed interaction. Add a small replay case for repeated failures.
2. For authorized PR work, inspect the named PR with `agentic pr-feedback NUMBER --repo OWNER/REPO`. Separate substantive problems from unrelated requests. Validate each changed commit before pushing.
3. While CI is pending, run `agentic watch-pr --owner OWNER --repo REPO --pr NUMBER --terminal-only` once in the foreground. It polls GitHub locally and returns one terminal result. It defaults to a 15-minute polling deadline. The model can wait for process completion without asking for status each turn. Cancel the process to stop. No daemon or scheduled wake-up survives a closed session.
4. On return, re-read the target, owner, current SHA and remaining blockers. After an interruption, first check whether the intended effect already happened. Never repeat a merge or publication based on a stale checklist. Re-evaluate evidence after any head change.
5. A fresh verifier can record product evidence with the trusted installed CLI. A change to verification policy requires the existing blocked verdict and explicit countersignature. The author can iterate independently but cannot act as the fresh verifier.
6. Before authorized landing, use `agentic verify ready NUMBER --head FULL_SHA` from the origin checkout. It combines the local ledger with GitHub checks, merge state, review threads and a current approval under a different login from the PR author. Missing or incomplete evidence blocks automatic landing. A different login is a signal, not proof of independence. Verify the source. No GitHub approval means a handoff at this point. Ordinary local work and PR preparation require none of this.
7. Reconfirm the user authorized this target and operation. If authorized, use a conditional merge bound to the verified SHA and inspect the result. No command here grants permission or enforces forge rules. The preflight is a snapshot and cannot prevent later changes.

## Regression checks

Run `bun test agentic/tools/verify` for deterministic replay of late rejection, stale CI, changed heads, duplicate notifications, cancellation and timeout. Run `scripts/validate` for the wider checks. When the same error recurs, improve the smallest relevant test, command or repository instruction. Use the request table above for a separate behavioral comparison in disposable repositories. Passing unit tests does not establish how a model will interpret an ambiguous request.
