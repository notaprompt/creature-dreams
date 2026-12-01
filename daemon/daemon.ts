// Excerpts from serveDaemon(), ForgeFrame 08abcdc. See README.md.

  const intervalMs = Number(process.env.FORGEFRAME_ORCHESTRATOR_INTERVAL_MS) || 5000;

  // Phase 2 Task 2.2 — dream-tick callback. Every `dreamTickEvery` heartbeats
  // the orchestrator invokes this, which reads sleep pressure and, if it
  // crosses the NREM or REM threshold, runs the corresponding phase. All
  // errors are swallowed into the DreamResult and surfaced as a structured
  // 'dream:schedule:result' event — the orchestrator's tick loop must not
  // be torn down by a bad dream cycle.
  //
  // Two-way door: remove the three onDreamTick / dreamTickEvery lines and
  // the daemon reverts to Task 2.1 behavior exactly.
  // (dreamGenerator is constructed above, before the HTTP server.)

  // Refractory guard against dream chatter. NREM sits between the NREM and REM
  // thresholds and never journals, so it never discharges pressure — without a
  // floor it re-fires every ~30s tick. We hold lastDreamAt in-process (this
  // closure is long-lived) and refuse to re-dream inside the interval.
  // Two-way door: FORGEFRAME_MIN_DREAM_INTERVAL_MS=0 disables the guard.
  const minDreamIntervalMs = process.env.FORGEFRAME_MIN_DREAM_INTERVAL_MS
    ? Number(process.env.FORGEFRAME_MIN_DREAM_INTERVAL_MS)
    : 600_000; // 10 min default
  process.stderr.write(
    `[dream] min-inter-dream-interval ${minDreamIntervalMs}ms${minDreamIntervalMs > 0 ? '' : ' (disabled)'}\n`,
  );

  // Starvation ceiling: force a full cycle if pressure has sat in the NREM-only
  // dead band with no journal for this many hours. Prevents the 2026-07-02→04
  // 64h dream-starvation. Two-way door: FORGEFRAME_MAX_NREM_STARVATION_HOURS=0
  // disables it. Default 6h.
  const maxNremStarvationHours = process.env.FORGEFRAME_MAX_NREM_STARVATION_HOURS
    ? Number(process.env.FORGEFRAME_MAX_NREM_STARVATION_HOURS)
    : 6;
  process.stderr.write(
    `[dream] max-nrem-starvation ${maxNremStarvationHours}h${maxNremStarvationHours > 0 ? '' : ' (disabled)'}\n`,
  );
  let lastDreamAt = 0;

  // --- The creature sleeps when the founder does -----------------------------
  // Dreams summon a multi-GB model; they must never compete with the human for
  // the machine. Gate: human idle >= N minutes AND on AC power. Probes are
  // best-effort — if BOTH probes fail we allow the dream (dreaming is the
  // feature; the gate is a courtesy) but log the blindness once.
  // Two-way doors: FORGEFRAME_DREAM_IDLE_MIN=0 disables the idle gate,
  // FORGEFRAME_DREAM_REQUIRE_AC=0 disables the power gate.
  const dreamIdleMin = process.env.FORGEFRAME_DREAM_IDLE_MIN
    ? Number(process.env.FORGEFRAME_DREAM_IDLE_MIN)
    : 30;
  const dreamRequireAC = process.env.FORGEFRAME_DREAM_REQUIRE_AC !== '0';
  process.stderr.write(
    `[dream] gate: idle>=${dreamIdleMin}m${dreamIdleMin > 0 ? '' : ' (disabled)'}, ` +
      `AC ${dreamRequireAC ? 'required' : 'not required'}\n`,
  );
  const { execSync } = await import('node:child_process');
  const humanIdleMinutes = (): number | null => {
    try {
      const out = execSync('ioreg -c IOHIDSystem | grep HIDIdleTime | head -1', {
        encoding: 'utf8', timeout: 5000,
      });
      const m = out.match(/HIDIdleTime"\s*=\s*(\d+)/);
      return m ? Number(m[1]) / 1e9 / 60 : null;
    } catch { return null; }
  };
  const onACPower = (): boolean | null => {
    try {
      return execSync('pmset -g batt', { encoding: 'utf8', timeout: 5000 })
        .includes("'AC Power'");
    } catch { return null; }
  };
  let lastGateState = '';
  const dreamGateOpen = (): boolean => {
    if (dreamIdleMin <= 0 && !dreamRequireAC) return true;
    const idle = dreamIdleMin > 0 ? humanIdleMinutes() : null;
    const ac = dreamRequireAC ? onACPower() : null;
    if (idle === null && ac === null && (dreamIdleMin > 0 || dreamRequireAC)) {
      if (lastGateState !== 'blind') {
        lastGateState = 'blind';
        process.stderr.write('[dream] gate probes failed — allowing dreams blind\n');
      }
      return true;
    }
    const idleOk = dreamIdleMin <= 0 || (idle !== null && idle >= dreamIdleMin);
    const acOk = !dreamRequireAC || ac === true;
    const state = idleOk && acOk ? 'open'
      : `deferred (idle=${idle === null ? '?' : idle.toFixed(1)}m, ac=${ac})`;
    if (state !== lastGateState) {
      lastGateState = state;
      process.stderr.write(`[dream] gate ${state}\n`);
    }
    return idleOk && acOk;
  };

  // … unrelated daemon responsibilities omitted …

  let dreamInFlight = false;  // a full cycle (~60s+) outlives the 30s tick; never overlap
  // Seed no-repeat window: memory ids seeded in the last N cycles are off the
  // table for the next dream, so consecutive dreams draw from fresh regions
  // (2026-08-21: identical journal twice in an hour off the same hot cluster).
  // In-process like lastDreamAt; resets on restart, which is fine.
  const seedNoRepeatCycles = process.env.FORGEFRAME_SEED_NOREPEAT_CYCLES
    ? Number(process.env.FORGEFRAME_SEED_NOREPEAT_CYCLES)
    : 6;
  const seedHistory: Set<string>[] = [];
  const onDreamTick = async () => {
    if (dreamInFlight) return;
    dreamInFlight = true;
    try {
      gateNightShift();
      await guardRam();
      if (!dreamGateOpen()) return;
      const recentSeedIds = new Set(seedHistory.flatMap((s) => [...s]));
      const result = await maybeDream({
        store,
        generator: dreamGenerator,
        minDreamIntervalMs,
        lastDreamAt,
        maxNremStarvationHours,
        recentSeedIds,
      });
      if (result.remResult?.seeds.length) {
        seedHistory.push(
          new Set(result.remResult.seeds.flatMap((s) => s.memories.map((m) => m.id))),
        );
        while (seedHistory.length > seedNoRepeatCycles) seedHistory.shift();
      }
      if (result.phase !== 'awake') {
        // stamp even on partial error — REM usually journaled anyway, and an
        // unstamped error cycle is how the double-fire chained (2026-08-03)
        lastDreamAt = Date.now();
      }
      const summary = summarizeDreamResult(result);
      if (result.phase !== 'awake' || result.error) {
        process.stderr.write(`[dream] ${summary}\n`);
      }
      // Emit a compact schedule-result event for Feed Tab. Also emit the
      // phase-specific complete event on success so existing subscribers
      // that already listen for NremResult/RemResult shapes keep working.
      events.emit('dream:schedule:result', {
        phase: result.phase,
        pressureScore: result.pressure.score,
        summary,
        error: result.error,
      });
      // On success emit the phase-specific complete event(s). A 'full' cycle
      // carries both an NremResult and a RemResult, so both fire — existing
      // subscribers that listen for either shape keep working unchanged.
      if (!result.error) {
        if (result.nremResult) events.emit('dream:nrem:complete', result.nremResult);
        if (result.remResult) events.emit('dream:rem:complete', result.remResult);
      }
    } catch (err) {
      // maybeDream is defensive and shouldn't throw, but belt-and-suspenders.
      const message = err instanceof Error ? err.message : String(err);
      process.stderr.write(`[dream] maybeDream threw: ${message}\n`);
    } finally {
      dreamInFlight = false;
    }
  };

  const stopOrchestrator = startOrchestrator({
    intervalMs,
    emit: (kind, payload) => events.emit(kind as any, payload),
    onDreamTick,
    dreamTickEvery: 6, // every ~30s at the 5s tick interval
  });
