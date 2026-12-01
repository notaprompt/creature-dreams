# When CREATURE sleeps

By default, the daemon waits for 30 minutes of idle time and AC power before it checks sleep pressure. If both probes fail, it lets the check run anyway. A ten-minute minimum interval limits repeat cycles. It also keeps the seed IDs from the last six cycles that found seeds. Restarting the daemon clears that list.

[daemon.ts](daemon.ts) reproduces lines 142–231 and 478–548 of the original `serveDaemon` function at ForgeFrame commit `08abcdc4dfdeda67eb937481511d05188dec95ce`. Read the two excerpts in order. They depend on the enclosing server and are included for inspection. To exercise seed selection and review, run the [memory example](../memory/README.md).

[MIT license](LICENSE).
