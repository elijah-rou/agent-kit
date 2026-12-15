# agent-kit

Instructions, skills, Pi extensions, and Claude Code mods shared by Pi and Claude Code. Agent configuration
(models, providers, permissions) stays the user's.

| Path | Used by | Contents |
| --- | --- | --- |
| `skills/` | Pi, Claude | Shared skills; licenses for adapted skills sit alongside them |
| `pi/` | Pi | `AGENTS.md`, worktree guidance, extensions and their tests, prompt, theme |
| `claude/` | Claude Code | `CLAUDE.md`, exported skills and adaptations, the trial-tools Mod, status line |
| `agentic/` | You and agents | The `agentic` CLI: `rulesets` (the GitHub backstop) and `upstream-drift` (changes in adapted upstream skills) |

The repository root is a [Pi package](https://www.npmjs.com/package/@earendil-works/pi-coding-agent): Pi loads the
extensions, skills, prompt, and theme from it in place. Claude Code reads linked files.

## Install

The kit runs on Bun. Clone it, run `bun install --frozen-lockfile --production` in the checkout, and put
`agentic/bin/agentic` on `PATH`. An install that schedules T3 automations (`skills/t3-automation`) keeps the
checkout detached at a reviewed commit, never on a branch or in a linked worktree.

An install also needs a timer outside any agent (launchd, systemd, or cron) that runs
`bun <kit>/skills/background-run/scripts/watchdog.ts scan` every 15 minutes, where `<kit>` is the checkout's
absolute path, with the same `HOME` and `XDG_STATE_HOME` the agents see. The timer must find `bun`: a timer's
default `PATH` often lacks it, so give `bun`'s absolute path or set `PATH`. When the agents set
`AGENTIC_WATCHDOG_DIR`, it overrides the registry location, so give the timer the same value. The timer tells
the user when an unattended run stops; without it, `background-run` reports every run as not watched ("never
scanned").

- **Claude Code:** link the files and add the `settings.json` entries listed in
  [claude/README.md](claude/README.md#install).
- **Pi:** add the checkout as a local package (the root's `package.json` lists the extensions, skills, prompts,
  and themes Pi loads), and link `pi/AGENTS.md` and `pi/WORKTREE_STREAMS.md` into Pi's agent directory.

To learn how to prompt an agent that has the kit installed (starting a project, adding a feature, prototyping,
handing work off, and where the agent stops for you), read the [user guide](docs/guide/README.md).

## Agentic stack

The instructions carry a standing default for what agents may do on their own (local work, and `agent/*` branches and pull requests in repositories you own), planning only at one-way doors, and a decide-and-report contract: the agent decides and reports reversible calls, asks you only one-way doors and product or preference calls (with options, a recommendation, and the default it will take), and under a mode you invoke for a run applies the default for a product or preference call and reports it instead of waiting. Merging and landing happen only in the autopilot-stack, ship, and autopilot-full modes your own words invoke per run ("autopilot", "land these", "ship it"; "stack them, I'll land" keeps landing with you; `babysit-and-ship`): a fresh verifier records a verdict per pull request (`agentic verify`, kept in pstack's `orch` ledger), `agentic watch-pr` follows the stack, and the agent merges only after `agentic verify status` passes for the exact head it merges. A pull request that changes the verification policy itself lands only when you approve it in words, which the coordinator records as a `countersigned` verdict. TypeSafe's Jev adds two advisory checks (`agentic jev`). In public repositories, a PR it rates a likely one-way door gets a second review before it lands. Every task prompt in Claude Code and Pi is routed ([ADR 0002](docs/adr/0002-task-routing.md)), and since 2026-10-14 the door, lookup, and loop notes are delivered as advice on trial, never as a block, and measured with `agentic jev route-report`; turns the runtime starts itself, such as task notifications, are recorded but never sent. Each prompt adds one record without its text to `$XDG_STATE_HOME/agentic/task-route/`. A repository that commits `.agents/jev-opt-out` never sends its prompts, and `AGENTIC_ROUTE=off` stops routing for a session. The hooks need a TypeSafe key in `TYPESAFE_API_KEY` or, on macOS, the keychain item `typesafe-jev`; Pi uses the TypeSafe credential in its own registry. Text containing a common credential format is never sent. GitHub rulesets are the hard backstop against deleting or force-pushing the default branch (`agentic rulesets`), and verification skills live in the product repositories. [ADR 0001](docs/adr/0001-agentic-stack.md) records the decision. That includes why the larger local policy gate is parked on the `agent/reference-full-stack` branch.

## Develop

```sh
bun install --frozen-lockfile
scripts/validate   # needs Bun, ripgrep, zsh, and Python
```

It checks for private literals, validates every skill, and runs the agentic tool, Pi extension, and Claude Mod tests
with Bun, the runtime the kit runs on. An install picks up a change once it updates its checkout.

Repository-authored files are MIT licensed. Adapted skills keep their upstream licenses; see
[skills/README.md](skills/README.md).

## Codex

Link `codex/AGENTS.md` and each `codex/agents/*.toml` into the corresponding paths under
`$CODEX_HOME` (default `~/.codex`). Link each directory listed in `claude/skills.txt` by basename
under `~/.agents/skills`. Keep existing user files. Roles inherit the active model. The three
review and exploration roles request a read-only sandbox. Run `python3 scripts/sync-codex.py`
after changing working rules, roles or manual invocation flags. Validation checks the rendered files.
Claude binary mods, status line and transcript readers are runtime-specific.

### Pi role parity

The Pi package declares seven shared roles under `pi.subagents.agents`. Pi keeps its
supervisor-aware `autopilot-owner` and existing specialists. Refresh shared roles with
`python3 scripts/sync-codex.py`. Pi uses its configured child model and each role's
thinking level. Explore and both reviewers only have read, grep, find and ls.
The role-guidance extension adds instructions before a turn and the code-design
reminder after the first successful edit or write in each session.
