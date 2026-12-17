# Determinism and replay

Separate decisions from clocks, randomness, scheduling and external effects. Keep the real implementation as the default. A clock function, explicit event or existing test hook often suffices.

Name the actions a caller can take and the invariant visible in replies or persisted effects. For example, two workers must never hold valid leases on the same job at once. Make it possible to start fresh and replay those actions. Add a test control only for variation the existing interface cannot reproduce.

- Use monotonic time for elapsed durations and deadlines. Keep persisted calendar time separate. Read a consistent instant for a decision and recheck after a wait. Drive just before, at and after a boundary without sleeping.
- Record a reproducible seed and stable input order. Eliminate dependence on pointer identity, unordered traversal or which thread happens to wake first when order is part of correctness.
- Name the allowed faults at each interface. For a retryable effect, bind an identity to its payload and lifetime. Reject conflicting reuse. Persist completion with the mutation when possible. After uncertain delivery, reconcile with the destination before retrying.
- Replay duplicate delivery, reordering, interruption, restart and a late result after cancellation. Check the actual effect count and final state. Force competing writers to the same revision with a barrier.
- For deeper simulation, advance a logical clock through a bounded event queue. Check safety after each transition and progress within a deadline. Keep a failing seed together with the smallest event sequence that reproduces it. Confirm the same sequence fails before the fix and passes afterward.
