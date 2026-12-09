# RP Engineering Studio — Handoff after Chunk 17 (Semiconductor devices & nonlinear circuit simulation)

Status: implemented, awaiting user inspection/approval. Chunk 18 NOT started.

## Stack / format
React 18, Three r171, Vite 5, vitest 2, strict TS. Document format unchanged (15); new optional fields validated in `sanitizeElectrical`/`resultsSound`.

## New / changed code (src/electrical/)
semi/core.ts (constants, limExp, GMIN, versions), semi/models.ts (diode/BJT/MOSFET + analytic Jacobians), semi/defs.ts (7 library parts), semi/validate.ts, semi/curves.ts (sweeps + one-point Is fit), nonlinear.ts (Newton DC + transient, line search, GMIN/source stepping), solve.ts (dispatcher), mna.ts (exports for reuse; device-aware series/signature; linear solvers refuse semiconductors), checks.ts (3-terminal KCL, device power, solver-tolerance floor), validation.ts, units.ts, types.ts, analysis.ts (staleness incl. device-model version), model.ts, measure.ts, pipeline.ts, builder.ts (6 examples).
UI: ElectricalDevice.tsx (new Device tab), ElectricalCanvas (terminal labels, OP annotation), ElectricalBottom/Panels/Left/View.

## Testing actually executed
- tsc clean; production build OK; vitest 45 files, 784 tests pass (736 pre-existing unchanged + 48 new).
- Chromium smoke (Playwright), 0 console errors: all semiconductor examples solve; measurements/regions; Device tab curves; solver-output convergence; fit helper -> Apply -> "Results outdated" -> rerun "Results current".
- Bugs found by testing and fixed: staleness check rejected nonlinear results; conservation residuals measured against sub-tolerance currents; NPN example sat at the saturation boundary (changed to RB = 470 kΩ); verify-table NMOS tolerance ignored GMIN.
- Perf (measured, one machine): diode+R DC ≈ 2-19 ms; 40-stage diode ladder DC 32 ms (13 Newton its); rectifier 10,000 steps 215 ms.

## NOT tested
- Browser save/reload of a semiconductor project (unit round-trip only); worker cancellation during a long nonlinear transient; PNP/PMOS/LED/Zener curves viewed visually; transient with reactive+diode beyond the RC-diode convergence test; high-voltage/stiff circuits; accuracy vs real parts or SPICE (never claimed).
