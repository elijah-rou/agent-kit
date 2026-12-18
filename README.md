# Agent Kit

Codex, Pi and OpenCode share the same [working principles](instructions/AGENTS.md) through relative symlinks. One agent owns the requested outcome. Describe the outcome and the target in ordinary language.

| Request | Stopping point |
| --- | --- |
| Review this | Findings and evidence, with the tree untouched |
| Should we add this feature? | A recommendation grounded in the user problem, including what to leave out |
| How should this interaction work? | A concrete walkthrough of what a user sees and does, including recovery where it matters |
| Why is the service slow? | Evidence for the cause or the narrowest known failure, what remains uncertain and the next step. No changes implied. |
| Implement this | Complete local change, tested against the agreement |
| Open a PR | Validated commit, published PR and confirmed target |
| Get this PR green | Relevant failures addressed and checks re-read on the latest head |
| Ship this PR | Authorized landing after verification and review, with the result checked |
| Finish while I'm away | The agreed endpoint, within existing permissions |
| Stop | Halt outstanding work and retries |

## What loads

The clients choose from six shared skills based on the task. You can ask for the outcome directly. Only the relevant technical references need to be opened.

| Skill | When it helps |
| --- | --- |
| [product-design](skills/product-design/SKILL.md) | Deciding whether to build something, shaping the smallest useful change or working out how an interaction should look and feel. Discussion alone creates no files or review steps. |
| [code-design](skills/code-design/SKILL.md) | Designing software, writing or restructuring code and reviewing implementations. Covers invariants, direct control flow, data layout, deterministic execution, ownership and simplification. |
| [diagnosis](skills/diagnosis/SKILL.md) | Investigating a live fault or past incident across Linux and bare metal, containers, Kubernetes, AWS and GCP, networks, S3-compatible storage and databases. Works without a repository. |
| [verification](skills/verification/SKILL.md) | Choosing a test strategy, reproducing a local defect, checking code and product behavior, testing removal, recovering from interruption or following a PR through review. |
| [create-verification](skills/create-verification/SKILL.md) | Creating a repeatable exercise outside the checkout by default when existing checks cannot cover an important path. |
| [maintain-verification](skills/maintain-verification/SKILL.md) | Keeping project and private exercises current where they live, and distinguishing stale tests from a product defect. |

For example, adding a command to an existing CLI should update the affected exercise. A spelling fix needs only a direct check. A missing skill directory alone never requires adding a harness. [verify-agent-kit](.agents/skills/verify-agent-kit/SKILL.md) belongs only to this repository.

