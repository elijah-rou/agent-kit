# Commands, terminals and installers

For a batch command, use its actual executable, argument boundaries, working directory, environment and stdin. Capture stdout, stderr and exit code separately. An error test must distinguish the intended rejection from a missing executable or syntax error. Compare exact output when whitespace is contractual. Use a second invocation or an independent file read to prove state survived. Confirm failures preserve previous state.

Check which runtime actually executes the test script. A compatibility shim can report the expected version. When a command stores or forwards arguments, pass an array containing spaces, empty strings, Unicode, `--` and flag-shaped values. Compare the received array element by element. Exercise shell parsing separately if the product promises it.

For an interactive terminal, use an existing PTY harness or a named tmux session with its own socket and known dimensions. Wait for a specific prompt with a deadline. Send text and control keys separately. Capture the rendered pane after each action. Exercise resize, interrupt and exit. On hangs collect the last screen and process state before stopping the owned session.

For an installer, use a disposable account, container or VM with no writable host mounts. Reset inherited home, XDG, runtime, Git and override paths. Resolve symlinks, inspect destination ownership and refuse ambiguous targets. Seed personal files and a previous managed installation. Snapshot contents, modes, links and package state. Exercise clean install, repeat, relink, real upgrade, health check, partial failure, recovery and repeated uninstall. Compare with the snapshot, including user files and previous backups. State what the stand-in could not exercise.
