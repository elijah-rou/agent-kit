# Linux hosts

Match the failing process to its host, boot, service unit and cgroup. Use the error and time of failure to choose a comparison with a healthy peer or earlier interval.

- **Failed service.** Follow the first failed dependency, startup error or signal in the unit and kernel records. Identify the affected invocation before interpreting a restart loop. Check the service user's actual paths, permissions and limits.
- **Slow or killed.** Compare runnable work, CPU throttling, memory reclaim and I/O stalls with [pressure data](https://docs.kernel.org/accounting/psi.html). Compare host demand with the workload's effective limits and changes in [cgroup events](https://docs.kernel.org/admin-guide/cgroup-v2.html). Check parent limits and counter resets. Load average alone cannot locate the wait.
- **Write failures.** Resolve the path in the process's mount namespace. Distinguish free blocks, inodes, quotas, read-only mounts and open but deleted files. Match the error to that filesystem.
- **Suspected hardware.** Map the mount or interface to the device. Correlate new kernel errors, resets and latency with array, controller or hardware health events. On a VM, distinguish guest evidence from what only the provider can see.

Preserve the timeline before any reboot, repair or cleanup. Avoid stress tests on a failing device.
