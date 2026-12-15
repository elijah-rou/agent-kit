---
name: verification
description: Verify a behavior change, bug fix, integration or pull request. Reproduce the symptom, exercise the affected surface, iterate on failures and check the integrated result.
---

# Verification

Choose evidence for the claim, not a fixed ceremony. Global and repository instructions own authorization and completion policy; this skill explains how to exercise the affected boundary.

## Check the agreement

For work shaped by several turns, recover the requested outcome from the conversation before editing. Use the latest decision on each point, retaining earlier requirements that still apply. A recommendation, research finding or implementation preference does not become a requirement by appearing in a summary. Resolve routine details yourself. Surface a material departure before relying on it.

Translate each commitment into something observable, including what must disappear and what must keep working. Keep these checks in the existing plan or working context. No separate document, mode or approval round is needed.

Before publishing or claiming completion, inspect what the recipient will actually receive. For a PR, compare the complete branch against its target base, including earlier commits, shipped files, discovery paths and installation instructions. For each commitment, identify evidence that would distinguish success from a plausible partial implementation. Fix discrepancies and rerun affected checks. Report any remaining gap or untested assumption alongside the result.

For example, disabling a retired extension can satisfy “do not load it.” For “remove it from the product,” also inspect the distributed files, registration code and upgrade instructions. Check that unrelated integrations still work.

## Select the boundary

Identify the intended outcome, changed workspace, affected runtime surfaces, risks, and required repository checks. Use the strongest necessary practical boundary:

1. parse, lint, type, policy, or artifact checks;
2. focused behavior or defect reproduction;
3. controlled materialization and integration;
4. runtime user or service journey;
5. bounded performance, concurrency, fuzz, or flake sampling;
6. authorized read-only installed or production observation.

A parser cannot prove a setting is consumed. A stubbed integration can prove control flow but not external service compatibility or real latency. State those distinctions rather than inflating the claim. Avoid unrelated suites and repeat checks only after relevant changes, failures, or material evidence gaps, or when the repository requires them.

Use the repository’s verification procedure for runtime journeys. Follow the affected feature map, launch and diagnostic commands. If coverage is missing, drive the closest real journey with the available tools and report the gap. Keep a short reproducer when useful. Never count an inconclusive result or a different surface as a pass.

## Iterate on evidence

Run the cheapest check that would catch the fault. For a new test of a critical invariant, demonstrate failure against the previous implementation or a controlled fault in a disposable fixture. Save the minimal replay command. For timing bugs, control event order and test stale results, cancellation and duplicate delivery.

Fix the cause, rerun the failing case and check the integrated result. If two attempts based on the same assumption fail, change the hypothesis or instrument the missing boundary. Stop a loop that cannot produce new evidence. For a UI defect, inspect the affected interaction before and after, including relevant sibling surfaces and fallbacks. Keep recordings private and use synthetic data when possible.

## Establish the problem before the fix

Define expected behavior and inventory existing coverage before production edits. For defects, reuse the smallest reproducer or add one durable case, observe RED, implement the causal fix, then observe GREEN. If no check or journey reproduces the symptom, continue diagnosis or report the gap without speculative production changes.

For other code behavior changes, add problem-first coverage only for uncovered behavior and invariants. Adequately covered refactors add no tests. Mechanical preference/config edits need a parse or actual consumer check, not a manufactured failing snapshot. Behavioral and security-sensitive configuration changes use the same evidence standards as code.

For new or changed deterministic input contracts, retain only relevant distinguishable rows: accepted values, limits, one step outside, absent input, explicit `undefined`, `null`, non-finite and fractional values, wrong primitive types, and the transition from valid to invalid data. Each retained row needs executable evidence, which may already exist. Do not change expectations solely to agree with an implementation.

A reproducible command or runtime journey can substitute for a conventional test. Implementation-first work is a regression check, not TDD. Performance and reliability claims need a baseline and the same journey afterward.

When you write, change, or keep a test, read `references/test-behavior-not-implementation.md` first. A test that pins required phrases in instruction or skill files is a deliberate contract test, not a restated prompt string. Before you trust, report, or act on a number you measured (a speedup, latency, throughput, or eval result), read `references/explain-the-number.md`. To time a whole command (a CLI, script, build, or test suite), read `references/command-benchmarks.md`.

## Validate before every push

Every repository has one local validate entry point, and CI runs the same command: the one the repository names, often `scripts/validate`. It is the repository's definition of "the checks pass", so run it rather than assembling its parts yourself.

