# Handoff after Chunk 12 — Thermal Engineering & Heat-Transfer Simulation

Status: implemented, tested, awaiting user approval. Chunk 13 NOT started.

- Code: `src/thermal/*` (types, units, props, element, linsolve, conditions, solver, recovery, expansion, heat, benchmarks, model, commands, analysis, pipeline, worker, client); UI `src/components/Thermal{Left,Panels,Results,Transport,Ui}.tsx`, `src/app/useThermalAnalysis.ts`; 'thermal' AppView; `.th-*` CSS.
- Changed existing: `structural/types.ts` (optional `thermal` on material), `structural/model.ts` (sanitize), `structural/analysis.ts` (geometrySignature accepts Pick), `document/{model,commands,migrate,operations}.ts` (format 11, `setThermal`, prune on delete).
- Data: `doc.thermal {analyses, units}`; format v11 (v10 migrates). Mesh + results stored with signatures; solver `rp-thermal-1.0.0`.
- Method: DC3D4 tets, θ-method (BE / CN), Newton for radiation, RCM+banded Cholesky or Jacobi-PCG; worker with real cancel. Constant isotropic properties only.
- Tests: tsc clean; 29 files / 521 vitest pass (42 new); `npm run build` OK; Chromium smoke OK: steady (Al cube 100 °C face + convection → 89.58–100 °C, matches hand calc), outdated detection after edit, transient playback over stored snapshots, cancel, invalid dt refused, 17/17 verification in UI, save + reload keeps completed result, 0 console errors. No lint script in repo.
- Not tested: other browsers, real GPU, large meshes in browser, mm/kW display end-to-end, radiation/flux/volumetric source via UI (covered by unit tests only), non-box bodies in UI, visual confirmation of flux arrows/indicators beyond a screenshot of contour.
- Limits: no temperature-dependent properties, explicit integration, view factors, contact resistance, thermal stress/coupling, standalone expansion analysis; volumetric sources not drawn in viewport; results not certified.
- Next: wait for explicit approval before any Chunk 13 work.