“How should we [design](skills/code-design/SKILL.md#read-the-applicable-reference-before-designing-the-change) and [test](skills/verification/SKILL.md#choose-the-smallest-check) our first storage engine?” Check whether both values in an update fit in one atomic write. Work out which versions a caller can read if power fails just before or after success. Reopen the store and write again.

“This service has no simulator. [Where should we start?](skills/verification/SKILL.md#choose-the-smallest-check)” Pick one guarantee and run the nearest existing test. A controllable clock may be enough to check an expiry. [Tear](https://github.com/anomalyco/tear) can explore histories such as replacing, removing and recreating an entry. Keep a small regression in the project's runner when it reproduces the failure. For deeper control, such as ordering disk writes across a crash, use or extend the system's own simulator. Tear stays optional.

Choose the provider, model and reasoning settings in each client or workstation. Agent Kit ships no model profiles. For another compatible client, point its instructions at [the shared file](instructions/AGENTS.md) and register the six directories in the [skill list](package.json) under `pi.skills`. Keep each directory intact so the linked references resolve. Client-specific extensions and hooks require their own adapters.

- **Codex** uses [AGENTS.md](codex/AGENTS.md) in the Codex home. Link each shared skill under `~/.agents/skills/` by its directory name. Keep user-owned entries intact.
- **Pi** uses [the shared instructions](pi/AGENTS.md) in its agent directory. Add this repository as a local package. The [package](package.json) exports the same shared skills, a theme and twelve extensions for Git protection, PR feedback, validation, language diagnostics and navigation, output redaction, diffs, clipboard, PDFs, questions, usage and local completion notifications. Optional system tools include language servers, Poppler, a zsh `copy` helper and `modelusage`.
- **OpenCode** uses [the same instructions](opencode/AGENTS.md) and [shared skill links](https://opencode.ai/docs/skills/) as Codex. Link the instructions into the OpenCode config directory and preserve any personal instructions or [model settings](https://opencode.ai/docs/models/). Authenticate with the provider directly. Link [the guard](opencode/git-guard.ts) into the `plugins/` directory of an OpenCode 2 installation with [server plugin support](https://opencode.ai/docs/build/plugins/server). Keep the source checkout intact for relative imports.
- **Git protection** uses the OpenCode permission hook, Pi interceptor or a trusted Codex `PreToolUse` command hook matching `^Bash$`. Run `bun /absolute/path/to/agentic/tools/git-guard/cli.ts --codex-hook` with the event on stdin. It refuses recognizable attempts to skip Git hooks. Command matching is best effort. Keep runtime permissions, repository hooks and server protections in force.

When upgrading, replace only resources owned by the previous setup. Remove obsolete managed roles, skill links, hooks, jobs and package entries. Preserve unrelated settings, credentials, sessions and recovery copies. Confirm the actual loaded resources in a fresh session before using them.

## Private project workspace

Agent Kit keeps project knowledge and additional verification tools outside the target checkout, including for repositories you own. From any directory in a checkout, `agentic workspace` prints the absolute project path without creating it. The shared instructions tell agents to read that directory's `AGENTS.md` when present. Discovery requires no file in the target or client support for instructions above the Git root.

Use `agentic workspace --create` when there is something to save. For a GitHub project the path is `~/Projects/agent-workspace/projects/github.com/owner/repo`. A configured `upstream` takes precedence over `origin`. Standard GitHub SSH and HTTPS URLs share one location. Other network URLs use a hash of the URL. Local repositories use a hash of the common Git directory so linked worktrees share notes. Check the selected path after changing remotes. No contents are loaded or executed by the command.

The workspace has its own local Git history across projects. On first use, `--create` initializes Git at `~/Projects/agent-workspace` and supplies a missing `.gitignore`. It never stages, commits or configures a remote. The root must be private to your account and separate from product checkouts. Linked destinations and nested project repositories are refused. If lookup fails, use private temporary storage outside the project.

Keep instructions and observations in the private project's `AGENTS.md`, repeatable checks in `verification/` and exploratory work in `experiments/`. Install tools such as Tear there. Pass the target checkout explicitly and isolate mutable state per run. Commit the drivers, fixtures, manifests, lockfiles, curated corpora and replay instructions in the workspace. Review both diffs separately. Keep raw output under `evidence/` and exclude secrets, caches and installed packages from history. An experiment can keep finding new failures after a native regression ships.

For example, a keyboard fix can ship with a regression in the existing suite and a screenshot requested by the project. Run an extra simulated client from the workspace and summarize the relevant result in the PR. Maintain existing project checks in place. Add a new verification system to the product only when the user or project explicitly requests it.

## Operational tools

Put `agentic/bin` on PATH with Bun and Git. GitHub commands need an authenticated `gh`. There are no package dependencies to install.

| Command | Purpose |
| --- | --- |
| `agentic workspace [--create]` | Locate private project context. Use `--create` to prepare the workspace repository and project directory. |
| `agentic baseline audit DIR` | Inspect a repository. Explicit `apply` refuses linked destination directories and preserves existing project instructions, including Pi fallbacks. |
| `agentic rulesets plan OWNER/REPO` | Inspect default-branch protections. An explicitly authorized `apply` can create a missing baseline. It leaves existing protections intact. |
| `agentic pr-feedback PR --repo OWNER/REPO` | Read checks, threads, annotations and retrieval gaps. |
| `agentic watch-pr PR --repo OWNER/REPO --head SHA --base BRANCH` | Wait on one revision and target for up to 15 minutes by default. One terminal event, no writes. |
| `agentic verify status PR` | Inspect local evidence for a fetched PR. Stale evidence shows its head and which revision fields changed. |

See [PR verification](skills/verification/references/pull-requests.md) for recording evidence and preflight. Local records live in the common Git directory under `agentic/verification.sqlite`. Verification binds the repository, PR, base, target, head and a fingerprint of every changed path, mode and object ID. Earlier patch IDs need fresh evidence. A local record cannot authenticate a human or authorize a merge. A foreground wait ends with its process. Resume by checking the live target before retrying.

## Development

Run `scripts/validate` with Bun, Git, Python 3, ripgrep and zsh. See [repository instructions](AGENTS.md) for isolated exercises and runtime tests.

Engineering and verification references draw on Lauren Tan's PStack and Cursor team kit in [cursor/plugins](https://github.com/cursor/plugins), [Matt Pocock's skills](https://github.com/mattpocock/skills) and [HumanLayer's skills](https://github.com/humanlayer/skills). Their MIT notices remain under `skills/`.
