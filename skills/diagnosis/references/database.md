# Databases

Match the operation to the actual cluster, database, shard, endpoint and serving role at the time. Compare a healthy operation under similar load. Check whether the symptom follows the client, data, writer or replica.

## Availability and correctness

- **Cannot connect or write.** Locate the first error in discovery, transport, authentication, admission or execution. After a failover, compare the current writer with the node used by existing connections. Check read-only state, storage limits or quorum when the error points there.
- **Unknown commit.** A timeout can occur after a write takes effect. Reconcile each operation against authoritative records. If the outcome is unknown and replay could duplicate an effect, hold the retry until the outcome or an idempotency guarantee is established. A missing entry on a lagging replica cannot settle the outcome.
- **Stale reads.** Follow one acknowledged write into the subsequent read. Check routing, caches, transaction snapshots and the promised consistency. Compare like-for-like positions on the same history. In PostgreSQL, separate [WAL received from WAL replayed](https://www.postgresql.org/docs/current/functions-admin.html#FUNCTIONS-RECOVERY-INFO-TABLE). A replica can have received a change without applying it.

## Slow requests

Check workload mix, throughput, latency distribution and errors over the same interval.

- **Where is time spent?** Use one correlated request to separate waiting for a connection, opening it, server execution and waits, fetching results and work after the query. Percentiles from different populations cannot be added to reconstruct a request.
- **Waiting for a connection.** Compare queue depth, checkout latency, utilization and hold duration. Inspect what holders are doing, including application work between statements and remote calls before release. A full application pool alone says little about server capacity.
- **Waiting in the server.** Identify the wait category. For contention follow a blocked operation to the blocker, transaction age and work keeping it open. Compare resource waits with concurrent demand and baseline capacity.
- **More execution work.** Compare existing statement fingerprints, calls, rows examined and returned, plan history and data distribution. Separate more calls from slower calls. Explain where excess work occurs before recommending an index.

Prefer aggregate statistics and existing plans. Confirm the cost and effects of any new observation. Replaying queries, executing a plan, cancelling sessions, forcing failover and changing capacity or schema need their own justification and authorization. Keep raw SQL values and customer data private.
