# RP Engineering Studio — Handoff after Chunk 22 (five-stage pipeline & hazard management)

Status: implemented, tested, awaiting user inspection/approval. Chunk 23 NOT started.

## What exists
- `src/cpu/pipeline/`: `config.ts` (PipelineConfig + validation), `types.ts` (immutable slots/registers/events/CycleRecord), `hazards.ts` (dependency scan, forwarding selection, fetch decision, PRIORITY_DOC), `stages.ts` (pure IF/ID/EX/MEM stage functions), `engine.ts` (`PipelineCpu`: cycle = capture→compute→resolve→build→commit; run/step/stop/reset; `Ring` trace), `metrics.ts`, `compare.ts` (sequential vs pipelined), `timeline.ts`, `examples.ts` (8 programs).
- `src/cpu/initial.ts` (+ `Cpu.setInitialState`): initial registers / data memory applied on every reset (both models).
- `src/app/useCpu.ts` drives both engines (`drv.cpu` = active model's architectural state so existing panels work); `src/components/PipelinePanels.tsx`; CpuView wiring; CSS `.pipe-*`.
- Document format 20: `cpu.pipeline`, `cpu.initial` (sanitized on load; undoable via `setCpu`).

## Key facts to remember
- Reuses Chunk 21 decode/control/branch/state and Chunk 20 ALU; sequential engine unchanged.
- Register file write-through (WB writes before ID reads). Operands incl. STORE data and flags consumed in EX. Forwarding EX/MEM→EX, MEM/WB→EX. Load-use = 1 stall. Without forwarding 2 stalls back-to-back.
- Branches resolve in EX. Policies: `flush` (default; taken = 2 flushed) / `stall` (2 bubbles per branch). No prediction.
- Default memory model has NO structural hazard (separate ports). `shared` port is an optional modelled option.
- Precise faults via poisoned entries raised at WB; nothing fetched behind HALT; Stop drains.
- cycles = completed + 4 + stalls + 2·taken (default config) — asserted for every example.
- Counter invariant fetched = completed + flushed + faulted + inFlight (tested every cycle).

## Results (real runs, default config: forwarding on, flush, separate memory)
| Example | completed | cycles | CPI | load-use | flushed | forwards | taken |
|---|---|---|---|---|---|---|---|
| 1 independent | 6 | 10 | 1.667 | 0 | 0 | 0 | 0 |
| 2 RAW | 5 | 9 | 1.800 | 0 | 0 | 3 | 0 |
| 3 load-use | 5 | 10 | 2.000 | 1 | 0 | 3 | 0 |
| 4 two operands | 6 | 10 | 1.667 | 0 | 0 | 4 | 0 |
| 5 branch taken | 6 | 12 | 2.000 | 0 | 2 | 3 | 1 |
| 6 not taken | 6 | 10 | 1.667 | 0 | 0 | 3 | 0 |
| 7 loop | 13 | 21 | 1.615 | 0 | 4 | 6 | 2 |
| 8 combined | 50 | 72 | 1.440 | 4 | 14 | 23 | 7 |
All eight match the sequential engine (registers, flags, memory, PC) in 5 configurations.

## Tests (new)
pipeline-core 24, pipeline-hazards 37, pipeline-integration 21 (incl. 400 random programs × 5 configs vs sequential), pipeline-persistence 9, pipeline-perf 1. Format assertions in cpu-/digital-persistence updated 19 → 20; cpu-persistence setup literals now spread `emptyCpu()`.

## Not implemented / limits
Branch prediction, OoO, renaming, speculation, superscalar, caches, interrupts, variable-latency memory, stack/subroutines/shifts (ISA unchanged). STORE data needs EX-time operand (no MEM→MEM bypass). Firefox/Safari/touch untested; browser save/reopen covered by unit tests only.

## Suggested next (needs approval)
Subroutines/stack + shifts and `.data` directives (ISA v2), then a gate-level or cache/memory-hierarchy chunk. Not started.
