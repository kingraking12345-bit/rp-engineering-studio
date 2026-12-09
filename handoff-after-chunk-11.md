# Handoff after Chunk 11 — Structural Engineering & FEA (linear static)

Status: implemented, tested, awaiting user approval. Chunk 12 NOT started.

- Code: `src/structural/*` (types, units, materials, prepare, mesher, meshCheck, element, regions, conditions, sparse, solver, recovery, checks, convergence, benchmarks, model, analysis, commands, pipeline, worker, client, arrows, visual); UI `src/components/Structural{Left,Panels,Results,Transport,Ui}.tsx`, `src/app/useStructuralAnalysis.ts`; 'structural' AppView; `SceneController.setOverlay`.
- Data: `doc.structural {analyses, materials, units}`; document format v10 (v9 migrates, sanitize on load). Meshes and results ARE stored; signatures (geometry / mesh settings / full result config + solver version `rp-fea-1.0.0`) detect outdated state.
- Method: C3D4 linear tets, constant strain; Kuhn background-grid mesher (boxes exact, other shapes staircase); CSR assembly, constraint elimination, RCM + banded Cholesky or Jacobi-PCG; reactions R=Ku-F; worker with real cancel (terminate). Von Mises from full tensor. No new dependencies, CPU only.
- Tests: tsc clean; 27 files / 479 vitest pass (59 new); build OK; Chromium smoke OK. No lint script in repo.
- Measured: patch test exact; hanging bar error 4.0/2.1/1.3 % (h=0.2/0.1/0.05); cantilever vs Timoshenko 51/78/92 % at h=0.5/0.25/0.125 (C3D4 locking, verdict not-converged); PCG = direct to 1e-8.
- Not tested: other browsers, real GPU, ~100k elements in browser, UI creation of symmetry/displacement supports and combinations, mm/kN display end-to-end, visual confirmation of load arrows/support markers, non-box UI analysis.
- Limits: linear static only; no nonlinear/buckling/contact/composites/quadratic elements/local refinement; bodies not tied; results not certified.
- Next: wait for explicit approval before any Chunk 12 work.
