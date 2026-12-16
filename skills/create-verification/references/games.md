# Games and real-time simulation

Fix the build, starting state, seed, timestep, window size and input sequence. Exercise the engine's input layer. Assert observable state at named ticks, including transitions, reset and boundary events. Replay from the same starting state, compare meaningful state hashes and isolate the first divergence. Keep the input trace with the failing tick.

Capture frames from the renderer at the corresponding ticks. Inspect the images and retain a diff when a tolerance is exceeded. Use short recordings to evaluate motion. Check controller or keyboard interaction on a real target where relevant. Keep subjective judgments about feel with the player.

For performance, warm up and follow the same scripted path on the target hardware class. Record build mode, graphics backend and scene. Report frame time percentiles, worst frame and count over budget. Distinguish headless simulation evidence from windowed rendering and hardware timing.
