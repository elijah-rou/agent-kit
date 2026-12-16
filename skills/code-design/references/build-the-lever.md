# Repeatable transformations

Use a small script, query, codemod or existing tool when replay makes the work safer or materially easier to verify. For a migration, work through one representative case, then compare the automated result with that example.

Enumerate inputs with stable identifiers. Preview changes and exclusions. Fail on unexpected input and retain enough progress to recover. Exercise the transformation twice on disposable data. A second run should have no additional effect.

Independently check the result by counting survivors, reading actual state or comparing the expected and observed sets. A tool that only reports how many items it tried cannot establish completeness. Keep the tool in the repository only if it has a future job.
