# Kubernetes

Confirm cluster, namespace, workload and incident window. Trace one affected request or job to its actual backend. Compare desired state, observed state and what served traffic at that time. A healthy snapshot now can miss a failed rollout or a replaced pod.

- **No running instance.** Follow the owner from workload to replica and pod. Use conditions and timestamped events to separate scheduling, admission, image, mount and startup failures. Identify which transition stalled.
- **Restarts or missing readiness.** Match the affected container and instance to its last termination reason, probe events and bounded previous logs where available. Distinguish a process exit from eviction or a failing dependency.
- **Ready but failing.** Match the route and Service to its selected endpoints and ports. Compare requests and errors by revision, node and zone. Contrast different revisions on the same node and the same revision on different nodes before blaming a rollout.
- **Failure follows placement.** Check the shared resource implicated by the error, such as a volume, node pressure or connectivity. For storage distinguish available bytes, file counts and quotas on the actual mount. Identify which workload consumed a resource only when attribution exists.

Prefer status, events, metrics and narrow log excerpts. Shell access, debug containers, restarts and rescheduling have separate effects. Preserve evidence before any authorized recovery.
