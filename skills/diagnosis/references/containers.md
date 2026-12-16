# Containers and runtimes

Identify the actual engine, host, runtime endpoint, namespace and container attempt. Verify the Docker context or containerd namespace before concluding that a task is missing. Match the failing attempt to runtime events before examining a replacement.

- **Image unavailable.** Separate registry resolution and authorization from fetching and unpacking layers. Compare the resolved digest, architecture and cache with a healthy host. A shared tag can resolve to different content.
- **Task never started.** Find the last successful step in sandbox creation, filesystem preparation, mounts, networking and process launch. Check path types on the [daemon host](https://docs.docker.com/engine/storage/bind-mounts/), effective user, entrypoint and executable format. An application log may never have existed.
- **Process started.** Correlate its exit status, signal and restart source with runtime and kernel events. Exit 137 alone cannot establish an out-of-memory kill. Compare cgroup limits and kill events with host pressure and explicit stops.
- **Only fails inside.** Compare the process's actual mounts, writable layer, DNS, routes and resource limits with the host view. Check the affected task's namespace.

Prefer selected status fields. Full inspection output can contain secrets. Check the scope of authorization before starting a shell, pulling images, pruning storage or restarting the runtime.
