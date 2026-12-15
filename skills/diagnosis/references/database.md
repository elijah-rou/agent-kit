# Database performance

Anchor the investigation to a slow user operation, a comparable healthy sample and the actual database instance or replica. Check workload mix, throughput, latency distribution and errors over the same interval.

- **Where is time spent?** Use one correlated request to separate waiting for a connection, opening it, server execution and waits, fetching results and work after the query. Percentiles from different populations cannot be added to reconstruct a request.
- **Waiting for a connection.** Compare queue depth, checkout latency, utilization and hold duration. Inspect what holders are doing, including application work between statements and remote calls before release. A full application pool alone says little about server capacity.
- **Waiting in the server.** Identify the wait category. For contention follow a blocked operation to the blocker, transaction age and work keeping it open. Compare resource waits with concurrent demand and baseline capacity.
- **More execution work.** Compare existing statement fingerprints, calls, rows examined and returned, plan history and data distribution. Separate more calls from slower calls. Explain where excess work occurs before recommending an index.

Prefer aggregate statistics and existing plans. Confirm the cost and effects of any new observation. Replaying queries, executing a plan, cancelling sessions and changing capacity or schema need their own justification and authorization. Keep raw SQL values and customer data private.
