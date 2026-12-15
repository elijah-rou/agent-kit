# agent-kit

Instructions, skills, Pi extensions, and Claude Code mods for Codex, Pi and Claude Code. Agent configuration
(models, providers, permissions) stays the user's.

| Path | Used by | Contents |
| --- | --- | --- |
| `skills/` | Pi, Claude | Shared skills; licenses for adapted skills sit alongside them |
| `pi/` | Pi | `AGENTS.md`, worktree guidance, extensions and their tests, prompt, theme |
| `claude/` | Claude Code | `CLAUDE.md`, exported skills and adaptations, the trial-tools Mod, status line |
| `agentic/` | You and agents | The `agentic` CLI: `rulesets` (the GitHub backstop) and `upstream-drift` (changes in adapted upstream skills) |

The repository root is a [Pi package](https://www.npmjs.com/package/@earendil-works/pi-coding-agent): Pi loads the
selected extensions, verification skill and theme from it in place. Claude Code reads linked files.

## Install

The kit runs on Bun. Clone it, run `bun install --frozen-lockfile --production` in the checkout, and put
`agentic/bin/agentic` on `PATH`. An install that schedules T3 automations (`skills/t3-automation`) keeps the
checkout detached at a reviewed commit, never on a branch or in a linked worktree.

Legacy unattended background runs need a timer outside any agent (launchd, systemd, or cron) that runs
`bun <kit>/skills/background-run/scripts/watchdog.ts scan` every 15 minutes, where `<kit>` is the checkout's
absolute path, with the same `HOME` and `XDG_STATE_HOME` the agents see. The timer must find `bun`: a timer's
default `PATH` often lacks it, so give `bun`'s absolute path or set `PATH`. When the agents set
`AGENTIC_WATCHDOG_DIR`, it overrides the registry location, so give the timer the same value. The timer tells
the user when an unattended run stops; without it, `background-run` reports every run as not watched ("never
scanned").

- **Claude Code:** link the files and add the `settings.json` entries listed in
  [claude/README.md](claude/README.md#install).
- **Pi:** add the checkout as a local package (the root's `package.json` lists the extensions, skills
  and themes Pi loads), and link `pi/AGENTS.md` into Pi's agent directory.

- **Codex:** use `codex/AGENTS.md` and expose `skills/verification`.

## Agentic stack

Codex and Pi infer the workflow from the requested outcome. Work stays local by default.
Explicitly authorized PR work uses `agentic watch-pr` for monitoring and
`agentic verify status` for the exact revision alongside independent review and CI.
The [legacy guide](docs/guide/README.md) describes Claude's separate workflow.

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

## Codex and Pi simplified profile

Edit codex/AGENTS.md and run python3 scripts/sync-codex.py to refresh Pi.
Only verification is shared by default. Repository procedures remain local.
The existing specialist definitions, workflow prompts and routing extensions
are retained as inactive references for these runtimes. Claude retains its own profile.
