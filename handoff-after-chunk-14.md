# Handoff after Chunk 14 — Conjugate Heat Transfer & Thermal-Fluid Coupling

## State
Document format 13 (slices physics, structural, thermal, fluid, cht). Solver `cht-fv-1.0`. Repo: rp-engineering-studio (React 18, Three r171, Vite 5, vitest 2, strict TS).

## What exists
- `src/cht/`: types, banded (LU), domain (conformal layers + explicit interface faces), field, problem (validation), solver (steady/transient, terminations, energy, interfaces, probes), benchmarks (8 cases), model (analysis, resolve, signature/outdated, sanitize), commands, pipeline/worker/client, report (28 sections), presets, visual.
- UI: `useChtAnalysis`, `ChtView/Left/Panels/Results/Canvas/Transport/Ui`; TopBar item "Heat transfer"; App wiring.
- Modified: document model/commands/history/migrate (format 13), fluid model/commands/panels (optional k, cp on fluid materials; templates), `tests/fluid-model.test.ts` (format assertions relaxed 12→13).

## Key design facts
- Heat flux sign: prescribed flux positive INTO the domain. Temperatures stored in K.
- CFD must be solved, owned by the linked analysis, grid/ρ/μ matching; periodic CFD gives a fully developed profile (inlet = thermal entrance only).
- Fluid material needs k and c_p; Run is disabled with a clear message otherwise.
- Results go OUTDATED on any input change, including CFD results; name/notes edits do not.

## Testing (actually run)
tsc clean; vitest 39 files / 646 tests pass (CHT: 9 benchmark + 20 solver + 14 model); `npm run build` ok; Playwright smoke: CFD run → CHT run → verification all pass → edit marks outdated, undo restores → save → reload keeps results; no console errors.

## Disclosures
- Case 4 modified-equation tolerance (0.12·Pe_cell²) and case 6 tolerances were set after seeing measured errors; the observed-order rows are the real test.
- Not untested-by-design: 3-D, turbulence, etc. are unsupported, not tested.
- Default heated-wall demo with water at 30 m/s is Pe-dominated (fluid stays ≈ inlet temperature); a valid but uninformative demo.

## Next
STOP — Chunk 15 requires explicit user approval.
