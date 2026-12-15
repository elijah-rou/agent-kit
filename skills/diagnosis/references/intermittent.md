# Intermittent faults

Define a failure precisely and count opportunities as well as failures. Keep the window, workload, version and measurement point comparable. Check missing samples and retries. A single successful retry cannot establish recovery.

- Split counts by actor, operation or cohort. Normalize by traffic. Compare latency distributions and time spent waiting, including outliers. If failures cluster on a few actors, check which roles, shards or schedules they held at the time. Does the symptom follow the actor or the assignment when it moves?
- If two attempted fixes share a premise, name it and test it before trying another. Look for an observation that would contradict the premise. For example, adding workers cannot shorten a pause inside a single serialized step.
- Prefer existing traces or redacted replay in isolation. Preserve event ordering, timing and relevant input. Change one factor per comparison. Bound duration, attempts, concurrency and output. Never provoke an outage to reproduce it.
- If evidence remains insufficient, identify the missing measurement, placement, sampling limit and stopping condition. Only add instrumentation when authorized, then account for its overhead and remove it as agreed.

Report the observed rates and remaining uncertainty. A local reproduction supports a mechanism. Check it against observations from the affected system.
