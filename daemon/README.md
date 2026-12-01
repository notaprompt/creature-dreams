# When CREATURE sleeps

The server checks the memory backlog while the laptop is idle and plugged in. A minimum interval limits how often it runs. The running process also remembers which records recent dreams used, so the next cycle can reach somewhere else.

[daemon.ts](daemon.ts) reproduces lines 142–231 and 478–548 of the original `serveDaemon` function at ForgeFrame commit `08abcdc4dfdeda67eb937481511d05188dec95ce`. Read the two excerpts in order. They depend on the enclosing server and are included for inspection. To exercise seed selection and review, run the [memory example](../memory/README.md).

[MIT license](LICENSE).
