# RP Engineering Studio — Handoff after Chunk 15 (Thermo-mechanical coupling & thermal stress)

Status: implemented, awaiting user inspection/approval. Chunk 16 NOT started.

## Stack / format
React 18, Three r171, Vite 5, vitest 2, strict TS. Document format 13 -> 14 (`doc.thermomech`, migrated by `sanitizeThermoMech`).

## New code (`src/thermomech/`)
types.ts (model, MODE_INFO A–D), calculators.ts (thermal strain, free/uniaxial/triaxial/partial expansion), mapping.ts (identical / coincident / barycentric; no nearest-point fallback), fem.ts (F_th assembly, strain/stress recovery, field catalogue), analysis.ts (create, validate, mesh, solve modes A–D, signatures/staleness, strength comparison, structural import), model.ts (sanitize/prune), commands.ts, benchmarks.ts, pipeline.ts + worker.ts + client.ts (mesh/solve/mapping/verify jobs, real cancel).
UI: app/useThermoMech.ts; components/ThermoMechUi, Left, Panels (Setup/Supports/Loads), Results (Results/Diagnostics), Transport; TopBar view `thermomech`; App.tsx wiring.
Wiring edits: document/model.ts, commands.ts, history.ts, migrate.ts, operations.ts. Chunk 11 solver and Chunk 12 thermal code are unmodified.

## Physics
ε_th = α(T−T_ref); σ = D(ε−ε_th); K u = F_mech + F_th; C3D4, 1-point exact for linear T; tension-positive; SI + kelvin internally. Heating a restrained body => compressive stress.

## Testing actually executed
- tsc clean; production build OK.
- vitest full suite: 41 files, 694 tests pass (48 are thermomech: tests/thermomech-solver.test.ts, thermomech-model.test.ts).
- In-app verification: 9/9 analytical cases pass (errors ≤ 1e-12 % except round-off residual 1.9e-6 Pa vs 1.2 Pa bound).
- Chromium smoke (Playwright): cube -> Thermal stress -> mode A -> steel -> fixed support -> mesh -> solve -> results -> edit ΔT marks outdated -> undo restores -> verification -> save -> reload; 0 console errors.

## NOT tested / limitations
- Browser UI for modes B, C, D and the step player (play/pause/prev/next) not exercised in a browser; core solver for B–D is unit-tested.
- Performance on large meshes (>100k DOF) and cancellation under load untested.
- Editing α / T_ref through the UI is done in Thermal → Materials (Chunk 12), not re-tested here.
- No dedicated bottom panel (Workspace has none); diagnostics are a right-hand tab.
- CHT fluid-region fields not mappable. Linear isotropic constant properties only; one-way coupling; linear tets under-resolve stress concentrations.
- Not a safety certification.

## Next
Wait for the user's explicit approval or change requests. Do not begin Chunk 16.
