# Web, desktop and editor interfaces

Reuse the repository's browser or native UI harness. Start an isolated profile and seeded instance on a private endpoint. Check the expected build and a usable application landmark. With several pages or windows, select a unique match by app identity and run-specific content. Report ambiguity instead of driving the first tab.

Drive the same controls a user operates. Prefer accessible roles, labels and stable application IDs. Wait for an observable state change with a deadline. For asynchronous updates, distinguish pending, successful and failed states. Check keyboard access, focus, relevant sizes and recovery where they matter.

For stale results, hold two real requests open and complete them in both orders. Compare the selection with the displayed result once both settle. If the path crosses an Electron preload or IPC channel, run the desktop app and trace each request ID through its reply. A renderer that ignores stale results can still display the wrong one when the bridge pairs replies by arrival order.

Inspect the rendered result before and after. Reopen the app or use another view to verify persistence. Check a failed save leaves prior data intact. A direct store edit can seed setup but cannot prove the UI action. Pair screenshots or short recordings with assertions on resulting state. Use synthetic data, inspect captures for private details, and close only sessions this run started.
