# RP Engineering Studio — Handoff after Chunk 18 (Digital electronics & logic circuit simulation)

Status: implemented, awaiting user inspection/approval. Chunk 19 NOT started.

## Stack / format
React 18, TypeScript strict, Vite 5, vitest 2. Document format bumped 15 → 16 (`digital: DigitalSetup`); older files migrate with an empty digital setup.

## New code
src/digital/: signal, bus, time, types, library (all parts + behaviour docs), expr, clock, compile (nets), sim (engine), validate, trace, run (signature/staleness), truth, edit, builder (examples), convert (expr <-> circuit), model (sanitize), commands, pipeline/worker/client (jobs: simulate, truth, verify), symbols.
UI: app/useDigital.ts; components/Digital{Ui,Canvas,Left,Panels,Bottom,View}.tsx; TopBar "Digital"; App wiring; dg-* CSS.
Changed: document/{model,migrate,commands,history}.ts.

## Testing actually executed
- tsc clean; `npm run build` OK; vitest 49 files / 918 tests pass (784 pre-existing analog tests unchanged + 134 new). Bugs the tests found and fixed: bus hex digit order, history collapse at equal timestamps, clock duty/phase range validation.
- Chromium (Playwright), 0 console errors: counter example runs ("Results current", analyser drawn); hand-built circuit: placed 2 inputs + AND + output, wired by drag, output-to-output wire rejected with message, Run, truth table 00/01/10/11 -> 0/0/0/1, Undo -> results marked not simulated.
- Perf (one machine, inverter chain, 1 ns delays): 50 gates 51k events 110 ms; 200 gates 197k events 253 ms; 400 gates 385k events 503 ms (~770k events/s).

## NOT tested
- Browser save/reload of a digital project (unit-level round trip only); worker cancellation mid-run in the browser; keyboard shortcuts (R/Delete) and rotate in browser; analyser zoom/drag-select/trigger in browser; large circuits (>400 parts) in the editor; mobile/touch.

## Known limitations
Playback is a cursor over precomputed history (not incremental stepping of the engine). Logic-level only; no mixed-signal. Simplification valid for binary inputs only. No sub-circuits/hierarchy or memory arrays. Outputs of state elements start as X and take their value after the part's delay (the counter example reads X for its first 1 ns, until the initial CLR=1 clears it).

## Next
Wait for user approval before any further chunk.
