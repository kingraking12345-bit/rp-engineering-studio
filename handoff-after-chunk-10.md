# Handoff after Chunk 10 — Physics Simulation & Dynamics Engine

Status: implemented, tested, awaiting user approval. Chunk 11 NOT started.

- Code: `src/physics/*` (types, linalg, inertia, collision, world, scenario, validate, model, recorder, runner, commands, units); UI `src/components/Physics{Left,Panels,Results,Transport}.tsx`, `physicsShared.tsx`, `src/app/usePhysicsSimulation.ts`; 'physics' AppView; vector overlay `SceneController.setVectors`.
- Data: `doc.physics {bodies, loads, environment, config, units}`; document format v9 (v8 migrates). Results are NOT stored in the document (memory + CSV/JSON export).
- SI internally; fixed step with integer counter (frame-rate independent). In-house sequential-impulse solver; RK4 rigid rotation with gyroscopic term; sphere/box/ground exact contacts, other shapes bounding-box (flagged); fixed/revolute/slider/ball joints.
- Tests: tsc clean, 420 vitest pass (51 new), build OK, Chromium smoke tests OK (see README Chunk 10).
- Fixed during verification: a flat cube drop drifted 49 mm sideways because the restitution pass used 4 fixed iterations; it now uses the configured count, contact sweeps alternate direction and a friction relaxation follows restitution (drift 0.0 mm, regression test added).
- Limits: simplified rigid-body model, not validated; no joint limits, cylindrical/planar/distance joints; no CCD/sleeping/rolling friction; Baumgarte joint drift; results not persisted.
- Next: wait for explicit approval before any Chunk 11 work.
