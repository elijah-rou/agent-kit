# Engineering checks

## Boundaries and types

Parse untrusted values once at the boundary. Distinguish missing, null, empty, zero and invalid input. Model valid states with precise types and exhaustive transitions. Prefer an explicit error over a silent fallback. Test malformed inputs, boundary values and the public contract. Before changing a public type or persisted format, inventory readers, writers, generated clients and rollback paths.

## Retry and concurrency

Separate independent work before serializing shared state. Name the shared invariant and its owner. Keep critical sections small. Test two writers at the same revision, a delayed response after cancellation and an old result arriving after a new one. Use a controlled clock, barriers and a reproducible event sequence.

For a retryable effect, define its identity and lifetime. Bind the key to the intended payload. Reject conflicting reuse. Persist completion with the mutation where possible. If the network fails after submission, query the destination before retrying. Replay duplicates and crashes immediately before and after the write. Check the external effect count and final state.

## Memory and performance

For manual memory management, map allocation, ownership transfer, alias lifetime and cleanup on every exit. Exercise partial initialization, allocation failure, early return and cancellation under the language's leak and bounds tools. Check integer size calculations before allocation. Keep allocator and deallocator paired.

In Rust, prefer borrowing or moving to cloning around an ownership problem. Keep unsafe operations narrow. Establish alignment, validity, lifetimes, aliasing, initialization and drop order. Preserve required safety documentation. Run targeted tests under Miri or a sanitizer when applicable. Check panic paths and thread-safety assumptions.

Measure representative workloads before optimizing. Inspect the profile, change one variable, and rerun correctness and performance checks separately. Report input size, units, dispersion and limitations.
