# RP Engineering Studio — Handoff after Chunk 16 (Electrical engineering & circuit simulation foundations)

Status: implemented, awaiting user inspection/approval. Chunk 17 NOT started.

## Stack / format
React 18, Three r171, Vite 5, vitest 2, strict TS. Document format 14 -> 15 (`doc.electrical`, migrated by `sanitizeElectrical`).

## New code (`src/electrical/`)
units.ts (SI quantities, prefixes, exact decimal parse/format), types.ts, components.ts (8-kind library, symbols separate from model), topology.ts (+topologyUtil.ts: union-find nets, issues), validation.ts (pre-solve errors/warnings), linalg.ts (row-scaled partial-pivot LU), mna.ts (DC + transient, companion models, signature, time-step guidance), checks.ts/checksIndex.ts (KCL, KVL, Tellegen, energy), calculators.ts, builder.ts (CircuitBuilder + 4 examples), model.ts (lenient load), commands.ts, analysis.ts (staleness), measure.ts, pipeline.ts/worker.ts/client.ts (Web Worker, real cancel, verification job).
UI: app/useElectrical.ts; components/ElectricalView (4-region workspace), ElectricalCanvas (SVG editor), ElectricalLeft, ElectricalPanels (Properties/Simulation/Calculators/Info), ElectricalBottom (Diagnostics/Measurements/Waveform scope/Solver output), ElectricalUi; TopBar view `electrical`; App.tsx wiring; CSS appended to styles/components.css.
Wiring edits: document/model.ts (format 15), commands.ts (`setElectrical`), history.ts (coalescing), migrate.ts.

## Conventions
v = V(a) - V(b); i flows a -> b; p = v*i absorbed (p<0 delivers); sources a = +; SI + radians internally.

## Testing actually executed
- tsc clean; production build OK.
- vitest full suite: 43 files, 736 tests pass (35 solver in tests/electrical-solver.test.ts, 7 in tests/electrical-persistence.test.ts).
- In-app verification job (Solver output tab): divider, current, KCL/KVL/power, RC vs analytic — all run with the real solver.
- Chromium smoke (Playwright): example RC -> Run -> Measurements (V_C(5 ms) = 4.966 V) -> Waveform; edit R1 -> "Results outdated"; invalid text rejected with message; undo -> current; hand-built circuit (place, wire, run) = 5 V/5 mA/25 mW; save -> reload keeps circuits; 0 console errors.
- NOTE: the trapezoidal RC tolerance was first guessed (5e-5 V), failed at 6.1e-5 V, and was replaced by the theoretical bound Vs(h/tau)^2/6 (3.3e-4 V) — solver behaviour (order 2) was confirmed, the guess was wrong.

## NOT tested / limitations
- Browser UI exercised in a second Playwright pass (0 console errors): RL example (i(L1) at 5 tau = 49.66 mA, analytic 49.66 mA), box-select + R (rotate does not mark results outdated, as designed), Ohm calculator (12 V, 4 kOhm -> 3 mA) and invalid-input message, CSV export (download fired, file RL_step_response_waveforms.csv), scope probe readout, in-app verification (4/4 PASS).
- Browser UI NOT exercised for: junction tool, wire-to-junction chains, multi-selection drag, the sinusoidal-source properties (peak/pk-pk/RMS display), scope zoom/pan correctness (buttons clicked, effect not asserted), cancelling a running job, narrow/mobile layouts, keyboard-only editing.
- Worker cancellation under a long transient not tested in a browser (inline fallback + terminate path unit-untested).
- No AC sweep, nonlinear devices, SPICE, PCB. Dense LU: fine for ~100s of nodes, not for thousands.
- Capacitor/voltage-source loops and inductor-only nodes are rejected for transients (explained to the user).
- Wires cannot be split by clicking; junctions are explicit.
- Not a safety certification; ideal components only.

## Next
Wait for the user's explicit approval or change requests. Do not begin Chunk 17.
