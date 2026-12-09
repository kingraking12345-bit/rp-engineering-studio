# Handoff after Chunk 09 — Mechanical Motion, Kinematics & Gear Systems

Status: implemented, tested, awaiting user approval. Chunk 10 NOT started.

- Code: `src/motion/*` (types, profiles, gears, engine, timeline, linkage, commands, model, validate); UI `src/components/Motion{Panels,Left,Transport}.tsx`, `src/app/useMotionPlayback.ts`; 'motion' AppView.
- Data: `assembly.motion {drivers, gears, linkages, timeline}`; `Joint.extraLimits`; document format v8 (v7 migrates).
- Units m / deg / s. Pipeline: t → drivers → gear chain → limit clamp → driven joint values → solver → poses.
- Gears: ideal external/internal spur (k = ∓N1/N2 by axis sign), rack-pinion. Linkages: slider-crank, four-bar with analytic check.
- Tests: tsc clean, 369 vitest pass (38 new), build OK, Chromium smoke test OK (see README Chunk 09).
- Limits: kinematic only; no dynamics; no helical/bevel/worm/planetary; four-bar range scan lacks wrap-around; numerical derivatives approximate; gear editing UI only partly hand-tested.
- Next: wait for explicit approval before any Chunk 10 work.
