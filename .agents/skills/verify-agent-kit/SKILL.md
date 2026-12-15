---
name: verify-agent-kit
description: Exercise Agent Kit instructions, runtime exports, Git guard, local evidence and operational commands against a clean checkout without publishing or changing live configuration.
---

# Verify Agent Kit

Use a clean, trusted base checkout for the verifier. Create a detached Git worktree for the PR head. Inspect the patch before executing code. From the base run the command below with the absolute path to that worktree.

```sh
.agents/skills/verify-agent-kit/scripts/verify-kit --checkout PATH
```

The runner checks both revisions and clean trees before and after. It uses temporary state, checks public entry points and executes the candidate's validation. Save stdout as a private receipt outside the checkout. A successful run covers these exercises only. Never let a changed verifier certify its own policy.

- Compare shipped instructions and resources with the agreement. Check loaded profiles in temporary homes using the installed clients. Report separately any live interaction or model trial.
- For Git or CLI changes, check allowed, denied and malformed events. Verify effects by inspecting Git and files independently. Exercise timeouts, late and duplicate events and changed revisions. For a regression, demonstrate failure before the fix and success after it.
- For GitHub changes, also read the named PR with trusted tools and compare its head, reviews and checks with GitHub. Use an isolated clone for any local evidence writes. Never change live rules, post a status, merge or record a passing verdict as part of a smoke test.

A skipped requirement or incompatible base verifier is a blocker. If the PR deliberately changes the contract, name each incompatible check, review the replacement as code and exercise it separately. Report other failures as failures. For verification policy changes follow [the countersign procedure](../../../skills/verification/references/pull-requests.md). Remove only the temporary worktree you created.
