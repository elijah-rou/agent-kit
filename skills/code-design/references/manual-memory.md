# Manual memory

Choose the lifetime before the allocator. Name the owner, the last valid use of each borrow and the point where ownership transfers.

| Lifetime | Starting point |
| --- | --- |
| Known program limits | Size storage during initialization and check steady-state allocations if required |
| Request, frame or phase | Use a shared arena only when all values expire together |
| Bounded scratch | Use a buffer with an explicit limit and overflow behavior |
| Independent objects or streaming assets | Use paired allocation and release, or a pool if measurements justify it |

Use the language's ownership idioms. Prefer RAII in C++, adjacent defer or error cleanup in Zig and Odin, and a single unwinding path for partially initialized C objects. Keep allocator identity explicit. Check count × element size and added terminators for overflow before allocation or indexing. Preserve the original owner when resizing fails.

Publish an output only after complete initialization. Keep a count of initialized elements. Release only those elements on error, in reverse acquisition order when dependencies require it. Test empty input, size limits, invalidation after growth, early return and failure at each allocation. Run the language's leak checker or available address and undefined behavior sanitizers. Check results and cleanup independently.
