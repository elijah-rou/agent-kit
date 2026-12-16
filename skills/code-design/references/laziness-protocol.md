# Simplifying a design

Trace one request from its public entry point to its effect. Mark the places that decide the same thing twice, forward arguments unchanged or translate between equivalent representations.

Remove pass-through layers and put each decision beside the data that determines it. Keep a boundary when it hides substantial work, enforces an invariant or isolates change. A few similar expressions can evolve independently. Share them when a single rule must change in lockstep.

Check that the public behavior, error handling and performance constraints still hold. Compare the number of concepts, states and files a reader must follow. A shorter diff can still leave two implementations to maintain.
