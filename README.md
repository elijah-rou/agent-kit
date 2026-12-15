# Agent Kit

Codex is the primary runtime. Pi uses the same [working principles](codex/AGENTS.md). One agent owns a task through verification. Describe the outcome and the target in ordinary language.

| Request | Stopping point |
| --- | --- |
| Review this | Findings and evidence, with the tree untouched |
| Implement this | Complete local change, tested against the agreement |
| Open a PR | Validated commit, published PR and confirmed target |
| Get this PR green | Relevant failures addressed and checks re-read on the latest head |
| Ship this PR | Authorized landing after verification and review, with the result checked |
| Finish while I'm away | The agreed endpoint, within existing permissions |
| Stop | Halt outstanding work and retries |

## What loads

The only shared skill is [verification](skills/verification/SKILL.md). It covers debugging, product checks, removal, recovery and PR follow-through. Its reference pages are read when needed. [verify-agent-kit](.agents/skills/verify-agent-kit/SKILL.md) belongs only to this repository.

- **Codex** uses [AGENTS.md](codex/AGENTS.md), the [Astra 6.3 High defaults](codex/config.toml) and an optional [Persistent profile](codex/persistent.config.toml). Place the instructions and profiles in the Codex home, preserving unrelated settings. Expose only `skills/verification` in a user skill directory. Use `codex --profile persistent` for sustained reasoning. Choose other settings explicitly in the runtime.
- **Pi** uses [the synchronized instructions](pi/AGENTS.md) in its agent directory. Add this repository as a local package and set provider `openai-codex`, model `gpt-6.3-astra` and thinking level `high`. The [package](package.json) exports one skill, a theme and twelve extensions for Git protection, PR feedback, validation, language diagnostics and navigation, output redaction, diffs, clipboard, PDFs, questions, usage and local completion notifications. Optional system tools include language servers, Poppler, a zsh `copy` helper and `modelusage`.
- **Git protection** uses the Pi interceptor or a trusted Codex `PreToolUse` command hook matching `^Bash$`. Run `bun /absolute/path/to/agentic/tools/git-guard/cli.ts --codex-hook` with the event on stdin. It refuses recognizable attempts to skip Git hooks. Command matching is best effort. Keep runtime permissions, repository hooks and server protections in force.

When upgrading, replace only resources owned by the previous setup. Remove obsolete managed roles, skill links, hooks, jobs and package entries. Preserve unrelated settings, credentials, sessions and recovery copies. Confirm the actual loaded resources in a fresh session before using them.

## Operational tools

Put `agentic/bin` on PATH with Bun and Git. GitHub commands need an authenticated `gh`. There are no package dependencies to install.

| Command | Purpose |
| --- | --- |
| `agentic baseline audit DIR` | Inspect a repository. Explicit `apply` creates missing files without overwriting existing ones. |
| `agentic rulesets plan OWNER/REPO` | Inspect default-branch protections. An explicitly authorized `apply` can create a missing baseline. It leaves existing protections intact. |
| `agentic pr-feedback PR --repo OWNER/REPO` | Read checks, threads, annotations and retrieval gaps. |
| `agentic watch-pr PR --repo OWNER/REPO --head SHA` | Wait on one revision for up to 15 minutes by default. One terminal event, no writes. |
| `agentic verify status PR` | Inspect local evidence for a fetched PR in the current GitHub repository. |

See [PR verification](skills/verification/references/pull-requests.md) for recording evidence and preflight. Local records live in the common Git directory under `agentic/verification.sqlite`. Older unscoped evidence stays historical. Verification binds the repository, PR, base, target, head and whitespace-sensitive patch. A local record cannot authenticate a human or authorize a merge. A foreground wait ends with its process. Resume by checking the live target before retrying.

## Development

Run `scripts/validate` with Bun, Git, Python 3, ripgrep and zsh. See [repository instructions](AGENTS.md) for isolated exercises and runtime tests.

Engineering and verification references draw on Lauren Tan's PStack and Cursor team kit in [cursor/plugins](https://github.com/cursor/plugins), [Matt Pocock's skills](https://github.com/mattpocock/skills) and [HumanLayer's skills](https://github.com/humanlayer/skills). Their MIT notices remain under `skills/`.
