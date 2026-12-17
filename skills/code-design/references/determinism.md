# Determinism and replay

Separate decisions from clocks, randomness, scheduling and external effects. Keep the real implementation as the default. A clock function, explicit event or existing test hook often suffices.

Name the actions a caller can take and the invariant visible in replies or persisted effects. For example, two workers must never hold valid leases on the same job at once. Make it possible to start fresh and replay those actions.

Before settling a new design, walk one operation through an interruption and the next use. Identify when the change becomes visible, what success promises and, for persistent state, when it becomes durable. Look for a design that removes an ordering hazard. Two counters may fit in one atomic write. Larger records may need separate preparation and publication.

Look for control in the work the application already needs to do. If a background operation runs in bounded batches, a test can interleave real writes between batches. Add a scheduling hook only for an order those operations cannot express.

Look for the project's simulator before adding controls. When callers cannot trigger the decisive event, separate the request from its completion at the narrowest relevant interface. A storage test may need to choose which pending write becomes durable next. Drive the same commit and recovery code with a simulated device, honoring completed flushes. Keep one owner for the order of events.

- Use monotonic time for elapsed durations and deadlines. Keep persisted calendar time separate. Read a consistent instant for a decision and recheck after a wait. Drive just before, at and after a boundary without sleeping.
- Record a reproducible seed and stable input order. Eliminate dependence on pointer identity, unordered traversal or which thread happens to wake first when order is part of correctness.
- Name the allowed faults at each interface. For a retryable effect, bind an identity to its payload and lifetime. Reject conflicting reuse. Persist completion with the mutation when possible. After uncertain delivery, reconcile with the destination before retrying.
- Replay duplicate delivery, reordering, interruption, restart and a late result after cancellation. Check the actual effect count and final state. Force competing writers to the same revision with a barrier.
- For a simulation with many scheduled events, advance a logical clock through a bounded event queue. Check safety after each transition and bounded progress once recovery is possible. Keep a failing seed together with the smallest event sequence that reproduces it. Confirm the same sequence fails before the fix and passes afterward.