- Commit first, then run validate on the committed head with a clean worktree, so the result describes a commit rather than uncommitted edits. Note its short SHA (`git rev-parse --short HEAD`) and the outcome.
- Push only a head that validate passed on this host. On a failure, fix it and run validate again. A missing tool is a failure too, not a pass: install it where your authority allows, or do not push and report the head blocked with the missing tool. Only a part of validate that targets another platform (a container or OS the host is not) may be left to CI; name that part in the verification notes.
- Where the repository provides a container mode of validate for another platform its CI covers, run that too when the change could behave differently there (paths, shells, filesystems, native code).
- In the pull request's verification notes, name the command, its outcome, and the short SHA it ran on, and update them for each new head you push.
- Diagnose failed CI using the failing step and logs. Retry a plausible transient failure once. Recheck the current head after every change and limit feedback fixes to the agreed scope.
- If there is no validate entry point, run applicable CI checks and state what remains uncovered.

## Follow a PR through the requested endpoint

Use this procedure when the active instructions require `agentic verify ready`. No user command is needed. Identify the repository, exact PR and requested endpoint from the conversation. Preparing a change ends locally. Opening a PR ends with its verified URL unless monitoring or landing is part of the request.

- For authorized monitoring, use `agentic pr-feedback NUMBER --repo OWNER/REPO`. Reproduce actionable feedback before editing. Preserve scope. After two focused re-reviews, report unresolved findings rather than starting a fresh broad review.
- When CI is pending, run one foreground `agentic watch-pr --owner OWNER --repo REPO --pr NUMBER --terminal-only`. Wait on process completion. Its default deadline is 15 minutes. On timeout check progress before extending. Stop cancels the wait. No separate scheduler is required.
- After a signal or interruption, re-read the PR, owner, branch and full head. Check whether the effect already occurred before retrying. A watcher exit alone establishes no readiness. Invalidate affected evidence after changes.
- For authorized landing only, use the trusted installed CLI outside the proposed change. Run `agentic verify ready NUMBER --head FULL_SHA` from the matching origin checkout. It checks the local ledger, CI, GitHub approval on that revision, unresolved threads and merge state. Check reviewer independence yourself. A different login alone cannot establish it. Never supply your own approval or bypass missing evidence.
- Confirm authority and use a merge conditional on the verified SHA. Inspect the resulting state. Never retry a denied action by another route.

## Keep evidence free of identifiers and secrets

Verification evidence, logs, receipts, and commit metadata never hold account identifiers (email addresses, Apple IDs and other sign-in names, user home paths, device and private network addresses) or secrets (tokens, keys, cookies, session or authentication dumps). The one exception is a commit's author or committer address that the remote's trunk history already holds as an author or committer, which a push cannot newly expose (below); evidence, logs, and commit messages quoting an identity still count. Drive with test accounts and the run's own home and state directories where the harness allows, and redact a value before quoting it.

- Before committing evidence or a log, scan it: `python3 <this skill's directory>/scripts/scan-public-safety --paths <evidence directory>`. It names each finding's file, line, and kind, never the value. Fix a finding by redacting the source or capturing again, not by leaving the file out of the scan. It reads text only, so look at screenshots and recordings yourself for visible account names.
- Before pushing, fetch, then scan the commits you add against the remote's trunk: `python3 <this skill's directory>/scripts/scan-public-safety --commits origin/<default>..HEAD --known origin/<default>`. `--known` takes only a remote-tracking branch and exits 2 on anything else; it exempts only author and committer addresses already in that branch's history, by exact match, and every other finding stands. Push only after a scan that passes:
  - A finding in a commit message of your own unpushed commits: reword those commits, then scan again.
  - An author or committer finding: do not push; report the branch blocked and name the commits whose author or committer the scan flagged. When every flagged commit is your own and unpushed, give the two steps that clear it: the user sets `user.email` to the forge's no-reply address, then tells you to re-author the named commits. Re-author only your own unpushed commits, and only when told; never re-author a co-contributor's commit. When any flagged commit is someone else's or already pushed, report the branch blocked under the next rule and say re-authoring is not available for it.
  - Never rewrite pushed commits and never change git configuration; a finding those would be needed to clear means do not push, and report the branch blocked.
- The scanner adds to a repository's own secret scanning, such as a pre-commit hook; it does not replace it.

## Accept the integrated result

Run and inspect the authoritative check yourself on the final integrated workspace. External reports can help diagnosis. They cannot replace observing the changed behavior. When landing requires an independent review, use an existing qualified review of this revision. Never approve your own work or invent a reviewer.

Keep evidence bound to repository, revision, and the tested changes. Use existing receipt IDs when available; do not introduce receipt machinery just for a simple edit. Treat receipts as immutable attempt facts, not authority. Distinguish assertion failures, execution errors, unsupported tools, cancellations, and timeouts.

Report the result, exact revision, decisive checks and any gaps. Finish when the requested outcome is demonstrated. Improve a repository’s verification procedure when a recurring failure justifies it and that change is in scope.
