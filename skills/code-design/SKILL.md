---
name: code-design
description: Plan software architecture and apply the project's coding preferences when writing, fixing, restructuring or reviewing source code and tests. Covers control flow, data layout, ownership and deterministic execution. Skip prose and configuration-only edits.
---

# Code design

Start with the repository's idioms and contracts. Where the choice is open, prioritize correctness and safety, then performance and ease of use. Scale the design to the change.

## Make the safe path easy

- Name the state, its owner and the invariant a caller could break. Represent valid combinations with precise types, constructors and exhaustive matches. Restrict access to internals at the module boundary. Derive duplicate lists from one source or check agreement.
- Extend the existing implementation path. Collapse pass-through layers. Avoid copying known workarounds. Fix their cause in scope or reuse the single site that contains them.
- Validate external input once at the boundary. Distinguish missing, empty, zero and invalid values. Handle operational failure explicitly. Assert programmer invariants near the transition and test the corresponding forbidden outcome. Recheck assumptions after a yield or callback.
- Bound retries, queues, buffers, parallelism and waiting. Decide what happens at capacity. Separate independent work before serializing shared state. Keep critical sections short.

## Make the code readable

- Let the caller own decisions and state changes. Keep helpers small and focused on transformations. Prefer direct top-down flow, exhaustive pattern matching and clear iteration. Use a plain loop where allocation, early exit or dispatch matters.
- Name values by role and include units where they can be confused. Keep counts, indices and byte sizes distinct. Make rounding and conversions explicit. Prefer composition and small interfaces.
- Express intent through names, types, assertions and tests. Omit explanatory comments. Keep required notices, directives, API and safety documentation. Put design rationale in project documentation.
- Choose data layout from access patterns. Identify the limiting resource before optimizing. Batch repeated I/O, avoid needless copying and keep avoidable allocation out of hot paths. Arrange cleanup as each resource is acquired.

## Read the applicable reference before designing the change

- [Determinism](references/determinism.md) for time, randomness, replay, interleaved operations, concurrent events, retries, crash recovery and simulated I/O faults.
- [Manual memory](references/manual-memory.md) for C, C++, Odin, Zig or allocator work.
- [Rust ownership](references/rust-memory.md) for borrowing, sharing and unsafe code.
- [Simplification](references/laziness-protocol.md) when refactoring or introducing an abstraction.
- [Subtraction](references/subtract-before-you-add.md) when replacing behavior or retiring a path.
- [Repeatable transformations](references/build-the-lever.md) for repeated edits, migrations and checks.
