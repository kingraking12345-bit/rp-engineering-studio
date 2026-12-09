# RP Engineering Studio — Handoff after Chunk 21 (CPU architecture & execution engine)

Status: implemented, awaiting user inspection/approval. Chunk 22 NOT started.

## Stack / format
React 18, TypeScript strict, Vite 5, vitest 2. Document format 18 → 19 (`cpu` field: assembly source + processor config; older files load with an empty CPU project). New command `setCpu` (undoable). Chunk 18–20 digital engine untouched.

## Design decisions
- RP-16 is an instruction-level model (`src/cpu/`), NOT built from the gate-level event simulator; it reuses the Chunk 20 ALU core through `alu-adapter.ts` (no second ALU).
- `isa.ts` is the single source of truth (encoding, per-instruction control signals, docs, UI). 32-bit words, documented formats, reserved bits must be zero. Absolute branch targets; BLT/BGT signed.
- Staged engine with a latch: state is committed only in MEMORY(store)/WRITEBACK/PCUPDATE; all failing checks precede the first commit ⇒ a fatal error never leaves a half-executed instruction. States: ready/halted/faulted/stopped. Pause = run controller (hook) not stepping between instructions.
- Registers 8/16-bit only; none reserved. Labels implemented; directives/macros not.
- Run controller in `src/app/useCpu.ts` (time-sliced, no artificial delay).

## Files
New: src/cpu/{config,errors,alu-adapter,isa,decode,control,state,asm,machine,examples,setup}.ts; src/app/useCpu.ts; src/components/{CpuView,CpuPanels,CpuDiagram}.tsx; tests/{cpuRef.ts,cpu-core,cpu-examples,cpu-persistence,cpu-perf}.test.ts.
Changed: document/{model,commands,history,migrate}.ts, components/TopBar.tsx, app/App.tsx, styles/components.css, tests/digital-persistence.test.ts (format 19), README.

## Known limitations
No pipeline/timing/interrupts/stack/shifts/mul/div/relative branches/directives/macros; 8/16-bit only; the CPU is not a placed circuit in the Digital workspace; diagram is logical, not a hardware drawing.

## Next
Wait for user approval before any further chunk.
