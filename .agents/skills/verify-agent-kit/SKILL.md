---
name: verify-agent-kit
description: Exercise Agent Kit instructions, runtime exports, Git guard, local evidence and operational commands against a clean checkout without publishing or changing live configuration.
---

# Verify Agent Kit

Use a clean, trusted base checkout for the verifier. Create a detached Git worktree for the PR head. Inspect the patch before executing code. From the base run the command below with the absolute path to that worktree.

```sh
.agents/skills/verify-agent-kit/scripts/verify-kit --checkout PATH
```

The runner checks both revisions and clean trees before and after. It uses temporary state, checks public entry points and runs the trusted skill and public-safety checks on the candidate. Set both installed Pi runtime paths from [the repository guide](../../../AGENTS.md). The runner checks the candidate’s test reports against tracked suites, rejects missing, empty or skipped coverage and independently reruns the suites when the validation driver changed. Save stdout as a private receipt outside the checkout. A successful run covers these exercises only. Never let a changed verifier certify its own policy.

- Compare shipped instructions and resources with the agreement. In temporary client homes, check that the kit loads without a model preset and preserves a client-selected model. Follow the [skill trials](references/skill-trials.md) for changes to automatic selection. Report actual reads and behavior separately from discovery.
- For OpenCode, use an isolated home, an offline provider fixture and the real CLI in standalone mode. Select a model in the fixture and check the sent model, instructions and skill catalog. Request each skill, permit an ordinary shell read and deny a hook bypass. Inspect the returned skill bodies and filesystem effects. Keep existing user config and provider credentials out of the fixture.
- For Git or CLI changes, check allowed, denied and malformed events. Verify effects by inspecting Git and files independently. Exercise timeouts, late and duplicate events and changed revisions. For a regression, demonstrate failure before the fix and success after it.
- For workspace discovery, use an isolated home. Check read-only lookup, creation, a second clone, a linked worktree, private directory permissions and unsafe destinations. Version an experiment in the workspace, check that its dependencies and raw output remain untracked, and verify product history stays independent. Exercise a checkout-specific failure and inspect all target trees for unintended files.
- For GitHub changes, also read the named PR with trusted tools and compare its head, reviews and checks with GitHub. Use an isolated clone for any local evidence writes. Never change live rules, post a status, merge or record a passing verdict as part of a smoke test.

A skipped requirement or incompatible base verifier is a blocker. If the PR deliberately changes the contract, name each incompatible check, review the replacement as code and exercise it separately. Report other failures as failures. For verification policy changes follow [the countersign procedure](../../../skills/verification/references/pull-requests.md). Remove only the temporary worktree you created.
