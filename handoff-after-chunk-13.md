# Handoff after Chunk 13 — Fluid Mechanics & CFD Foundations (+ viewport improvements)

Status: implemented, tested, awaiting user approval. Chunk 14 NOT started.

## Viewport improvements (done before Chunk 13)
- New `src/viewport/{interaction,infiniteGrid,gizmo}.ts` (pure state machine + transform math, procedural shader grid, Move/Scale/Rotate gizmos); `SceneController`, `Viewport.tsx` rewritten; `ModeSelector.tsx`; reducer `transformMode`; App wiring (keys 1–4, live preview, one undo step per drag). Mouse never moves the camera (keyboard + buttons: WASD QE arrows IO F Home). Tests: `viewport-interaction` (27), `infinite-grid` (3); Chromium: mouse/wheel camera lock, move/scale/rotate drags with undo/redo/Escape, mode shortcuts, typing guard.
- Not browser-tested: parent-child, assemblies, save/reopen of transformed objects (unit-level only); multi-select transform (primary object only).

## Chunk 13
- Code: `src/fluid/*` (types, calc, grid, pressure, solver, benchmarks, presets, model, commands, visual, pipeline, worker, client); UI `src/components/Fluid{Canvas,Left,Panels,Results,Transport,Ui,View}.tsx`, `src/app/useFluidAnalysis.ts`; 'fluid' AppView; `.fl-*` CSS.
- Changed existing: `document/{model,commands,migrate,history}.ts` (format 12, `setFluid`, coalescing), `TopBar`, `App.tsx`; two thermal tests relaxed from "format 11" to CURRENT_FORMAT_VERSION.
- Solver `mac-projection-1.0`: MAC grid, projection, upwind + explicit viscous, CG/SOR with true residual, periodic/wall/moving wall/symmetry. No inflow/outflow.
- Tests: tsc clean; 36+ files / ~603 vitest pass (fluid: calc 6, benchmarks 4, solver 20, model 14, visual 8); build OK. Browser: cavity run (2067 steps, converged steady, divergence 1e-10), streamlines/vectors, outdated after edit, verification suite 5/5 in UI, save → reload → reopen keeps results (not outdated), no console errors.
- Measured: Poiseuille order 2.000; Taylor–Green order 0.89/0.96; Couette 1e-12; hydrostatic 1e-15. Cavity not compared with literature.
- Not tested: other browsers, grids near the 360 000 limit in the browser, SOR through the UI, moving left/right walls through the UI, probes plot visual check, long runs with frame-budget overflow in the UI (unit-tested).
- Next: wait for explicit approval before any Chunk 14 work.
