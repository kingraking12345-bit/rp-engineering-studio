# RP Engineering Studio — Handoff after Chunk 20 (ALU & digital datapath)

Status: implemented, awaiting user inspection/approval. Chunk 21 NOT started.

## Stack / format
React 18, TypeScript strict, Vite 5, vitest 2. Document format 17 → 18 (no data migration). Digital engine version `rp-devent-1.2.0` (older stored results become "outdated"). TRACE_CATS in `src/digital/model.ts` now includes `alu` and `mux`.

## Design decisions
- Bit vector = `Logic[]` (LSB first) to keep X/Z; BigInt only for numeric interpretation. Components expose widths 1/2/4/8/16/32 (64 only in the core, tested, not exposed).
- ALU, adder and `wmux` are `comb` components of the existing engine plus a new optional `observe` hook (`mach.ts` CombObserveArgs/CombObservation; `sim.ts` calls it when an input changed) that emits `alu`/`mux` trace events and diagnostics.
- Carry convention: C = carry of A + ~B + Cin after SUB/SBC/compare (C = 1 → no borrow). Op-codes 0–21 (README table); 22–31 and X/Z → X result + diagnostic.
- Metrics: gate counts measured, depth analytic, events/run time from real simulation — never mixed.

## New code
src/digital/arith/{bitvec,adders,ops,alu,components,examples,inspect}.ts; src/components/DigitalArithPanels.tsx, DigitalArithInfo.tsx.
Changed: digital/{types,library,sim,mach,model,builder}.ts, document/model.ts, components/{DigitalBottom,DigitalPanels}.tsx, README, tests/digital-persistence.test.ts.
Tests: tests/arith-{core,integration,datapath,examples,inspect,perf}.test.ts, helpers arithRef.ts (independent BigInt model), arithHelpers.ts.

## Known limitations
No multiplication/division, no demux, no 64-bit components, no hardware timing, datapath is a part of the Digital workspace (category + examples + tabs), not a separate workspace. First ALU event at t = 0 may show X operands (real transient). No register "read" event (operand values appear in ALU/mux events).

## Next
Wait for user approval before any further chunk.
