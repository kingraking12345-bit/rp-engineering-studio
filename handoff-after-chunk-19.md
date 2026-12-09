# RP Engineering Studio — Handoff after Chunk 19 (Advanced sequential digital systems)

Status: implemented, awaiting user inspection/approval. Chunk 20 NOT started.

## Stack / format
React 18, TypeScript strict, Vite 5, vitest 2. Document format 16 → 17 (no data migration; `results.trace` and new component params are optional). Digital engine version `rp-devent-1.1.0` (older stored results become "outdated").

## Design decision
Chunk 18 stored one bit per sequential part. Added a machine interface (`src/digital/mach.ts`: init/step/data/clocks/describe). The existing event engine (`sim.ts`) still owns time, delays, deltas, races, limits, history; machines only compute new state/outputs. No second engine. Single clocked-update procedure `stepWord` (`seq/common.ts`): async reset > (edge: sync reset > op gated by enable > hold).

## New code
src/digital/mach.ts, clockdomains.ts, inspect.ts; src/digital/seq/{words,common,regs,mem,fsm}.ts.
Changed: digital/{signal,bus,types,library,sim,model,run,compile,truth,validate,edit,symbols(unchanged),builder}.ts; document/model.ts (format 17).
UI: components/DigitalSeqUi.tsx (memory contents editor, FSM designer), DigitalSeqPanels.tsx (Event trace, Memory inspector, State viewer), DigitalPanels/Bottom/View edits (hidden-param editors, Connect port groups, maxTrace field, sdec radix, Step clock cycle), app/useDigital.ts (stepCycle).
Parts: reg, counter, timer, ringctr, johnson, shiftreg, clkdiv, wordin, wordout, rom, ram, regfile, fsm.

## Testing actually executed
- tsc clean; `vite build` OK; vitest 58 files / 1020 tests pass (918 from Chunk 18 and earlier + 102 new in 9 files: seq 10, seq2 32, mem 24, fsm 12, clockdomain 3, seq-persistence 5, seq-inspect 7, seq-examples 8, seq-long 1).
- Chromium/Playwright smoke, 0 console errors: Moore traffic-light example runs, Event trace (13 rows), State viewer, Step clock cycle x3 (cursor 25 ns), FSM graph + active-state highlight, States/Transitions editor, added an equal-priority conflicting transition → "ambiguous" error and Run disabled, Undo restores; generated table; RAM example + Memory inspector at end of run (addr 3 = A5, addr 4 = 3C, others uninitialised; 6 access-history rows); ROM contents editor: invalid hex rejected with line number and draft kept, valid text applied, stored results marked outdated.
- Measured: 16-bit counter + 64 Ki-word ROM, 20 000 cycles, 80 044 events, ~0.9 s.
- Test-side corrections (my wrong expectations, not engine bugs) are listed in the final report.

## NOT tested
Firefox/Safari; mobile/touch; keyboard-only use of the FSM graph (states are focusable, drag is pointer-only; editing is possible in the table); worker cancellation mid-run for the new parts in the browser; save/reload of a digital project through the browser; very large FSMs (64 states) in the graph layout; memories larger than the 16-bit address limit (rejected by design).

## Known limitations
No breakpoints (future work). Step clock cycle navigates recorded history (rising edge of chosen clock). FSM transitions edited in a table, not drawn. Clock-domain analysis is structural only: no metastability model, no synchroniser verification. Logical memory model only (not SRAM/DRAM). No CPU, no formal verification, no hierarchy. Trace records every clocked evaluation of a machine (including "stays" events), limited by maxTrace (default 100 000).

## Next
Wait for user approval before any further chunk.
