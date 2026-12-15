# ADR 0003 · Single-agent execution for Codex and Pi

This decision supersedes the standing publication grant, named landing modes and routing in ADRs 0001 and 0002 for Codex and Pi. Claude keeps its separate policy.

One agent owns local delivery. Requests specify the outcome and authority. Repository procedures supply real feedback. The agent can diagnose and retry without asking the user to choose a workflow. The only shared skill is verification. Specialized identities, model dispatch and first-edit reminders add configuration and have no demonstrated advantage here.

Foreground waits use the existing watcher with a deadline. Product verification, review and CI are separate evidence. Landing requires all three, an unchanged head and user authority. The final check is deliberately read-only. A private repository with no independent reviewer can still prepare changes but cannot automatically land them through this policy.

Reconsider this decision if repeatable tasks demonstrate a missing capability. Compare completions, unsupported actions, user interventions and cost against a clean session. Restore only the smallest component that fixes the demonstrated failure.
