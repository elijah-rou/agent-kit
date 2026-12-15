# Rust ownership

Start with one owner. Pass a slice or borrow for temporary access and move values at ownership transfer. Shorten borrows or separate reading from mutation before reaching for a clone. Make an expensive copy a deliberate decision.

- Use owned collections or a boxed value for independent ownership. Prefer indices or typed handles for graph relationships. Check stale handles if slots can be reused.
- Share immutable data across threads with an Arc. For mutation, choose an owning task with messages or a small synchronized API with a named invariant. Avoid holding a synchronous lock across await. Test cancellation and poisoned or interrupted operations as applicable.
- Use enums and exhaustive matches for state transitions. Make invalid construction inaccessible. Reserve unwrap and expect for demonstrated invariants. Propagate expected failures with useful context.
- Reserve capacity from checked limits and reuse buffers on measured hot paths. Account for destructor order on early returns, partial initialization and unwind.
- Isolate unsafe operations behind a safe boundary. Establish alignment, initialization, validity, aliasing, lifetime and drop requirements. Keep mandatory safety documentation. Exercise the boundary under Miri or appropriate sanitizers where available.
