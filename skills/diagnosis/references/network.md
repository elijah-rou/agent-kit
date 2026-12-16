# Network path

Start with a failing source, destination, port, protocol and time. Match a successful request to the same operation. A result from a different machine or route establishes a comparison only.

1. Compare the address actually selected at the caller with the expected destination. Account for caches, proxies, address families and region-specific answers when relevant.
2. Locate the last confirmed stage for the same attempt. Separate name resolution, connection establishment, TLS, request delivery, upstream selection and response. Compare per-stage time with the caller's deadline and retries.
3. Correlate existing client, gateway and service observations by request identifier and timestamp. Determine where a status was generated. A gateway can receive the request and still fail to select or reach its backend.
4. Split failures and totals by source and destination pair, route and backend. Look for the first point where successful and failed paths differ. Check whether evidence is sampled or clocks disagree before treating an absent record as a dropped request.

State the smallest failing segment supported by both sides. If only one side is visible, name the opposite observation needed. Prefer existing telemetry to sending traffic or capturing payloads.

## New connections fail while established flows work

Locate the failed allocation along the path. Compare new attempts and reused connections to the same destination during the same interval.

- **Caller.** Check socket errors and ephemeral port availability. A local bind failure can occur before any packet leaves.
- **Linux connection tracking.** Identify the host and network namespace handling the flow. Compare [`nf_conntrack_count` and `nf_conntrack_max`](https://docs.kernel.org/networking/nf_conntrack-sysctl.html) with changes in drop counters and kernel table-full events. Match them to affected traffic and a healthy path. High occupancy alone cannot establish packet loss.
- **Translation or destination.** Check source NAT port allocation errors for the affected address and destination. If the connection reached the listener, check queue overflows and accept latency.

Prefer counter deltas over full flow dumps. Account for resets. Flushing conntrack can disrupt unrelated traffic.
