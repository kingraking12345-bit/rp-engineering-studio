# RP Engineering Studio — Chunk 12 (thermal engineering & heat-transfer simulation)

React + TypeScript + Vite + Three.js, IndexedDB project storage. Geometry is a pure-TypeScript mesh kernel; sketches use a
numerical constraint solver. This is **not** a full parametric CAD kernel (see Limitations).

## Set up and run
Requires Node.js 18+ (20+ recommended).
1. Unzip the project and open a terminal in the `rp-engineering-studio` folder.
2. `npm install`
3. `npm run dev` → open http://localhost:5173
Other scripts: `npm run typecheck`, `npm test`, `npm run build` (output in `dist/`).

## Using the sketch environment
- Top bar → **Sketch**. In *Sketches* click **+ XY / + XZ / + YZ** to create a sketch on a plane (shown in the badge, status bar and list).
- **Draw**: Select, Point, Line (chains), Polyline (Enter/double-click finish, click first point to close), Rectangle, Circle, Arc (centre, start, end; counter-clockwise), Polygon (side count box).
- View: mouse wheel zoom, middle/right-drag or drag empty space to pan, Fit, +/−, Grid toggle. Snap: grid (step in metres), endpoints, intersections. Cursor shows sketch and world coordinates in metres.
- **Select/move/edit/delete**: click, Shift-click for several, drag points or shapes (constraints re-solve live), Delete key; numeric point X/Y and circle radius in the Sketch panel; visibility checkbox.
- **Constrain** (buttons enable only when the selection fits): coincident, horizontal, vertical, parallel, perpendicular, equal length, equal radius, fixed, tangent (line–circle, circle–circle), concentric.
- **Dimension**: distance, horizontal, vertical, radius, diameter, angle. They are driving: edit the value in the Sketch panel and geometry moves. Rectangle/polygon sides are selectable (`Rectangle side 2`).
- **Check** tab: validation report (errors vs warnings) and degrees of freedom.
- **Features** tab: Extrude (distance, direction normal/reverse/symmetric) and Revolve (angle ≤ 360°, sketch horizontal/vertical axis) create a linked 3D object in the scene. History lists Sketch 001, Extrusion 001, … with editable parameters; edits rebuild the mesh.
- Units: metres and degrees. Plane axes: XY (u=X, v=Y, n=+Z), XZ (u=X, v=−Z, n=+Y), YZ (u=Y, v=Z, n=+X).

## Architecture
- `src/sketch/` — `types` (data model), `solver` (constraint solver), `edit` (entity creation, moves, constraints, dimensions), `profile` (loop detection, nesting, triangulation), `validate`, `snap`, `view` (view math + hit testing), `sanitize` (safe loading).
- `src/features/` — `types` (Feature/timeline), `build` (extrude/revolve → closed meshes).
- `src/document/design.ts` — design commands: sketches/features/timeline edits that regenerate dependent geometry in **one undoable command** (`design` command, coalesced for typing).
- Document format **v4** adds `sketches`, `features`, `timeline`; v1–v3 projects migrate on open. Feature → sketch (`sketchId`) and feature → object (`objectId`) references are stored.
- UI: `SketchEditor`, `SketchCanvas` (SVG), `SketchToolbar`, `SketchPanels`, `FeaturesPanel`; Features tab also in the Workspace dock.

## Constraint solver (what it is)
Every constraint/dimension and implicit rule (rectangle axis-aligned, regular polygon, arc radius) becomes residual equations; damped Gauss–Newton (Levenberg–Marquardt) with a numerical Jacobian solves them (tolerance 1e-12 m). DOF = unknowns − numerical Jacobian rank. Edits that cannot be satisfied are rejected and the sketch is unchanged.
Limits: finds one solution near the current geometry (not necessarily the one intended when several exist, e.g. flipped shapes); no symbolic over-constraint proof — conflicts show as "cannot be satisfied"; hundreds, not thousands, of unknowns; tangent is not point-on-curve tangency of arcs' end points.

## Features
Extrusion and revolution produce **tessellated closed meshes** (curves every ≤5°); results are verified closed, consistently oriented, positive volume. Holes (nested loops) are supported; revolve needs the profile on one side of the axis. Not available (needs a B-rep kernel): sketch-on-face, booleans, fillets/chamfers on features, true curved surfaces, feature references to faces/edges, reordering/inserting history steps, features depending on other features.
If a sketch edit makes the profile invalid, the feature records the error and keeps its last good mesh. Deleting a sketch orphans its features (kept, no longer updating). Regeneration replaces manual mesh operations applied to the generated object; the object's position/rotation/scale are kept.

## Testing status (honest)
Executed here (compiled with a local TypeScript and a minimal vitest-compatible shim): sketch 42, design 15, geometry 34, document 22, workflow 4, modelling 20 — all passing. Key checks: exact extrusion volumes/areas, revolve volumes vs. polygon-ring formulas, solver for every constraint and dimension kind, DOF counting, invalid/open/self-intersecting profiles, undo/redo, JSON save/reload, v3→v4 migration, damaged-data repair.
UI code was only type-checked against **loose stub typings**. **Not run here (no network for npm):** real `npm install`, real `tsc`, `vite build`, the dev server, the browser (SVG canvas, mouse interaction, Three.js rendering), IndexedDB, React UI, console errors. Please run the commands above and report anything that breaks.

## Chunk 06 — Solid modelling engine

**Kernel:** `manifold-3d` (Apache-2.0, WebAssembly). It is a *mesh* kernel: Boolean results of valid solids are guaranteed manifold, but there is no B-rep and no analytic curved surfaces. Results are triangle meshes stored in 32-bit precision (~1e-7 relative); the UI labels derived numbers "≈ approx.". Wrapped in `src/solid/kernel.ts` with input validation (closed, manifold, positive volume, finite, triangle limit) and output verification. Browser loading: `src/solid/kernelBrowser.ts`.

**Implemented:** union / difference / intersection; chamfer and fillet (convex straight edges; the fillet is a polygonal arc with N segments); shell and hollow (convex solids, optional open faces); face extrude (positive adds, negative cuts); mirror (world plane or selected face, optionally combined); linear pattern; circular pattern (≤ 64 instances); linked copy; face / edge / vertex picking with highlight and info; object, axis, face-to-face and face-to-direction alignment; distribute; rest on ground; editable pivot (geometry-preserving); inspection (bounds, area, volume, centre of mass, face/edge/vertex counts, watertight, manifold, shells, genus).

**Not supported (reported as errors, never faked):** concave-edge fillet/chamfer, shell of non-convex solids, variable-radius fillet, vertex blends, edge extrusion (an extruded edge is a surface), analytic curved faces, B-rep.

**Feature history:** solid features are derived. Their output object is locked; edit parameters in *Features*, edit an input, or *Detach*. Any edit recomputes dependents in history order inside the same undo step. A failed rebuild keeps the last good mesh, records the error and flags downstream features; they recover automatically when the cause is fixed. Faces/edges are referenced geometrically (point + normal / end points) and re-resolved after regeneration, with a clear failure if they cannot be matched.

**Document format v5:** adds `pivot` per object and the solid feature types. v4 files open unchanged (pivot defaults to the origin).

**Testing:** `npm test` (236 tests, including analytic checks: union/difference/intersection volumes, chamfer ½c²L, hollow-box volume, genus of a cylinder hole, centroids, pivot invariance, recompute chains, save/reload, v4→v5). Browser smoke tests were run in headless Chromium (software WebGL): kernel load, Union via UI, face and edge picking, chamfer, pivot, axis alignment. Not tested: real GPU, Firefox/Safari, large meshes, mobile.

## Chunk 07 — Mechanical components & engineering parts library

**What it is:** 39 parametric, *visual-geometry* components (closed, manifold meshes) in 8 categories, a searchable Library view, a stand-alone 3D preview, insertion into the active scene as ordinary project objects, later parameter editing, and user-made components. It is **not** a certified or manufacturer parts catalogue.

**Categories / components:** Fasteners (hex bolt, screw, hex nut, washer, stud, dowel pin, clevis pin) · Bearings (ball, roller, thrust, bushing) · Gears (spur, helical, bevel, worm, worm wheel, rack) · Shafts & transmission (stepped shaft, sleeve & flange couplings, grooved pulley, flat belt, parallel key) · Springs (compression, extension, torsion) · Structures (plate, L-bracket, box frame, slotted rail, mounting block, flanged block) · Motion (hinge, slider, linear guide, rotational joint) · Motors (DC, servo, stepper — external-shape representations).

**Architecture (`src/library/`):**
- `types.ts` — `ComponentDef` is data: id, name, category/type, description, generator key, typed parameters (number/integer/enum/boolean, units, ranges, `when` visibility), presets (each states its basis), default material, version, source/licence + "what this is not" note, keywords, optional custom payload.
- `generators/*` + `build.ts` — a registry of generators (`check` for parameter *combinations*, `build` in mm with axis +Y/base at y=0, `info` for derived values labelled exact/nominal/approx). Pipeline: resolve & validate every visible parameter → generator check → build → convert to metres → finite/non-empty/triangle-limit checks. Failures return a clear message; nothing partial is produced.
- `kit.ts` — geometry kit (extruded profiles with holes/twist/taper, lathe, circle sweep, radial field) that emits closed edge-manifold meshes; `gearMath.ts` — involute maths.
- `materials.ts` — 12 **appearance-only** materials (colour/metalness/roughness). No density, strength or other engineering property exists anywhere in the model.
- `instances.ts` — `insertComponentCommand`, `updateInstanceCommand`, `detachComponentCommand`, `instanceStatus` (ok / missing / update-available / newer-than-library). Each is one undo step.
- `search.ts` — text (multi-term AND), category/type, numeric parameter filter, sort (name/category/recent/favourites), favourites, recents (max 12).
- `custom.ts` / `store.ts` / `useLibrary.ts` — save an object as a custom component (primitives stay parametric; meshes baked with a uniform-scale parameter), version bump on overwrite, JSON export/import (never downgrades), IndexedDB `library` store (DB v2; `projects` store untouched) with an in-memory fallback.
- UI: `LibraryView` (category navigation, search/sort/filters, cards with ★ favourite, details), `ComponentPreview`/`PreviewScene` (own renderer; drag-rotate, wheel-zoom, bounding box in mm), `ParamEditor`, `ComponentPanel` (workspace dock "Component" tab: material, edit parameters, detach, save to library).

**Document format v6:** objects gain an optional `component` link `{componentId, version, params}`; v5 documents open unchanged. The geometry is stored on the object, so a project always renders and opens even if a component is missing; a missing component is reported and the object keeps its geometry (parameters then cannot be edited until the component is imported or the object is detached). Hand-editing the geometry of an instance (any modelling tool) detaches the link, because the parameters would be stale. Projects never embed the library; custom components are shared across projects through the library store.

**Parameter validation:** every visible parameter is type-, integer- and range-checked; hidden parameters are ignored; generator checks reject impossible combinations with a specific message (e.g. bore through the root circle, non-existent ISO coarse pitch for a diameter, thread longer than shank, pointed gear teeth, free length shorter than closed-coil height, spring index < 2, ball count that does not fit, pilot overlapping mounting holes, slider carriage leaving the rail, belt pulleys overlapping, keyway deeper than the hub).

**Engineering definitions used:** involute spur gear (r = m·z/2, rb = r·cosα, ra = r+m, rf = r−1.25m, tooth half-thickness ψ(ρ) = π/2z + invα − inv(acos(rb/ρ)); tip thickness judged as a length); worm lead = starts·π·m and lead angle = atan(lead/(π·d)); belt length L = 2√(C²−(R1−R2)²) + R1(π+2φ) + R2(π−2φ), φ = asin((R1−R2)/C); spring index C = D/d, compression pitch from free length; ISO 261 coarse pitch table; cosmetic threads use the ISO 68-1 basic profile d2 = d−0.6495P, d1 = d−1.0825P (no helix).

**Limitations (read these):**
- Visual/dimensional geometry only. No torque, load, life, spring-rate, stress, fit, tolerance or thermal data is calculated or implied. Presets cite their basis (ISO 15 boundary dimensions for bearings 608/6000/6200–6205; NEMA 14/17/23 frame dimensions); everything else (head and nut proportions, body lengths, motor internals) is generic and says so in the component note.
- Gears: standard full-depth, no profile shift, backlash, root fillet or tooth tolerance; no undercut modelling (a warning is shown for low tooth counts). Bevel/worm are layout representations, not meshing-verified pairs.
- Threads are cosmetic (no helix). Springs are helical sweeps without rate/limit calculations. Multi-part components (bearings, joints, sliders) are merged touching/interleaved closed shells, not an assembly with constraints (assembly is a later chunk).
- Motors are external-shape representations; manufacturer datasheets rule.
- Custom meshes can only be scaled uniformly; custom components carry no verification.
- Preview uses the browser's WebGL; the preview is separate from the project until Insert.

**Testing (what was actually run):** `npx tsc --noEmit` clean; `npm test` (see the completion report for counts) including: every built-in builds from defaults into a closed edge-manifold positive-volume mesh resting on y=0; catalogue/metadata integrity; presets build; analytic checks (spur pitch/outside/root diameters and bounding radius, tooth volume against the pitch annulus, tip thickness vs the analytic involute value, bevel cone distance, worm lead/lead angle, belt length, spring pitch/size, bolt pitch diameter); invalid parameter combinations; insert/edit/detach/undo/redo; save → reload; missing and outdated components; search/filter/favourites/recents; custom save, overwrite, export/import, reuse in another project. Headless-Chromium smoke tests (software WebGL): browsing all 8 categories with every component previewing, search, parameter filter, favourites, configure + insert, edit parameters from the Component tab with undo/redo, invalid-parameter message, material change, save as custom, project save/reload, custom reuse in a new project after page reload, W/A/S/D + I/O still working, no console errors. Not tested: real GPU, Firefox/Safari, touch devices, very large imports.

**Run:** `npm install`, `npm run dev` → open **Library** in the top bar. `npm test`, `npm run build`.

**Also in this chunk:** W/A/S/D move the camera on the ground plane and I / O zoom in/out (ignored while typing); a **Frame** button fits the selection/scene in view; the camera's near plane and minimum zoom distance were reduced so millimetre-scale parts can be inspected.

## Chunk 08 — Mechanical assembly & joint engineering

Open the **Assembly** view in the top bar. It reuses the 3D viewport; the left column holds the assembly tree, components, joints and library insertion; the right dock has Joints · DOF · Explode · Animate · Check · Inspect.

**Architecture (`src/assembly/`, pure logic, no React):**
- `types.ts` — data model (below). `math.ts` — vectors/quaternions/rotation matrices. `kinematics.ts` — body pose, joint frames, residual equations. `solver.ts` — constraint solver and DOF analysis. `bodies.ts` — builds solver input from a document (pins grounded parts), turns solved poses into undoable move commands. `commands.ts` — every edit (create/rename/delete/nest assemblies, add/remove/duplicate/insert members, ground, joints, exploded views, animations). `explode.ts`, `animation.ts` (display-only), `interference.ts`, `inspect.ts`, `refs.ts` (reference geometry), `sanitize.ts` (repair on load), `meshes.ts`, `model.ts`.
- UI: `AssemblyLeft.tsx`, `AssemblyPanels.tsx`, `assemblyShared.ts`; wiring in `App.tsx`. Exploded/animated poses are substituted for rendering only (`displayObjects`) — never written to objects; dragging is blocked while they are shown.

**Assembly data model (`doc.assemblies`, format v7; v6 projects open with `[]`):**
`Assembly {id, name, sceneId, parentId|null (nesting), members: objectId[], grounded: objectId[], joints: Joint[], exploded: ExplodedView[], animations: AnimationConfig[]}`.
`Joint {id, name, type, aId, bId, originA/axisA, originB/axisB (component-local), refA/refB (labels), values[], distance, driven, limit|null, enabled}`.
`ExplodedView {id, name, mode radial|axis, axis, factor, overrides{objectId→offset}}`. `AnimationConfig {id, name, durationSec, tracks[{jointId, channel, kind oscillate|ramp, min, max}]}`.
Components are ordinary scene objects (library-linked ones keep their `component` link, so instances reference the library definition and do not copy library data). An object may belong to one assembly; members must be scene-root objects of the assembly's scene. Deleting objects/scenes prunes assemblies and joints in the same undo step. Unknown/damaged assembly data is repaired on load (reported), never fatal.

**Joints (7 types).** Each joint has a frame on each body (origin + axis; x = perpendicular, y = z×x). In the zero state the frames coincide.
| Type | Residual equations (rigid-body, each scaled by a characteristic length) | Alone leaves |
|---|---|---|
| Fixed | origins coincide, z and x axes align (9 rows, rank 6) | 0 DOF |
| Revolute | origins coincide, z axes align; drive: twist angle = value | 1 (rotation) |
| Slider | z axes align, lateral offset = 0, twist = 0; drive: axial offset = value | 1 (translation) |
| Cylindrical | z axes align, lateral offset = 0; drive: axial offset, twist | 2 |
| Ball | origins coincide; drive: relative rotation (XYZ Euler) | 3 |
| Planar | z axes align, axial offset = 0; drive: u, v offsets, twist | 3 |
| Distance | \|originB − originA\| = distance | 5 |
Joints really move components: creating/editing one solves the assembly and the result is applied as a single undoable command together with the data change.

**Solver and its limits.** Rigid bodies (position + unit quaternion). Levenberg–Marquardt on all joint residuals with a central-difference Jacobian, exponential-map rotation updates, deterministic restarts; solution accepted only if the residual ≤ 1e-9 (a joint counts as satisfied at ≤ 1e-6). Grounded parts, solid-feature-generated parts and one anchor per floating group are held fixed; "A" of a joint is the anchor when nothing is grounded. Only a converged solution is applied — otherwise the joint is stored, **no component moves**, and the notice/DOF tab says which joints are unsatisfied. Limits: ≤ 40 free bodies; no friction, clearance, compliance, loads or time; joint limits clamp the first drive value but are not unilateral constraints in the DOF count; a non-convergence can mean conflicting constraints *or* a bad starting pose / a locked linkage, and the solver cannot always tell which; scaled parts are warned about (joint points use scale, axes do not). Reference geometry = object origin, pivot, bounding-box centre, six bounding-box face centres with normals (not B-rep face picks).

**Degrees of freedom.** Computed from the numerical rank of the constraint Jacobian at the current pose (eigen-decomposition of JᵀJ, relative threshold): per body (grounded / fully / partially / unconstrained), per connected group (a group without ground reports internal DOF relative to its first body, +6 rigid motion), and total. It is *instantaneous* (first-order) mobility; redundant-but-consistent constraints do not count twice; conflicts show as unsatisfied joints, not as a negative DOF. Nothing is estimated — the numbers are the rank.

**Exploded views.** Radial (away from the assembly centre) or along an axis, a separation factor (× assembly size) and per-component overrides; several views saved per assembly; Reset sets factor 0 and clears overrides. Display-only.

**Animation.** Sweeps joint drive values (oscillate or ramp) over the cycle time; each frame is re-solved and shown. Play / pause / reset / speed 0.25–4× / timeline scrub. It is a **kinematic visualisation**, not a dynamic simulation: no mass, force, inertia, contact or real-time fidelity. Real positions are unchanged; any edit to the document stops the animation.

**Interference check.** Static, geometric, on the actual meshes at the current positions: bounding-box broad phase; properly crossing triangle pairs = *interference*; closed mesh inside another (or triangle centroids strictly inside, for volume overlap with coplanar faces) = *contained / interference*; touching or coplanar faces = *contact*, not interference; minimum vertex-to-triangle distance < threshold = *clearance* warning. **Not** dynamic collision detection: no motion, time of impact, penetration depth, force or contact response. Edge–edge closest approach is not evaluated, so clearance may be slightly overestimated; open meshes cannot be tested for containment; a work cap marks a pair "incomplete". Pairs joined by a joint are labelled because some contact is expected there. Tessellated meshes approximate the true shape.

**Testing (what was actually run):** `npx tsc --noEmit` clean; `npm test` — 331 tests, including 22 solver tests (math; each joint type satisfied; two-link arm vs the analytic tip; limits; conflict detection; per-joint DOF 0/1/1/2/3/3/5; free body 6; serial chain; closed planar four-bar closes with 1 DOF) and 26 system tests (create/rename/delete/nest assemblies, cycle prevention, membership rules, library instance duplication, delete-with-undo, fixed/revolute/slider/distance joints moving real components, grounded-part protection, one-step undo, conflicts, DOF through the API, exploded views leave positions byte-identical, animation vs analytic hinge angle, interference classification incl. crossing / containment / touching / clearance / bolt-in-hole, save→JSON→reload, v6→v7 migration, damaged data repair, reference snapping). Headless-Chromium (software WebGL) smoke test of the Assembly view: create assembly, insert plate + 2 gears from the library, ground, revolute joint + angle drive, slider joint + offset, DOF table, exploded view and back to assembled, animation play/pause/stop with timeline advancing, interference run, assembly inspection, grounded-part note in Properties, save → reload → reopen with assembly/joints/DOF intact, W/A/S/D + I/O keys, no console errors. Not tested: real GPU, Firefox/Safari, touch, assemblies near the 40-body solver cap, long-running animation soak, very large meshes in the interference check.

**Run:** `npm install`, `npm run dev` → **Assembly** in the top bar. `npm test`, `npm run build`.

## Chunk 09 — Mechanical motion, kinematics & gear systems

**Scope: kinematics only.** Positions, velocities and accelerations are computed from prescribed motion and the joint constraints. There are no masses, forces, inertia, friction, contact, backlash or real-time dynamics, and nothing here validates a mechanism physically.

### Structure (`src/motion/`)
`types.ts` data model · `profiles.ts` closed-form motion profiles · `gears.ts` gear relations · `engine.ts` planning + evaluation at time t · `timeline.ts` deterministic playback state machine · `linkage.ts` analytic slider-crank / four-bar · `commands.ts` undoable edits and linkage templates · `model.ts` sanitising/pruning · `validate.ts` diagnostics. UI: `MotionPanels.tsx`, `MotionLeft.tsx`, `MotionTransport.tsx`, `app/useMotionPlayback.ts`. Motion is stored per assembly (`assembly.motion`); document format v8 (v7 files migrate with empty motion).

### Pipeline
t → drivers (profile s, v, a exactly) → gear chain (dependency order) → joint limit clamp (value held, v = a = 0 and flagged) → joint values pinned (`driven`) → continuation substeps (≤ 5° / 5 % of scale) → Chunk 08 solver → poses. Time is the only state, so results are independent of frame rate (tested: direct, sequential, 30 fps and 60 fps evaluation agree).

### Equations and units
Metres, degrees, seconds. Profiles: constant velocity s = s₀ + vt; constant acceleration s = s₀ + vt + ½at²; trapezoid (accel fraction f, v_max = Δ/(D − fD)); periodic s = c + A·sin(2πt/T + φ); user curve (linear or cosine-smoothed).
Gears (ideal): follower − ref = k·(leader − ref). External spur k = −s·N₁/N₂, internal k = +s·N₁/N₂, s = sign(u₁·u₂) of shaft axes (non-parallel axes → undefined, reported). Rack and pinion: r = m·N/2000 m, Δx = dir·r·Δθ[rad].
Slider-crank: x = r cosθ + √(l² − (r sinθ − e)²). Four-bar: circle-intersection closure, branch selectable, Grashof classification.

### Measurements
Driven channels: exact position, velocity, acceleration (instantaneous) and mean velocity 0→t (averaged). Any channel: finite-difference velocity/acceleration of solved poses, labelled approximate.

### Limitations
Kinematic only. Gears: external/internal spur and rack-pinion only; helical, bevel, worm, planetary unsupported. Linkages with analytic verification: slider-crank and four-bar only (other mechanisms can be built from joints and driven, without closed-form check). `fourBarInputRange` scans −180…180° and does not handle wrap-around ranges. Numerical derivatives are approximations limited by solver tolerance. Playback step is capped at 0.25 s of wall clock per frame. Ball joints cannot be driven. Interference check (Chunk 08) is static, not dynamic collision. Motion preview is display-only until "Apply pose to model".

### Testing (executed)
`npx tsc --noEmit` clean; `npx vitest run`: 19 files, 369 tests pass (38 new in `tests/motion-core.test.ts`, `tests/motion-linkage.test.ts`); `npm run build` succeeds. Headless-browser smoke test (Chromium): created slider-crank, Start/Pause/Resume/scrub (θ = 90° at t = 1.5 s at 60°/s, analytic slider x = 0.141421 m), Measure, Diagnostics sweep (121 frames solved), limit warning, gear relation creation, Apply pose, Save and reopen with drivers/gears/limit persisted; no console errors. Gear UI editing (changing teeth, reading from components) was verified by unit tests of the logic, not exercised by hand in the browser.

Run: `npm install`, `npm run dev` (or `npm run build && npx vite preview`), `npx vitest run`.


## Chunk 10 — Physics simulation & dynamics engine

**Scope: a simplified rigid-body simulation.** It is not a validated engineering solver, not finite-element analysis, and a run without warnings does not show that a real design is strong, stable or safe. Real products need professional review and physical testing.

### Structure (`src/physics/`)
`types.ts` data model + limits · `linalg.ts` 3×3 maths · `inertia.ts` mass properties (closed form, exact polyhedral integral, admissibility checks) · `collision.ts` sphere / box / ground-plane contact generation · `world.ts` the solver (`PhysicsWorld`) · `scenario.ts` document → world, diagnostics · `validate.ts` · `model.ts` sanitising/pruning on load · `recorder.ts` measurements, CSV/JSON · `runner.ts` run state machine · `commands.ts` undoable edits · `units.ts` display units. UI: `PhysicsLeft/Panels/Results/Transport.tsx`, `components/physicsShared.tsx`, `app/usePhysicsSimulation.ts`, vector overlay in `viewport/SceneController.ts`. Setup is stored in `doc.physics` (document format v9; v8 files open with an empty setup). **Results are never stored in the document.** The solver is written in-house (no engine dependency) so every equation can be inspected and tested against an analytic answer.

### Conventions and units
Right-handed, Y up, SI internally (m, kg, s, N, N·m, J, rad); quaternion [w,x,y,z]; object rotations stay in degrees (Euler XYZ). Display units (length, angle, force, mass) only change what is typed and shown. Inertia is about the centre of mass in the object's axes.

### Equations and method
Translation F = m·a (gravity m·g at the CoM, loads sampled at the step midpoint). Rotation Euler's equations I·α + ω × (I·ω) = τ, integrated by RK4 with the full gyroscopic term; an off-centre force F at point r adds τ = r × F. Fixed step h, integer step counter (time = n·h), so the state is independent of display frame rate. Contacts: sequential impulses with accumulated impulses, Coulomb friction cone (μ = √(μ₁μ₂)), restitution e = max(e₁,e₂) applied from the pre-impact normal velocity above a threshold, speculative contacts, position correction (slop 0.5 mm). Joints (fixed, revolute, slider, ball) are solved as constraint blocks with Baumgarte stabilisation. Energy: KE = ½mv² + ½ωᵀIω, PE = −m g·x, work of applied loads by virtual work; balance E − E₀ − W.

### Collision
Exact primitives: sphere, box (SAT with face clipping), infinite ground plane. Every other shape falls back to its bounding box and is flagged `collision-approximated`. This is approximate contact for simple shapes, not exact interference of arbitrary CAD solids.

### Measurements
Each quantity is labelled instantaneous, mean over the last step (Δv/Δt, impulse/Δt) or accumulated. Nothing the solver cannot calculate is shown.

### Limitations
Rigid bodies only; no deformation, stress or fatigue. First-order accuracy for constrained bodies (energy is not conserved with contacts, which is expected). Collision shapes limited as above; no continuous collision beyond speculative contacts, no sleeping, one friction coefficient (static = kinetic), no rolling friction. Joint limits are not enforced; cylindrical, planar and distance joints are ignored with a diagnostic. Baumgarte drift on joints (reported when over tolerance). Solver iterations below about 10 can leave millimetre-scale drift after a bounce. Results live in memory and in CSV/JSON exports only.

### Testing (executed)
`npx tsc --noEmit` clean; `npx vitest run`: 22 files, 420 tests pass (51 new in `tests/physics-dynamics.test.ts`, `physics-joints.test.ts`, `physics-system.test.ts`); `npm run build` succeeds. Analytic comparisons: free fall (exact), Moon/directional gravity, F = ma and pulse impulse, constant torque, r × F torque, torque-free asymmetric spin (L and KE conserved), bitwise reproducibility, restitution e²h, inelastic rest, resting reaction = mg, two-sphere collisions with momentum conserved, friction stick/slide a = g(sinθ − μcosθ) within 3 %, stacking, pendulum period within 1 %, fixed/slider/ball joints. Chromium smoke tests: add body, edit properties (invalid mass refused), add force/torque, Moon gravity and cm units, Start/Pause/Step/Resume/Stop/Reset, Run to end (resting height 0.49975 m for a 1 m cube on the ground), graph, CSV export (302 rows), Apply final state + Undo, Save/reload; no console errors. Not hand-tested in the browser: slider/ball joint set-up through the UI (covered by unit tests) and the Velocity arrows.

Run: `npm install`, `npm run dev` (or `npm run build && npx vite preview`), `npx vitest run`.

## Chunk 11 — Structural engineering & finite element analysis (FEA)

**Scope: linear static structural analysis, [K]{u} = {F}**, small displacements, linear elastic isotropic material. It is a numerical simulation tool that has been verified against analytical solutions (see Testing). It is **not** certified, not professionally validated, and a completed solve does **not** show that a real part is strong, stiff or safe. Real products need verified material data, mesh-convergence studies, physical testing and review by a qualified engineer.

### 1. Architecture (`src/structural/`)
`types.ts` data model, limits, constants · `units.ts` unit tables (a unit is **required** on entered quantities) · `materials.ts` material model, validation, educational library · `prepare.ts` geometry preparation (read-only) · `mesher.ts` + `meshCheck.ts` tetrahedral mesh, quality report, validation · `regions.ts` position-based node/face selection · `conditions.ts` supports, loads, rigid-body-mode detection · `element.ts` C3D4 formulation · `sparse.ts` CSR assembly · `solver.ts` direct/iterative solve + diagnostics · `recovery.ts` strain/stress · `checks.ts` numerical acceptance checks · `convergence.ts` refinement assessment · `benchmarks.ts` verification problems · `analysis.ts` orchestration, signatures, staleness, derived fields · `model.ts` load/prune · `commands.ts` undoable edits · `pipeline.ts` + `worker.ts` + `client.ts` background jobs · `visual.ts` + `arrows.ts` viewport overlay. UI: `components/Structural{Left,Panels,Results,Transport,Ui}.tsx`, `app/useStructuralAnalysis.ts`, the `Structural` view in `TopBar`/`App`, `SceneController.setOverlay`. No new npm dependency (the FE core is in-house, like the physics engine).

### 2. Data model and project format
`doc.structural = { analyses[], materials[], units }`, **document format v10** (v9 and older load with an empty setup — migration in `migrate.ts`). A `StructuralAnalysis` holds id, name, type `linear-static`, source project/scene, status, status message, timestamps, solver version, bodies (object + material + optional element size), mesh and solver settings, supports, load cases, combinations, the **mesh** and the **results**. Stored meshes/results are re-validated on load; anything inconsistent is discarded with a message and the status falls back to what is still true (Completed → Ready → Draft). A status of Preparing/Meshing/Solving found in a file means the run was interrupted → **Failed** ("Interrupted …"). Deleting an object or scene prunes dependent bodies/supports/loads and discards mesh/results in the same undo step.

### 3. Status model
Draft · Preparing · Meshing · Ready · Solving · Completed · Failed · Cancelled. Completed is written only together with stored results of a finished solve. Preparing/Meshing/Solving are live states of the running job. **Outdated** (shown in brackets) is derived, never stored: a mesh carries a signature of geometry + mesh settings, results carry a signature of geometry, materials, supports, loads and solver settings + solver version. If the signature differs, results are not drawn and a solve is refused until the mesh is regenerated.

### 4. Materials
Linear isotropic: σ = Dε, λ = Eν/((1+ν)(1−2ν)), G = E/(2(1+ν)). Validation: E > 0 (and ≤ 5·10¹² Pa), −1 < ν < 0.5, ρ ≥ 0, strengths > 0, G (if given) must agree with E and ν within 1 %, a unit is required for every dimensional value, non-user data must state a source. **Nothing is silently corrected** — invalid input is refused with the reason, and invalid stored materials are dropped with a message. The built-in list (9 entries) is **example educational data** (typical published values, rounded, labelled as such, not certified); there are no composites (anisotropic). Yield/ultimate strengths are shown for judgement only — the solver never yields.

### 5. Geometry preparation
Per body: scale/rotation/pivot are applied; the surface is welded and checked. Errors: missing/child/other-scene object, planes (no volume), zero scale, open or non-manifold surface, inverted or zero volume, too many triangles. Warnings: degenerate/sliver triangles, thin bodies, disconnected pieces, overlapping or identical bodies. The document is never modified.

### 6. Meshing
C3D4 linear tetrahedra from a background grid split into 6 tetrahedra per cell (Kuhn split, conforming, no hanging nodes). **Boxes are meshed exactly** (exact volume and flat faces). **Other closed solids use a staircase approximation** (a tetrahedron is kept if its centroid is inside the surface); the volume difference is measured and reported. Settings: global size, min/max, tolerance, quality warning, max elements, per-body size. Report: nodes, elements, boundary faces, volume vs geometry, quality (mean ratio 12(3V)^{2/3}/Σl², min/mean/max/histogram, poor count), edge lengths, components, duplicate/unused nodes, degenerate/inverted elements, invalid references. Display: solid / wireframe / edges / nodes in the viewport. Bodies are meshed separately and are **not tied** together.

### 7. Supports and loads
Regions are chosen by position (body face in the body's own axes, world plane, box, nearest node, whole body) so they survive re-meshing. Supports: fixed, prescribed displacement (any components), symmetry (only on a plane/face normal to its axis — refused otherwise). Validation: empty/invalid regions, conflicting values, rigid-body modes (the six rigid motions evaluated on the constrained DOFs per connected piece; rank < 6 → refused **before** solving, with the free motion named), over-constraint warning. Loads (consistent nodal forces): total force on a face (uniform traction F/A) or at a node, surface traction, pressure (positive = into the body), gravity ρ·g·V/4 per node, in global or an object's axes. Load cases and combinations (linear superposition; flagged when prescribed non-zero displacements make it affine). Loads/supports are drawn in the viewport (arrow length is scaled for visibility; the panel shows the real totals).

### 8. Solver
Sparse CSR stiffness, constrained DOFs eliminated: K_ff u_f = F_f − K_fc u_c. **Direct**: reverse Cuthill–McKee ordering + banded Cholesky; **iterative**: Jacobi-preconditioned CG; automatic selection by memory/flop budget. Reactions R = Ku − F. Runs in a **Web Worker** with real progress; **Cancel terminates the worker** (nothing partial is kept). Failures (singular matrix, non-convergence, non-finite values, size limits) return an error — no values are ever substituted. CPU only; no GPU acceleration is claimed.

### 9. Results
Displacement (x, y, z, magnitude), strain (6 components + equivalent), stress (6 components, principal, **von Mises computed only from the complete tensor**), strain energy, reaction forces per support and total, equilibrium/residual/energy checks (documented limit 10⁻⁶). Element values are constant per tetrahedron; nodal contour values are volume-weighted averages (labelled). Visualisation: contour with a legend showing the real min/max (auto or manual range), deformed shape with a labelled amplification factor (auto = largest displacement drawn as 10 % of model size, or custom, 1 = true scale), the undeformed outline kept as a grey ghost, the location of the maximum.

### 10. Verification vs validation
`Checks` tab: model issues (errors block solving), **mesh-convergence study** of your own model (3 levels; a quantity is "converged" only if monotone and the last change < 2 % (5 % for stress); Richardson estimate and observed order reported), and the **solver verification suite** (patch test, hanging bar, cantilever + refinement), executed in the worker on demand. Verification shows the equations are solved correctly; it does not validate that a model represents reality.

### 11. Limitations
Linear static, small displacement, isotropic linear elasticity only; no contact, bolts/welds, buckling, fatigue, plasticity, thermal or dynamic effects; stresses are not compared with allowables. Linear tetrahedra over-stiffen bending and nearly incompressible materials (ν → 0.5): fine meshes and convergence checks are needed (measured: see Testing). Non-box shapes use a staircase surface. Peak stresses at singularities (sharp re-entrant corners, point loads, supports) are mesh-dependent. Separate bodies are not connected. The maximum model is limited by memory (default 100 000 elements / 300 000 DOF). Supports and loads can only be inspected in the viewport once a mesh exists. The undo history keeps stored meshes/results by reference (a long history of large runs uses memory). No linter is configured in this repository (the strict TypeScript compiler with noUnused* is the static check).

### 12. Testing (executed)
`npx tsc --noEmit` clean; `npm run build` succeeds; `npx vitest run`: 27 files, 479 tests pass (59 new in `tests/structural-prep|mesh|solver|integration|pipeline.test.ts`). Analytical comparisons through the real mesher/solver: uniaxial **patch test exact to round-off** (u, σ, von Mises, equilibrium) on coarse and fine meshes, iterative = direct to 10⁻⁸, prescribed-displacement bar (strain δ/L, reaction EAδ/L), hanging bar tip displacement ρgL²/2E within 1.3 % at h = 0.05 m (error 4.0 → 2.1 → 1.3 % with refinement), cantilever vs Timoshenko 51 % → 78 % → 92 % of the beam value at h = 0.5 / 0.25 / 0.125 m (**locking: reads low on coarse meshes, as expected for C3D4**), rigid-mode detection, symmetry/conflict/empty-region refusal, load totals (force, traction, pressure sign, gravity ρVg, rotated frames), failure paths (size limit, NaN load, cancellation, non-convergence), a 15-step document workflow (create → mesh → solve → compare → JSON save → reload → outdated detection → undo → delete) and damaged-file repair. Chromium (headless) UI test: cube → analysis → material → fixed support → face force → mesh (6000 elements) → solve (0.5 s, all four numerical checks pass, equilibrium residual 10⁻¹⁴) → contour, legend, deformed shape; Cancel of a 48 000-element solve (status Cancelled, no results stored); editing a load marks results "(outdated)"; verification suite 7/7 in the browser; Save (Ctrl+S) and reload restore the Completed analysis; no console errors. **Not tested:** other browsers, WebGL on real GPUs (headless software GL only), models near the 100 000-element limit in the browser, UI creation of symmetry/displacement supports and combinations (covered by unit tests only), mm/kN display units end-to-end.

Run: `npm install`, `npm run dev` (or `npm run build && npx vite preview`), `npx vitest run`.

## Chunk 12 — Thermal engineering & heat-transfer simulation

Open the **Thermal** tab. Workflow: create a steady-state or transient analysis → add bodies and assign materials with thermal data → boundary conditions and heat sources → generate mesh → solve → inspect results. No new dependencies; CPU only; solver runs in a Web Worker (Cancel terminates it).

**Governing equations.** ρ c ∂T/∂t = ∇·(k∇T) + Q (steady state: ∇·(k∇T) + Q = 0); Fourier's law q = −k∇T. Constant, isotropic k, c, ρ. Boundaries: fixed T; insulated and symmetry (zero flux); convection q = h(T∞ − T); simplified grey radiation q = εσ(T⁴ − T_sur⁴) with σ = 5.670374419e-8 W/(m²K⁴), evaluated in kelvin. Sources: heat flux (W/m²), total power (W), volumetric generation (W/m³).

**Conventions and units.** SI internally; temperatures stored as absolute K. Flux/power/generation are positive INTO the body; boundary "rate" is positive leaving. Display units (K/°C, m/mm, W/kW) never change stored values; every entered quantity needs a unit; temperature *differences* use no offset. Missing material values stay missing (never defaulted) and block the analyses that need them. Built-in thermal data are educational examples, not certified.

**Method.** DC3D4 linear tetrahedron (shared Chunk 11 mesh), constant gradient, Ke = kV∇Ni·∇Nj; lumped or consistent capacity; face convection/radiation integrated per face. System C dT/dt + KT + R(T) = F, θ-method in time (backward Euler θ=1 first order; Crank–Nicolson θ=½ second order; both A-stable for the linear problem — no stability claim for radiation); Newton with positivity line search for radiation; sparse SPD solve by RCM + banded Cholesky or Jacobi-PCG. The time step must divide the interval; it is refused, never adjusted. Limits (DOF, steps, stored values) are reported, never silently applied. Steady problems require each connected piece to be anchored by a fixed-T, convection or radiation boundary.

**Results.** Temperature, gradient and flux (magnitude and components; derived fields are element-constant, averaged to nodes for drawing), flux vectors, legend with real min/max, extrema history, probes (nearest node + distance), boundary/source heat rates, energy balance (in − out − dE/dt), transient playback over *stored* snapshots only, thermal-resistance measurement between two boundaries (node-mean ΔT / Q), free thermal-expansion estimate ΔL = αL₀ΔT on the body-average ΔT (flagged when non-uniform; **no thermal stress is computed**). Contours are linearly interpolated per surface triangle for display only.

**Reproducibility / storage.** Document format 11 (v10 migrates). Mesh and results are stored with a geometry signature and a result signature (geometry, k/ρ/cp/α/T_ref, conditions, time, probes, solver settings, solver version `rp-thermal-1.0.0`); any mismatch marks results outdated (not drawn, solve refused on a stale mesh). Damaged stored data is repaired on load with messages; interrupted jobs load as Failed.

**Verification (shown in Checks tab and in `tests/thermal-*.test.ts`).** 17 problems with analytical answers: plane-wall heat rate/resistance/linear profile (exact to ~1e-13), internal generation centre temperature (exact), convection, flux + convection, radiation surface temperature vs independent bisection (1e-14), transient slab vs Fourier series (Crank–Nicolson error ratio ≈ 4 per refinement ⇒ order ≈ 2), transient cube centre vs triple series (order ≈ 1.9–2), energy balance ≤ 1e-9 relative. **Verification ≠ validation:** these show the equations are solved correctly, not that a model represents a real part; that needs physical measurement and qualified review.

**Not implemented:** temperature-dependent properties, explicit time integration, phase change, fluid flow / CFD, view factors and enclosure radiation, contact resistance between bodies, standalone thermal-expansion analysis, thermal–structural coupling (the structural solver has no thermal-strain load).

## Chunk 13 — Fluid mechanics & CFD foundations

Open the **Fluid** tab. Workflow: create an analysis from a preset (cavity, Couette, Poiseuille, hydrostatic, blank) → set domain/grid, fluid material, boundaries, solver → Run → inspect fields, diagnostics, probes → optionally run the Verification suite. No new dependencies; the solver runs in a Web Worker (Cancel terminates it).

**Scope.** 2-D, incompressible, Newtonian, laminar flow with constant ρ and μ on a uniform rectangular Cartesian MAC grid (p at cell centres, u on vertical faces, v on horizontal faces). SI units. This is a foundation: it is not a turbulence, compressible, 3-D or geometry-driven CFD tool.

**Equations and method.** ∂u/∂t + (u·∇)u = −∇p/ρ + ν∇²u + a, ∇·u = 0 (a = body acceleration). Chorin projection: u* = uⁿ + Δt(−u·∇u + ν∇²u + a); ∇²p = (ρ/Δt)∇·u*; uⁿ⁺¹ = u* − (Δt/ρ)∇p. Convection: first-order **upwind** (stable, adds numerical diffusion ≈ ½|u|Δx, so sharp features are smeared and the effective Reynolds number is lower than nominal). Viscous terms: explicit central. Accuracy: first order in time and convection, second order in diffusion and pressure. Time step: Δt ≤ CFL/(|u|max/Δx + |v|max/Δy) and Δt ≤ f/[2ν(1/Δx² + 1/Δy²)] (defaults CFL 0.4, f 0.4). Adaptive stepping obeys both; a fixed Δt above the viscous limit is refused before the run, and a fixed Δt that violates the CFL limit stops the run with a diagnosis.

**Pressure solver.** Neumann/periodic Poisson problem; null space removed by a gauge (mean pressure or one reference cell); right-hand-side mean removed and reported as a compatibility diagnostic. Preconditioned CG (default) or SOR; convergence is the **true** relative residual ‖b − Kp‖₂/‖b‖₂ ≤ tolerance. Reaching the iteration limit is reported as *iteration limit*, never as convergence: the step is rejected and the run is marked Failed. Other statuses: converged, numerical failure, cancelled, invalid configuration.

**Boundaries.** No-slip wall, moving wall (tangential speed), symmetry/free-slip, periodic (must be paired; the pressure and momentum equations are coupled across the seam). All boundary-normal velocities are zero or wrap, so the Neumann problem is always compatible. **No inflow/outflow condition yet.**

**Calculators** (tested, SI, input-validated, assumptions displayed): density, dynamic/kinematic viscosity, Reynolds number (no universal laminar/turbulent threshold is implied), hydrostatic gauge and absolute pressure, F = pA, Bernoulli, continuity, volumetric and mass flow, hydraulic diameter, dynamic pressure.

**Fluid materials.** Document-level library: create, edit (name, ρ, μ, source), duplicate, delete, version counter; validated (positive, bounded, unique names). Typical-value templates (water, air, a non-dimensional fluid) are *approximate textbook values*, labelled as such; verify them for your conditions. Deleting a material unlinks analyses without changing their values; editing one makes linked results outdated.

**Results and visualisation** (stored data only): speed, u, v, pressure, vorticity (central differences on cell-centred velocity), divergence; flat-shaded cell contours with the real min/max legend (auto or manual range), vectors, streamlines integrated by RK4 through the stored field, probes (bilinear), cursor read-out, playback over stored frames, graphs (divergence, residual, iterations, Δt, CFL, kinetic energy, change rate, probes), CSV export and a JSON report-data file (configuration, grid, diagnostics, solver version, signature).

**Storage / reproducibility.** Document format 12 (v11 loads with an empty fluid setup). `doc.fluid = { materials, analyses }`; an analysis keeps config, results (Float64 typed arrays + Float32 frames + history + probes) and display settings separately. Results carry a signature of everything that determines them (geometry, grid, ρ, μ, boundaries, body force, initial state, pressure reference, time, solver settings, probes, solver version `mac-projection-1.0`); any change marks them OUTDATED. Damaged results are discarded with a message; a run found "running" in a file loads as Failed (interrupted). Identical configuration reproduces identical numbers (tested bit-for-bit).

**Verification (Verify tab and `tests/fluid-*.test.ts`) — verification, not validation.** Measured: Couette steady error 1e-12 (exact profile is linear); Poiseuille max error/u_max = 1.5625e-2, 3.906e-3, 9.766e-4 for n = 8/16/32, **observed order 2.000**; hydrostatic pressure error ~1e-15 with max|v| ~1e-15; Taylor–Green vortex L2 error 5.74e-2, 3.11e-2, 1.59e-2 for n = 16/32/64, **order 0.89, 0.96** (first-order upwind); lid-driven cavity Re = 100: max divergence 7e-11, converges to steady state, self-convergence only. **The cavity is NOT compared with published reference data** (no verified reference is bundled). These show the equations are solved correctly, not that a real flow follows them. A converged run is not proof that a design is safe.

**Not implemented (planned, no controls):** turbulence models, compressible flow, inflow/outflow, immersed obstacles, geometry from the 3-D model, 3-D, heat/species transport, higher-order convection, implicit viscous terms, free surfaces. **Limitations:** cancelling a run in the browser terminates the worker, so no partial state is kept (the previous stored results remain); the stored-frame budget defaults to 64 MiB; first-order upwind is diffusive; wall-adjacent bilinear probe values clamp inside the first half cell; the vorticity field is a post-processed approximation; large grids (>360 000 cells by default) are refused.

## Chunk 14 — Conjugate heat transfer (CHT) & thermal-fluid coupling

Open the **Heat transfer** tab. Workflow: solve a CFD analysis (Fluid tab, with a fluid material that has conductivity k and specific heat c_p) → new heat-transfer analysis → add solid layers, boundary conditions, sources → Run → inspect temperature, flux, interfaces, energy balance, report.

**Scope.** 2-D planar (per metre depth), constant properties, one-way coupling: the Chunk 13 velocity field is frozen and only the energy equation is solved. Solver `cht-fv-1.0`: conservative finite volume on the CFD grid with solid layers above/below; interface conductance from the actual half-cell distances (k_eff = (d1+d2)/(d1/k1+d2/k2)); first-order upwind advection; backward Euler (transient) or direct steady solve; banded LU factored once, with iterative refinement. An iteration or time limit is never reported as convergence; every run records a termination reason and an energy balance.

**Verification (8 cases, `tests/cht-benchmarks.test.ts`).** Resistance network, zero-flow transient (observed orders 1.91 space / 1.02 time), equilibrium on a real CFD field, advection–diffusion (order 0.91 vs exact; 1.85 vs modified equation), interface/Nusselt (Nu 8.2362 vs 8.2353, order 1.98), heat generation, energy conservation (worst residual 1.5e-12), grid refinement. Passing verifies the numerics on these problems only; it is not validation against experiments.

**Not supported:** 3-D CHT, unstructured/non-conformal coupling, turbulence, buoyancy, temperature-dependent properties, radiation, phase change, multiphase, FSI, thermal stress, contact resistance, certification.

**Storage.** Document format 13 (`cht` slice). Results are marked OUTDATED when the setup, a referenced material, or the CFD results change. The 28-section report is built from stored results only.

## Chunk 15 — Thermo-mechanical coupling & thermal stress (`src/thermomech/`)

**What it is.** One-way, quasi-static, linear thermoelasticity: a temperature field (uniform, or mapped from a completed Chunk 12 thermal analysis) produces thermal strain; the unmodified Chunk 11 static solver then computes displacement, strain, stress and reactions. Workspace: *Thermal stress* in the top bar.

**Governing equations (SI, tension-positive, Voigt order xx,yy,zz,γxy,γyz,γzx).**
`ε_total = ε_elastic + ε_th`, `ε_th = α (T − T_ref) [1,1,1,0,0,0]ᵀ`, `σ = D (ε_total − ε_th)`, `K u = F_mech + F_th`, `F_th = ∫ Bᵀ D ε_th dV`.
Element: C3D4 linear tetrahedron. `F_th = Σ V·Bᵀ·D·ε_th(T_centroid)` is exact for a linear temperature field. ΔT is a temperature *difference* (1 °C = 1 K); absolute temperatures are converted to kelvin first. Heating a fully restrained body gives negative (compressive) stress, σ = −EαΔT (uniaxial) or −EαΔT/(1−2ν) (triaxial).

**Modes.** A uniform ΔT or absolute T · B imported thermal field (one stored snapshot) · C thermal + mechanical loads · D several stored snapshots of a transient thermal analysis, each solved as an independent static problem (no inertia, no dynamics).

**Mapping** (`mapping.ts`): identical mesh → coincident nodes → barycentric shape-function interpolation inside source tetrahedra of the same body. No nearest-point fallback: nodes outside the source domain, missing/non-finite values, overshoot and large edge-wise jumps are reported and an invalid mapping blocks the solve.

**Results** are stored as nodal temperature + displacement per step (thermal-only, mechanical-only, combined) and reactions. Strain, stress, von Mises and principal values are derived on demand from those stored fields. Every plot is labelled with its source (load state, thermal source, step, solver version). Strength comparison uses von Mises vs tabulated yield / UTS and always carries a disclaimer.

**Staleness.** A result signature has five parts (geometry/mesh, materials incl. α and T_ref, supports+loads, thermal load incl. the source thermal results id/hash, solver). Any change marks the result *outdated* and names the changed part; outdated results are never drawn or reused. Document format is now 14 (older projects migrate with no data loss).

**Limitations.** Linear isotropic constant-property material (no α(T), plasticity, creep); small strain; one-way coupling only (no heat generated by deformation); linear tetrahedra give constant element stress (check convergence, stress concentrations are under-resolved); no contact or thermal contact resistance; CHT fluid-region fields are not mappable; no dedicated bottom panel (diagnostics are a right-hand tab). Not a safety certification.

**Verification** (*Diagnostics → Run verification problems*, 9 cases solved with the real solver, errors measured): free bar u(L) 7e-13 % · uniaxial restrained σ 9e-14 % · support force 1e-13 % · triaxial σ exact · combined load+thermal u(L) 7e-13 % · free-bar residual stress 1.9e-6 Pa (round-off; bound 1.2 Pa). These are analytical single-material cases; they verify the formulation, they do not validate real designs against physical tests.

## Chunk 16 — Electrical engineering & circuit simulation foundations (`src/electrical/`)

Open the **Electrical** tab. Create a circuit (or load an example), pick a part from the library, click the grid to place it, use **Wire** to connect terminals/junctions, set values in **Properties**, choose DC or transient in **Simulation**, press **Run**. Results appear in Measurements / Waveform; Diagnostics lists every problem found before solving.

**Representation.** A circuit = components (kind, name, grid position, rotation, SI parameters) + junctions + wires. These are the *only* source of truth; nets are derived by union–find over explicit wire endpoints. Wires that cross or overlap are **not** connected (a warning is shown). All ground symbols are one reference node; ports only name nets. Drawing (symbols) is separate from the mathematical model. Values are stored in SI as numbers (never formatted strings); prefixes p n µ m k M G are parsed/formatted at the UI edge (`units.ts`), negative voltages/currents allowed.

**Component models (ideal, linear).** Resistor `v = iR`; capacitor `i = C dv/dt` (open in DC), `Q = Cv`, `E = ½Cv²`; inductor `v = L di/dt` (short in DC), `E = ½Li²`; DC voltage source; DC current source; sinusoidal source `v = offset + peak·sin(2πft + φ)` (peak ≠ peak-to-peak ≠ RMS; conversions shown in Properties); wire, ground, junction, port. Each has documented limitations (no ESR, tolerance, saturation, ratings …).

**Conventions.** Terminals a/b (sources: a = +). `v = V(a) − V(b)`; `i` flows into a, through the part, out of b. Power `p = v·i` is *absorbed* (passive sign convention): p < 0 ⇒ the part delivers power.

**Analysis (Modified Nodal Analysis).** Unknowns = node voltages + one current per voltage-source/constraint branch. KCL is written at every non-ground node; each voltage source adds `V(a) − V(b) = Vs`. DC: C open, L as a 0 V constraint, sinusoid at its offset. Transient: fixed step h, companion models — trapezoidal C: `G = 2C/h`, `Ih = G·v_prev + i_prev`; L: `G = h/2L`; backward Euler C: `G = C/h`, L: `G = h/L`. The matrix is constant for fixed h, so it is LU-factorised once. Solver: dense row-scaled partial-pivot LU + iterative refinement; singular/inconsistent systems are reported with the cause (floating nets, loops of voltage sources/inductors/capacitors, nodes without a conductive path), never "fixed" silently. Initial conditions: C `v(0)`, L `i(0)` set on the components.

**Checks reported with every result.** KCL residual at every net, KVL around a fundamental loop basis (source branches carry their *specified* voltage, so this is a real test), Tellegen power balance ΣP = 0, and for transients an energy balance (delivered − dissipated = Δstored, trapezoidal integration). They show the solution is self-consistent; they do not prove a physical design is correct or safe.

**Time-step guidance.** Warnings when h is large against Thévenin-estimated time constants or the source period (heuristic estimates, not eigenvalues). Results are capped at 1 000 000 stored values / 200 000 steps (clear message otherwise).

**Calculators** (`calculators.ts`): Ohm, series/parallel, divider, power (VI, I²R, V²/R), Q = CV, ½CV², ½LI², RC/RL τ — each shows inputs, equation, result, assumptions, validation messages.

**Persistence.** Document format 14 → 15 (`electrical` slice). Older files load with an empty setup. Damaged parts are dropped/repaired *with a visible message*; missing parameter values stay missing (and are reported) rather than defaulted; corrupt stored results are discarded. Results are kept after an edit but marked **OUTDATED** whenever component ids/kinds/parameters, wire connectivity, junction ids or simulation settings change (moving or renaming does not). All edits are undoable.

**Worked examples** (Examples list, each an ordinary editable circuit): divider 9 V, 1 kΩ/2 kΩ → 6 V; 2 mA into 3 kΩ‖6 kΩ → 4 V; RC step 5 V, 1 kΩ, 1 µF → `v_C = 5(1 − e^(−t/RC))`; RL step 5 V, 100 Ω, 10 mH → `i = 0.05(1 − e^(−t/τ))`.

**Not supported / limitations.** No nonlinear devices (diodes, transistors), op-amps, AC phasor sweep, SPICE, PCB, EM, thermal-electrical coupling. A transient start fails with an explanation for capacitor/voltage-source loops (e.g. parallel capacitors, capacitor across a source) and for nodes whose only elements are inductors/current sources. Wires are straight/L-shaped between end points and cannot be split by clicking; junctions are placed explicitly. Ideal sources: two in parallel or a source across a short are rejected.

**Verification** (`tests/electrical-solver.test.ts`, `tests/electrical-persistence.test.ts`; also *Solver output → Verify*): Ohm, series, parallel, KCL, KVL, divider, power, capacitor, inductor, RC transient vs analytic, persistence, invalid circuits, power balance. Measured: trapezoidal order 2 (error ratio 4.003 / 4.001 per halving of h), backward Euler order 1; RC max error 6.1e-5 V vs the bound Vs(h/τ)²/6 = 3.3e-4 V (h = τ/50); KCL 1.4e-12, KVL 8.9e-17, ΣP 7.0e-13 on the RC example; 101-node ladder: DC 35 ms, 800-step transient 264 ms.

## Chunk 17 — Semiconductor devices & nonlinear circuit simulation (`src/electrical/semi/`, `src/electrical/nonlinear.ts`)

**Devices** (Library → *Semiconductors*; symbols are separate from models): Shockley diode, LED (documented diode approximation — electrical device only, no light model), Zener (Shockley forward + exponential reverse-breakdown term; not an ideal voltage source), NPN/PNP BJT (Ebers–Moll transport form; **not** Gummel–Poon), N/P-channel enhancement MOSFET (long-channel level-1 square law with λ, reverse-mode source/drain swap; no body effect, subthreshold, short-channel or capacitances). Terminal orders: diode/LED/Zener A,K · BJT B,C,E · MOSFET G,D,S. Currents are positive INTO a terminal. Generic default parameters are placeholders, not real parts — enter your own or use the Device-tab one-point Is fit.

**Equations.** `I = Is(e^{V/(n·VT)} − 1) + GMIN·V`, `VT = kT/q` (k = 1.380649e-23 J/K, q = 1.602176634e-19 C, default T = 300.15 K, stored in kelvin). Zener adds `−Ibv·e^{−(V+Vz)/(nbv·VT)}`. BJT: `Ic = IF − IR − IR/βR`, `Ib = IF/βF + IR/βR`, `Ie = −(Ic+Ib)`, PNP by sign reversal. MOSFET: cutoff / triode `β[(Vov)Vds − Vds²/2](1+λVds)` / saturation `½βVov²(1+λVds)`, β = KP·W/L. GMIN = 1 pS shunts keep the Jacobian regular. Exponentials are C¹-extended linearly above argument 60; a *solution* in that region is reported as an error (`exponent-limited`).

**Solver.** `nonlinear.ts` adds device currents/Jacobians to the existing MNA system and runs Newton–Raphson with backtracking line search. Converged only when every row residual ≤ abstol + 1e-9·scale (1e-12 A KCL, 1e-9 V constraints) AND the last full step is small (|Δx| ≤ abs + 1e-6|x|). If plain Newton fails: GMIN stepping, then source stepping (DC/initial state). Failure returns an explicit error naming the worst node/device — never a result. Cap per solve is user-settable (Simulation tab); reaching it is a failure. Linear circuits still use the unchanged Chunk 16 solver (`solve.ts` dispatches). Transient: warm-started Newton at every step (trapezoidal / backward Euler companions), per-step iteration counts stored.

**Outputs.** Measurements (terminal currents, Vbe/Vbc/Vce, Vgs/Vds, power, region), traces, Device tab (model, derived values, operating point, I–V curves swept from the real model), Solver output (iterations, tolerances, residual history).

**Persistence.** Same format 15; optional new fields (`maxIterations`, per-branch device arrays, `deviceModelVersion`) are validated on load. Changing any parameter marks results outdated; a different device-model version (`rp-semi-1.0.0`) also makes them non-current.

**Limitations.** Educational models, not manufacturer-grade; fixed temperature (no self-heating, no Is/β temperature dependence); no SPICE compatibility, BSIM, Gummel–Poon, breakdown of BJT/MOSFET, capacitances (no switching dynamics), thermal/RF/power-electronics modelling; dense LU. Not a design certification.

**Verification** (`tests/semiconductor.test.ts` 34, `tests/semiconductor-persistence.test.ts` 14; in-app *Verify* adds diode-vs-bisection and NMOS square-law cases).

## Chunk 18 — Digital electronics & logic circuit simulation (`src/digital/`, Digital workspace)

**Separate from the analog solver.** Digital circuits are their own model (`DigitalCircuit` in `document.digital`, format 16). There is no mixed-signal coupling: a digital net has no voltage, current or loading, and analog circuits are unchanged.

**Signals.** `0`, `1`, `X` (unknown), `Z` (high impedance). A `Z` input is read as `X`; only the tri-state buffer outputs `Z`. Controlling values decide (0·X = 0, 1+X = 1). Several drivers on one net resolve as Z yields / equal values stay / conflict → X (reported as a diagnostic). Nets come from explicit terminal-to-terminal wires (union-find); canvas position is irrelevant.

**Parts.** AND/OR/NAND/NOR/XOR/XNOR (2–8 inputs), NOT, buffer, tri-state buffer; half/full adder, 2:1 mux, 1:2 demux, 2:4 decoder, 4:2 encoder (priority or one-hot), equality comparator (1–8 bits); SR latch, D latch, D/JK/T flip-flops (rising or falling edge, optional active-high async clear, optional setup/hold); binary input (value or schedule), clock generator, constants, output probe. Buses group scalar nets for display (first bit = LSB, bin/hex/dec).

**Engine** (`sim.ts`). Event-driven, deterministic, integer time (1 tick = 1 ps). Events are ordered by (time, delta, sequence); all events in one (time, delta) are applied first, then each affected part is evaluated once in component order, so simultaneous input changes never produce order-dependent glitches. Zero delay schedules into the next delta cycle. Inertial (short pulses rejected) or transport delay; rise/fall/min delay per part. At t = 0 sources and state elements take their initial values and every part is evaluated once; no clock edge is recognised at t = 0. Limits on events, queue, delta cycles and recorded transitions stop the run with an error and keep the history; zero-time oscillation is detected through the delta limit.

**Sequential rules.** One stored bit, edge memory kept by the engine. A possible edge (clock involves X) makes the state X (pessimistic). A data input changing in the same (time, delta) as the active edge is reported as a race. Setup/hold violations (when configured) report and set Q to X. SR with S = R = 1 gives X plus a warning.

**Tools.** Truth table generated by running the real engine on every input combination (zero delay; ≤ 20 inputs; refuses clocked/sequential/looped circuits; CSV export; partitioned loading). Expression engine: parse (positional errors), evaluate, simplify with a visible rule trail, exhaustive equivalence check (≤ 16 variables), expression → circuit and circuit → expression. Simplification uses identities valid for binary inputs only (not guaranteed under X).

**Workspace.** SVG editor (grid/snap, zoom/pan, drag-wire with explicit rejection messages, move/rotate/delete, net highlight, wire colour by value at the cursor only while results are current), searchable library, example circuits, properties, live signal inspection (value, previous value, last transition, source/destinations, stored state/next state for sequential parts), simulation settings, logic analyser (signal selection, bus lanes, zoom/pan/range, edge trigger search, cursor, X/Z rendering), timing measurements, state history, diagnostics.

**Playback.** The whole history is computed in a worker, then Run/Pause/Resume/Stop/Reset/Step event/Step time/speed move a cursor over the recorded history. Speed only changes the display rate. (The engine itself has a tested step API, `stepGroup`/`runUntil`; the UI does not drive it incrementally.)

**Persistence.** Document format 15 → 16. Results store a signature of the circuit (components, params, wires, buses, sim settings, engine version; not positions/notes); a mismatch marks results *outdated* and they are never shown as current.

**Limitations.** Logic-level model only: no analog levels, loading, power, noise, metastability physics, glitch-width physics beyond the delay model, or mixed-signal behaviour. A passing simulation does not prove timing closure or the safety of real hardware. Single-bit stored state; no memory arrays/registers beyond bus display; no hierarchy/sub-circuits.

**Verification** (`tests/digital-gates.test.ts` 62, `digital-sim.test.ts` 37, `digital-logic.test.ts` 18, `digital-persistence.test.ts` 17; in-app *Info → Run engine self-check*).

## Chunk 19 — Advanced sequential digital systems: registers, counters, memory & finite-state machines (`src/digital/seq/`, `src/digital/mach.ts`)

**Same engine, no second simulator.** Chunk 18 kept one logic bit per sequential part. Chunk 19 adds a *machine interface* (`mach.ts`: `init`, `step`, `data`, `clocks`, `describe`) so a part can hold structured state (a word, a memory, an FSM state). The event engine still owns time, delays, delta cycles, race detection and history; a machine only computes *new state and outputs* when the engine evaluates it. Machine events are recorded in `results.trace` (format 17, optional — format-16 files load unchanged).

**Conventions.** Words are bit arrays, bit 0 = LSB; text is written MSB-first. Terminal groups are numbered (`D0…`, `Q0…`, `ADDR0…`, `DI0…`, `DO0…`, `WA/WD/RA/RB/QA/QB`). A `Z` input reads as `X`; `X` is never turned into `0`. Unknown control inputs give the bitwise-pessimistic merge (equal known bits stay, otherwise `X`). Values that do not fit a width are rejected, never truncated.

**Update priority (one procedure, `stepWord`).** asynchronous reset > (on the active edge: synchronous reset > operation, gated by enable > hold). Shift register: reset > parallel load > shift (EN gates shifting only). Machine inputs are read after the whole (time, delta) group has been applied; a data/control input that changes in the same group as the active edge raises a `race-condition` warning and the new value is the one captured. Zero-delay chains therefore capture the *old* value (no order dependence).

**Parts.** Register (1–32 bit, enable, sync/async reset, either edge, initial X or value); counter (binary or modulo-N, up/down/UP-input, wrap or saturate, TC); timer (modulo counter, periodic or one-shot, TC at L−1); ring and Johnson counters; shift register (SISO/SIPO/PISO/PIPO, left/right); clock divider (N, pulse width); word input (value or timed schedule) and word probe. ROM, RAM and register file (1–2 read ports): async or synchronous read, read-during-write policy for synchronous reads (read-first / write-first / no-change), explicit initial contents (hex/bin/dec/`X`, `@addr` directives, line-numbered errors), uninitialised locations read `X` unless the *zero* policy is chosen. A write with an unknown address *poisons* the memory (all later reads `X`, error reported). Storage is sparse; address width ≤ 16, data width ≤ 32. These are logical models, **not** physical SRAM/DRAM models (no refresh, timing arcs, or cell physics).

**State machines** (`seq/fsm.ts`). One structured model (JSON in the component): states, per-state output expressions, transitions with condition, guard (expression syntax of the expression engine) and integer priority, initial and reset state. Moore outputs depend on the state only (an input reference is a static error); Mealy outputs also depend on the current inputs. Highest priority wins; **equal priority with different targets is an error and the state becomes `X`** (never chosen arbitrarily); unknown inputs that could change the outcome give an unknown state; no true transition = stay (reported as information by the analysis). The state is stored encoded (binary, Gray, one-hot) on `S0…`; behaviour is identical in every encoding (tested). An invalid/unknown code is reported, never silently repaired. Static analysis: invalid or duplicate names, unknown references, expression errors, unreachable states, ambiguous transitions (exhaustive over the inputs), incomplete coverage. The graph and the generated table are views of the model (the table uses the same next-state function as the simulator). Limits: 64 states, 256 transitions, 8 inputs, 16 outputs.

**Clock domains** (`clockdomains.ts`). Static analysis: each clocked part is assigned to the clock source (or derived/mixed domain) that drives its clock net, and data paths between parts in different domains produce `clock-domain-crossing` warnings. **No metastability is simulated**: a crossing is a structural warning for review, and a clean simulation does not show that a crossing is safe. Synchroniser correctness is not checked.

**Workspace additions.** Library categories (Registers & counters, Memory, State machines, Word I/O); memory contents editor (explicit initialisation; a rejected draft stays visible with its error); FSM designer (SVG graph with draggable states and active-state highlight at the cursor, states/transitions editor, generated table, diagnostics); bit-wise *Connect port groups* (equal widths only, bit i to bit i, all-or-nothing); bottom tabs **Event trace** (filter by component/kind/text, click to seek), **Memory inspector** (radix, range/find, defined/uninitialised filter, access history, contents reconstructed from the recorded writes), **State viewer**; **Step clock cycle** (moves the cursor to the next recorded rising edge of the chosen clock); signed-decimal bus radix; *Max trace events* setting. Playback is still over the recorded history; speed never changes results.

**Persistence.** Format 16 → 17 (no data migration needed). Memory contents and FSM definitions are ordinary component parameters; the event trace is validated on load (a damaged trace discards the stored results with a report, never the circuit). Changing contents or the FSM definition marks results outdated; engine version is `rp-devent-1.1.0`.

**Resource limits.** Events, queue, delta cycles, recorded transitions and trace events (default 100 000) stop a run with an explicit error and keep the history up to that point. Measured: a 16-bit counter driving a 64 Ki-word ROM for 20 000 clock cycles produced 80 044 events in ≈ 0.9 s (Node, this container; not a promise for other machines).

**Tutorial circuits (Examples panel).** 4-bit register with enable, 8-bit SIPO shift register, 4-bit counter with TC, modulo-5 counter, RAM write-then-read, ROM lookup, Moore traffic light, Mealy 101 detector — each has a test of its documented behaviour.

**Not implemented / limitations.** No breakpoints (not reliable over recorded playback; future work). *Step clock cycle* navigates recorded history; the engine is not driven incrementally by the UI. Transitions in the FSM graph are edited in the table, not by drawing arrows. No CPU or instruction-set model, no formal verification claims, no hierarchy, no physical memory or timing/metastability models. Browser checks were done in Chromium only. A passing simulation does not prove that real hardware is correct or safe.

**Verification** (`tests/digital-seq.test.ts` 10, `digital-seq2.test.ts` 32, `digital-mem.test.ts` 24, `digital-fsm.test.ts` 12, `digital-clockdomain.test.ts` 3, `digital-seq-persistence.test.ts` 5, `digital-seq-inspect.test.ts` 7, `digital-seq-examples.test.ts` 8, `digital-seq-long.test.ts` 1).

## Chunk 20 — Arithmetic logic units & digital datapath architecture (`src/digital/arith/`, Digital workspace)

Chunk 20 adds arithmetic and datapath parts to the **existing** event engine (no second engine). It is a logic-level model: it is not a CPU, has no instruction set, no fetch/decode, no floating point (IEEE-754) and no HDL. A passing simulation is not proof that a real circuit is correct, fast or safe; timing figures below are *logical-model* figures only.

### Bit vectors (`bitvec.ts`)
- Representation: `BitVec = Logic[]`, index 0 = LSB, text MSB-first. Chosen because it keeps `X`/`Z` per bit at any width. `BigInt` is used only to interpret known bits numerically and in the independent test reference — never floating point.
- Signed (two's complement) and unsigned are two **readings of the same bits**; the display mode (binary / hex / unsigned / signed decimal) changes notation only and never the stored or simulated bits.
- Zero/sign extension, explicit `truncate` (reports the dropped bits and whether the unsigned/signed reading is preserved, `null` when X/Z make it undecidable), strict `parseBinary` (never discards bits), `fromBigInt` (refuses values that do not fit).
- Core is tested to 64 bits; **components expose 1, 2, 4, 8, 16, 32 only** (the Chunk 19 registers are limited to 32 bits). 64-bit components are not offered.
- Unknown handling is gate-level four-state: forced bits stay known (`000X + 0001` → bits 2–3 are known 0, bit 0 and 1 unknown).

### Adders (`adders.ts`)
- `fullAdder`; structural **ripple-carry** (the carry really passes stage to stage; per-stage records are kept); **carry-lookahead** with P = A⊕B, G = A·B, 4-bit blocks (flattened sum-of-products carries inside a block) and a second lookahead level over all earlier blocks (block carries are computed, not rippled).
- Subtraction is `A + ~B + 1`. **Carry convention:** after SUB/SBC/compare, `C = carry-out of A + ~B + Cin`, so **C = 1 means no borrow**; there is no separate borrow flag. SBC: `R = A + ~B + Cin`.
- Add/sub unit: `B' = B ⊕ SUB`, `Cin = SUB`.
- Metrics are kept apart: gate counts are **measured** by running the structure with an instrumented counter (ripple, 8 bit: 40 gates = AND 24 / OR 8 / XOR 8); depth is an **analytic** estimate (ripple 2w, lookahead 4 for one block else 8, unlimited fan-in); simulated **events** and measured **run time** come from actually simulating an adder circuit. Depth is not hardware timing.

### ALU (`alu.ts`, component `alu`)
Terminals `A0…`, `B0…`, `CIN`, `OP0…OP4`, outputs `R0…`, `Z`, `N`, `C`, `V`. Parameters: width, adder architecture, compare mode (signed/unsigned for LT/LE/GT/GE).

| Code | Op | Function | Code | Op | Function |
|---|---|---|---|---|---|
| 0 | ADD | A+B | 11 | SHL | A << B |
| 1 | ADC | A+B+Cin | 12 | SHR | logical A >> B |
| 2 | SUB | A−B (A+~B+1) | 13 | SAR | arithmetic A >> B |
| 3 | SBC | A+~B+Cin | 14 | ROL | rotate left by B |
| 4 | AND | A&B | 15 | ROR | rotate right by B |
| 5 | OR | A\|B | 16 | EQ | R[0] = (A = B) |
| 6 | XOR | A^B | 17 | NE | R[0] = (A ≠ B) |
| 7 | NOT | ~A (B ignored) | 18 | LT | R[0] = A < B |
| 8 | NAND | ~(A&B) | 19 | LE | R[0] = A ≤ B |
| 9 | NOR | ~(A\|B) | 20 | GT | R[0] = A > B |
| 10 | XNOR | ~(A^B) | 21 | GE | R[0] = A ≥ B |

- **Invalid op-codes** (22–31) are never mapped to another operation: R and flags are X and the error `alu-invalid-operation` is raised. Unknown op-code bits → X and warning `alu-unknown-operation`; unknown operand bits that matter → warning `alu-unknown-operand`.
- **Flags:** Z = all result bits 0; N = result MSB; C as above (logic operations clear C); V signed overflow — add form `¬(sa⊕sb)·(sa⊕sr)`, subtract form `(sa⊕sb)·(sa⊕sr)`; logic and shifts clear V.
- **Shifts/rotates:** B is read as an unsigned amount. Amount 0 → result = A, C = 0. Amount > width: SHL/SHR give 0, SAR gives the sign bit replicated; C is the last bit shifted out (0 when nothing was). ROL: C = result bit 0; ROR: C = result MSB when amount > 0. Rotates use amount mod width.
- **Compare:** R[0] holds the answer, the other bits are 0; Z/N/C/V come from the A−B subtraction. Unsigned: LT = ¬C, GE = C, LE = ¬C+Z, GT = C·¬Z. Signed: LT = N⊕V, GE = ¬(N⊕V), LE = Z+(N⊕V), GT = ¬Z·¬(N⊕V).
- **Result width policy:** the result has the same width as the operands (modular arithmetic); the carry/overflow flags report what was lost.
- Not implemented: multiplication, division (deferred; no half-working version is offered), demultiplexer.

### Datapath
Register (Chunk 19) → ALU → register. The ALU and `wmux` (2–8 input word multiplexer, select width ⌈log₂N⌉; invalid select → X + error `mux-invalid-select`; unknown select → bitwise merge of candidates + warning) are combinational; clock, reset and enable semantics belong to the registers and are unchanged: **a destination register changes only on its active edge with enable high.** A status register is a 4-bit register fed by Z, N, C, V.
- `observe` (new optional engine hook for `comb` parts) records `alu` and `mux` trace events (with the operand values, op name, signed/unsigned readings, flags) whenever an input changed. Registers record `update` events when they change; there is no separate "register read" event — read values are visible as operand values in the ALU/mux events (nothing is fabricated).
- An ALU is evaluated at t = 0 before sources settle, so the first event can show X operands; this is a real transient of the simulation, not an error.

### UI
Digital workspace → library category **Arithmetic & datapath**, 11 built-in circuits in the examples list (4-bit ALU, 8-bit ALU, ripple adder, lookahead adder, register addition, subtraction, logic, shift unit, move via mux, status-flag demo, mux-controlled ALU). Bottom tabs: **Datapath trace** (current operation at the playback cursor, trace of ALU/mux/register-write events, display-mode switch), **ALU & flags** (ALU result history, flags inspector, operation inspector, bit-level inspector: ripple stage table or lookahead P/G and block tables), **Adder comparison**. The Properties panel shows the op-code table / adder figures and the last evaluation for the selected part. The bit-level view is recomputed from the **recorded operand values** with the same library functions and states whether it reproduces the simulated result; it is not a separate waveform.
- The datapath is a part of the Digital workspace (category, examples and tabs), not a separate workspace.

### Persistence & versions
Document format 17 → 18 (parts and trace categories added; stored shape unchanged, no data migration). Engine version `rp-devent-1.2.0`: older stored results are reported as outdated. Editing an ALU/mux parameter outdates the results.

### Worked examples (all verified by the tests)
- 8-bit `0x7F + 0x01` = `0x80`: C = 0, N = 1, V = 1 (signed 127 + 1 overflows to −128), Z = 0. Flags register value (V C N Z) = `1010`.
- `0x7F − 0x01` = `0x7E`: C = 1 (no borrow), V = 0.
- `0x00 − 0x01` = `0xFF`: C = 0 (borrow), N = 1.
- `0xFF + 0x01` = `0x00`: C = 1, Z = 1, V = 0.
- 4-bit `1001` SAR 1 = `1100`; ROL 1 = `0011`; SHR 1 of 8-bit `0x96` = `0x4B`.

### Tests (`tests/arith-*.test.ts`)
`arith-core` (bit vectors, adders, flags, shifts, exhaustive 59 840 ALU cases at 1–4 bits vs an independent BigInt model, random 8/16/32/64-bit), `arith-integration` (real engine vs reference, invalid op-codes, validation), `arith-datapath` (register timing, mux, status register, trace, chain of Chunk 18 full-adder parts), `arith-examples`, `arith-inspect`, `arith-perf` (informational timing).

### Limitations
Logic-level model only: no multiplier/divider, no demux, no 64-bit components, no hardware timing (depth is an analytic count), no power/area, no CPU, no formal verification. Real hardware needs physical timing analysis and qualified review.

## Chunk 21 — CPU architecture & instruction execution engine (`src/cpu/`, "CPU" workspace)

RP-16 is an **educational, instruction-level software model** of a documented processor. It is not a gate-level circuit, not a model of any commercial CPU, and a program that runs here says nothing about real hardware. Arithmetic and flags are computed by the **Chunk 20 ALU core** (`aluExecute`, ripple-carry adder) through `alu-adapter.ts`; the CPU contains no second ALU. It is a separate model from the Chunk 18–20 event-driven circuits (it is not built from placed gates/registers), which is a deliberate architectural decision recorded here.

### Architecture (implemented)
Program counter (16-bit) · instruction memory (separate from data memory) · register bank · decoder · control unit · ALU interface · data memory · flags Z N C V · staged execution engine · state manager · trace · debugger UI · assembler.
Default configuration: 16 registers R0…R15 × 16-bit (**no register is reserved**; R0 is ordinary), 1024-word instruction memory, 1024 × 16-bit data memory, instruction limit 100 000 per Run, trace limit 10 000. Configurable: width 8 or 16 (the 16-bit immediate field must hold a full register value), 1–16 registers, memory sizes 1–65 536, limits. Fixed: 32-bit instruction words, 4-bit register fields, 16-bit addresses.

### Instruction set (the table in `isa.ts` is the single source used by assembler, decoder, control unit, engine, UI)
| Category | Instructions |
|---|---|
| Arithmetic | `ADD Rd,Ra,Rb` · `SUB Rd,Ra,Rb` · `INC Rd` · `DEC Rd` |
| Logical | `AND` · `OR` · `XOR Rd,Ra,Rb` · `NOT Rd,Ra` |
| Data movement | `MOV Rd,Rs` · `MOV Rd,imm` · `LOAD Rd,[addr]` · `LOAD Rd,[Ra]` · `STORE [addr],Ra` · `STORE [Rb],Ra` |
| Comparison | `CMP Ra,Rb` (flags of Ra−Rb) · `TEST Ra,Rb` (flags of Ra AND Rb) — no register written |
| Control flow | `JMP t` · `BEQ t` · `BNE t` · `BLT t` · `BGT t` (**absolute** targets; BLT/BGT are **signed**) |
| Processor control | `NOP` · `HALT` |

Explicitly **unsupported** (assembler reports "not supported", decoder rejects the reserved opcodes): SHL SHR SAR ROL ROR ADC SBC MUL DIV CALL RET PUSH POP BLE BGE.

### Binary encoding (documented in `isa.ts`)
32-bit words: `[31:26]` opcode, `[25:22]` rd, `[21:18]` ra, `[17:14]` rb, `[15:0]` imm16/addr16/target16. Formats N, R3, R2, R1, RC, RI, SA, J define which fields are used; **all other bits are reserved and must be zero** (the decoder rejects a word otherwise). Immediates/addresses are unsigned; a negative assembly immediate is stored as its two's-complement pattern in the register width. Example: `ADD R3, R1, R2` = `0x08C48000`.

### Execution cycle
FETCH → DECODE → EXECUTE → [MEMORY] → [WRITEBACK] → PCUPDATE. MEMORY is used only by LOAD/STORE; WRITEBACK only when a register or the flags are written. `stepStage()` advances one stage, `stepInstruction()` one instruction, `run(budget)` many.
- **Atomicity:** registers/flags/data memory/PC are committed only in MEMORY (stores), WRITEBACK and PCUPDATE; every check that can fail happens before the first commit. A fatal error therefore leaves state exactly as before the faulting instruction (tested). After a fatal error the CPU is `faulted` and refuses to execute until Reset.
- **Status:** ready · halted · faulted · stopped. HALT leaves PC at the HALT instruction; executing after HALT returns the error `execution-after-halt` and changes nothing. Pause is a property of the run controller: the CPU is simply not stepped between instructions. Stop completes the in-flight instruction first. Reset: PC 0, registers/flags/data memory 0, trace cleared, program kept.
- Continuous Run executes in time-sliced batches (≈12 ms) so the page stays responsive, without artificial delays; it stops at HALT, a fatal error, the instruction limit (default 100 000, the CPU stays resumable) or Pause.

### Flags
Z = result is 0; N = result MSB; C = carry-out (after SUB/DEC/CMP **C = 1 means no borrow**); V = signed overflow. Carry and overflow are separate (tested: `0xFFFF+1` carries without overflow, `0x7FFF+1` overflows without carry). ADD SUB INC DEC AND OR XOR NOT CMP TEST write all four flags (logic ops set C=V=0). MOV, LOAD, STORE, NOP, HALT and all branches leave flags unchanged. BEQ: Z; BNE: ¬Z; BLT: N≠V; BGT: ¬Z ∧ N=V.

### Control unit
`generateControl(decoded)` returns the signals `regReadA, regReadB, aluOp, aluSrcB, memRead, memWrite, memAddrSrc, regWrite, writeBackSel, flagWrite, pcSel, branchCond, halt` (meaning of each in `SIGNAL_DOC`). The engine acts only on these signals, never on the mnemonic.

### Assembly syntax (implemented)
One instruction per line; `;` or `//` comments; case-insensitive mnemonics/registers; decimal, `0x`, `0b` and optional `#` immediates; `[addr]` and `[Rn]` memory operands; **labels** (`name:`, case-sensitive, unique, resolved in a second pass so forward and backward references work). **Not implemented (future):** directives (.data/.org/.equ), macros, expressions, relative branches, data labels. Syntax errors (line/column) are distinct from runtime errors (address, source line, stage).
```
MOV R1, 5
MOV R2, 3
ADD R3, R1, R2      ; R3 = 8
HALT
```

### Errors
Syntax: unknown/unsupported instruction, wrong operand form, bad register/immediate/address, duplicate/undefined label, program too large. Runtime (`CpuError`): invalid-pc, missing-instruction, illegal-opcode, unsupported-instruction, reserved-bits-set, invalid-register, immediate-out-of-range, invalid-memory-address, invalid-branch-target, pc-overflow, execution-after-halt, cpu-faulted, cpu-stopped, no-program, invalid-config.

### Debugger / UI
Navigation → **CPU**. Left: architecture summary, instruction-set browser, 8 example programs with explanation and expected result. Centre: editor with line numbers (PC line, error lines, fault line marked), live architecture diagram (stage highlighting and values read from the processor), bottom tabs Execution trace · Errors · Data memory · Program (instruction memory listing) · Output. Right: Inspector (status, current instruction and stages, PC/next PC/branch target, flags, control signals, registers in hex/binary/unsigned/signed) and Configuration. Toolbar: Validate, Load program, Clear program, Run, Pause, Resume, Step, Step stage, Stop, Reset, Clear trace, Save. The program and configuration are saved in the project (document format 19); run-time state is not stored.

### Examples (each verified by `tests/cpu-examples.test.ts`)
Addition (R3 = 8) · Subtraction (6 and 0xFFFA) · Logical ops · Memory (store 0x1234, load absolute and indirect) · Conditional branch (BEQ) · Signed comparison (BLT/BGT with −1 vs 1) · Counter loop (sum 5+4+3+2+1 = 15) · HALT.

### Tests
`cpu-core` (40: PC, registers, memories, ISA/encoding, decoder, assembler/labels, control unit, exhaustive 8-bit ADD/SUB vs an independent model, arithmetic/logic/memory/branch semantics, engine: stepping, stages, run, limit, pause/resume determinism, halt, reset, stop, trace, faults; 300 random programs and register-indirect programs vs the independent `tests/cpuRef.ts`), `cpu-examples` (8), `cpu-persistence` (6), `cpu-perf` (informational: ≈93 instructions per millisecond on the test machine).

### Limitations
Instruction-level model: no pipeline hazards, caches, interrupts, stack/subroutines, shifts, multiply/divide, relative branches, data directives or macros; register width 8/16 only; stage stepping shows stages of one instruction, it is not a clock-cycle-accurate or timing model. Not equivalent to any commercial CPU.

## Chunk 22 — Five-stage pipeline & hazard management (`src/cpu/pipeline/`, CPU workspace → "Five-stage pipeline")
An in-order, cycle-based **IF → ID → EX → MEM → WB** simulator for the RP-16 ISA. It is an instruction-level software model, like Chunk 21 (not RTL, not a model of any commercial CPU). It **reuses** the Chunk 21 decoder (`decode`), control unit (`generateControl`), branch condition (`branchTaken`) and architectural state (RegisterBank / DataMemory / InstructionMemory / flags through a `Cpu` instance) and the Chunk 20 ALU (`runAlu`); there is no second decoder or ALU. The sequential engine is unchanged and remains selectable.

### Cycle strategy
Capture → compute (every stage is a pure function of the captured state; effects returned as data) → resolve (stall / forward / flush / redirect by a documented priority) → build the next immutable pipeline registers → commit (register/flag write in WB, store in MEM, PC, counters) → record. Registers are immutable records, so a trace keeps "before" and "after" by reference (`after(t) === before(t+1)`). Each register holds a `valid` entry, `empty`, a `bubble` (with its reason) or a one-cycle `flushed` tombstone; non-valid slots do nothing.

### Timing model
Register file: written in WB first half, read in ID second half (a producer in WB is visible to ID the same cycle — *write-through*, not reported as forwarding). Operands (incl. STORE data and branch flags) are consumed in EX. Forwarding: EX/MEM→EX (ALU/MOV results) and MEM/WB→EX (anything, incl. loaded words), nearest producer first, only from valid, non-faulted producers that write the register and whose result exists. A loaded word does not exist before the end of MEM, so a LOAD followed by a consumer costs **one stall cycle** (consumer waits in ID, bubble enters EX, value then comes from MEM/WB). With forwarding off, a dependent instruction waits until the producer reaches WB (2 stalls back-to-back, 1 with one instruction between). Flags are produced in EX, committed in WB, forwarded to branches like registers. Under the default configuration: `cycles = completed + 4 + stalls + 2 × takenBranches`.

### Hazards
RAW: detected in ID (`scanDependencies`), resolved by forward / write-through / stall. WAR: cannot occur (all reads happen in ID before any younger write-back); WAW: write-back is in order, no renaming, younger write lands last (reported informationally). Control: branches/jumps resolve in EX; policy **flush** (fetch sequentially, flush the 2 younger instructions when taken — no prediction) or **stall** (no fetch behind a branch until it resolves; no flushes, 2 bubbles per branch). Structural: instruction and data memory are separate, so the default model has **none**; the optional **shared port** model denies fetch while a LOAD/STORE is in MEM and is counted as structural stalls. Memory latency is fixed at one cycle (the MEM access is isolated in `accessMemory`; no multi-cycle model exists).
Priority (highest first): 1 WB terminal · 2 MEM fault · 3 EX redirect/fault · 4 ID fault · 5 ID stall · 6 fetch block (HALT/fault drain, control policy) · 7 structural · 8 fetch (`PRIORITY_DOC`, shown in the Hazards panel). A lower decision is not taken or counted if a higher one already discards its instruction.

### Faults, HALT, Stop
Faults are **precise**: a failing instruction (bad data address in MEM, PC overflow in EX, fetch/decode error) is poisoned and does nothing further, everything younger is flushed, older ones complete, and the fault is raised when it reaches WB; a wrong-path fault is flushed by an older taken branch and never raised. Nothing is fetched behind a decoded HALT. When HALT retires the PC stays on it. Stop drains: fetching stops and in-flight instructions complete. Running off the end of the program (no HALT) is a real `missing-instruction` fault.

### Metrics (`metrics.ts`)
cycles, fetched (accepted + wrong-path discarded; a held fetch is not new), decoded (once per instruction), issued (ID→EX), completed, flushed, faulted; invariant `fetched = completed + flushed + faulted + inFlight` (tested every cycle). CPI = cycles/completed, IPC = completed/cycles (null when undefined). Occupancy = valid stage-cycles ÷ (5·cycles) — **not** throughput. Stalls counted once per stall cycle and cause. Comparison with the sequential engine (`compare.ts`): sequential cycle = one executed stage step of Chunk 21; simulated model cycles, not clock times.

### Configuration & persistence (document format 20)
Pipeline enabled, forwarding, branch policy, memory model (separate/shared), max cycles per Run, trace recording, trace limit; initial registers/data memory text (`R3 = 5`, `[10] = 0x20`) applied by both models on every reset. Applying a change **resets** the processor. Stored in `cpu.pipeline` / `cpu.initial` (undoable `setCpu`); older files load with defaults; stored values are validated/repaired. Run-time state is not stored; statistics are recomputed, and the comparison is marked OUTDATED when program/config/initial state change.

### UI
Pipeline diagram (stage boxes, pipeline registers, stall/forward/flush/redirect chips, click a stage to inspect), cycle timeline, stage inspector, pipeline-register inspector, hazard / forwarding / branch inspectors, cycle inspector (browse any retained cycle), performance + comparison, configuration + 8 example programs.

### Tests
`pipeline-core` (24: slots/registers, stage functions, clock, determinism, pause = run, reset, stop-drain, limits, ring/trace, metrics, initial state), `pipeline-hazards` (37: RAW, both forwarding paths, nearest producer, load-use, no-forwarding, WAR/WAW, taken/not-taken/jump/flush/no side effects, stall policy, structural, priority overlaps, precise faults, HALT), `pipeline-integration` (21: 8 examples vs expected, vs sequential in 5 configurations, all Chunk 21 examples, **400 random programs × 5 configurations** differential vs the sequential engine incl. faulting programs, per-cycle invariants), `pipeline-persistence` (9, incl. timeline), `pipeline-perf` (informational). Mutation checks: disabling the load-use stall, breaking forwarding priority and not flushing ID on redirect are each caught by many tests.

### Limitations
Branch prediction was added in Chunk 23 (below). No out-of-order execution, renaming, speculation (beyond sequential fetch behind a branch), superscalar, caches, interrupts, variable-latency memory or stack; STORE data is consumed in EX (a load feeding a STORE's data stalls like any load-use; no MEM→MEM bypass); the shared-port memory model is a modelled option, not a property of RP-16; cycle counts are simulated, not real time. Browser checks done in Chromium only.

## Chunk 23 — Branch prediction & speculative execution (`src/cpu/predict/`, CPU workspace → pipeline → Configuration)
A bounded, **in-order, single-issue** branch-prediction model on top of the Chunk 22 five-stage pipeline. It is an educational software model, not a commercial CPU: no out-of-order execution, renaming, reorder buffer, superscalar issue, return-address stack or advanced predictors exist.

### Fundamentals
The sequential fetch of Chunk 22 puts two younger instructions in IF/ID behind every branch; a taken branch (resolved in EX) flushes them. A predictor guesses, **at fetch**, (1) whether the branch will be taken and (2) where to fetch next. Fetch follows the guess; EX computes the real outcome; if the **predicted next PC ≠ actual next PC** the younger (wrong-path) instructions are discarded and fetch is redirected. The *predicted path* is speculative; only the *architecturally verified path* (instructions that survive to WB/MEM) changes registers, flags or memory.

### Architecture (files)
`config.ts` (kinds, limits, validation, validated import) · `btb.ts` (Branch Target Buffer) · `direction.ts` (static + one-bit + two-bit) · `predictor.ts` (`BranchPredictor`: predict / resolve / recovery bookkeeping / stats / inspect / reset / export / import; bounded logs) · `compare.ts` (same program under every predictor + the sequential reference) · `examples.ts` (10 programs). Engine integration is in `pipeline/engine.ts` (IF prediction, EX resolution, recovery, commit-time training) and is **entirely inactive when the predictor kind is `none`** — the Chunk 22 behaviour and numbers are unchanged (asserted).

### Prediction at fetch (IF sees only the PC — no decoded information)
1. BTB lookup. Miss (invalid entry / tag mismatch) → **fallback: fetch PC+1**; no direction policy is consulted (targets are never invented).
2. Hit on a **jump** → predicted taken, next PC = BTB target (every enabled policy).
3. Hit on a **conditional branch** → the direction policy answers; taken → BTB target, not taken → PC+1.
4. A BTB target outside instruction memory is rejected (counted as an *invalid-target* event) and fetch falls back to PC+1.
The record (`Prediction`: id = instruction id, address, policy, BTB lookup, predicted direction/target/next PC, source, history index and counter state) is attached to the fetched instruction (IF/ID → ID/EX entries) and travels with it — there is no global "current prediction". Several unresolved predictions can be in flight (up to the branches in IF/ID, ID/EX and EX); because branches resolve in order in EX, no checkpointing is needed. Architectural PC/registers are never written with a predicted value (the engine's fetch PC is separate from committed state).

### Static policies
Always not taken (PC+1) · Always taken (BTB target; BTB miss → sequential fallback) · BTFNT (absolute target ≤ own address ⇒ backward ⇒ taken; ISA targets are absolute, so the sign of a displacement is the comparison *target ≤ PC*; BTB miss → sequential fallback). Because IF cannot know an instruction is a branch without decoding, static policies act only on branches the BTB already knows — a branch's **first** execution is always a BTB miss. Unconditional jumps that hit the BTB are fetched from their target under every policy.

### One-bit and two-bit predictors
Table index = `PC mod tableSize` (power of two, default 64), **untagged**: branches whose addresses are equal modulo the table size **alias** and share/disturb one entry. One-bit: entry = last outcome. Two-bit counter 0 SNT · 1 WNT · 2 WT · 3 ST, predict taken iff MSB set:

| state | taken → | not taken → |
|---|---|---|
| 0 SNT | 1 | 0 (saturates) |
| 1 WNT | 2 | 0 |
| 2 WT | 3 | 1 |
| 3 ST | 3 (saturates) | 2 |

Defaults: one-bit initial 0 (not taken), two-bit initial 1 (weakly not taken); both configurable; Reset restores them. Every run/comparison starts from a cold predictor.

### Branch Target Buffer
Direct-mapped, tagged, default 16 entries (power of two, 1–4096). `index = PC mod entries`, `tag = PC >> log2(entries)` — all remaining bits, so a tag match is an exact address match (an index match alone is never a hit). Lookup results: `hit`, `tag-mismatch`, `invalid-entry` (the latter two are misses). Update on resolution: `insert` / `refresh` / `retarget` / `replace` (collision: the newer branch evicts the older one — logged). Trained with the architectural target of **every** resolved branch/jump (taken or not), never from wrong-path instructions. No associativity or LRU is implemented.

### Resolution, misprediction, recovery
EX uses the Chunk 22 branch logic unchanged (forwarded flags, `branchTaken`); no second comparison engine. Direction and next PC are distinct: outcomes are `correct-taken`, `correct-not-taken`, `incorrect-taken`, `incorrect-not-taken`, `incorrect-target`, `invalid` (a taken prediction attached to a non-branch; never counted correct). **Recovery** is triggered only by a next-PC mismatch: a branch whose target equals PC+1 with a wrong direction is an *incorrect prediction without a recovery*. On recovery the 2 younger instructions (ID and IF) are flushed, fetch resumes at the actual next PC, older instructions are untouched, and a `RecoveryRecord` (mispredicted branch, predicted/actual next PC, flushed instructions, penalty, resume address) is stored. Priority: the EX redirect outranks load-use / data stalls and fetch decisions (Chunk 22 priority table, unchanged); a WB terminal or an older MEM fault outranks a branch resolution (the branch is then flushed and never resolves).

### Speculative state and commit rules
An in-flight instruction is *normal/speculative* while younger than an unresolved branch, *validated* once all older branches have resolved correctly, *invalidated* when flushed (kept for one cycle as a tombstone), *completed* when it reaches WB, *committed* when WB applies its register/flag write (stores commit in MEM). **Why wrong-path stores cannot write memory:** a branch resolves in EX; at that moment the younger instructions can only be in ID and IF — MEM (the only stage that writes data memory) holds instructions *older* than the branch. Verified on every recovery of every example and predictor (`predict-integration`: only ids lower than the branch id are in MEM/WB when it resolves; flushed ids never write registers/flags/memory or complete).

### Training policy
Direction table: updated **once per resolved conditional branch** (at commit of the EX cycle, so only surviving branches train); jumps do not train it. BTB: updated once per resolved branch or jump. Wrong-path (squashed) branches train nothing. Because training happens at EX, a younger branch predicted in the next two cycles sees the *not-yet-updated* state ("delayed update"); this is deterministic and documented.

### Statistics (all from the engine's events)
`resolved` = control-flow instructions resolved in EX (wrong-path ones never resolve). **Accuracy = correct ÷ resolved × 100**, **misprediction rate = incorrect ÷ resolved × 100**, **BTB hit rate = BTB hits ÷ BTB lookups × 100** where lookups = resolved control-flow instructions (hit = their fetch-time lookup hit; the raw `fetchLookups/fetchHits` of every fetch are shown separately because most instructions are not branches). Also: conditional vs jump split, taken/not-taken breakdown, predictions made, squashed (wrong-path BTB hits), fallback predictions, invalid events, BTB insert/refresh/retarget/replace, trainings, **recoveries** (next-PC mispredictions), flushed instructions and **recovery cycles** (one lost slot per discarded instruction; a cycle is counted once). Identities tested: `cycles = completed + 4 + stalls + recoveryCycles` (default config), `predictionsMade = btbHits + invalid + squashed + inFlight` on every cycle, `fetched = completed + flushed + faulted + inFlight`. Zero-event cases give `—`, never NaN. CPI/IPC come from the existing pipeline metrics.

### Configuration, persistence, limits
`PipelineConfig.prediction` = kind (`none`, `always-not-taken`, `always-taken`, `btfnt`, `one-bit`, `two-bit`), `btbEntries`, `tableSize`, `initialBit`, `initialCounter`, `eventLimit`. Prediction requires branch policy `flush`. A change is applied with a **reset** (never mid-run), so in-flight records can never be corrupted. Stored in the document (format **21**, `cpu.pipeline.prediction`); older files load with prediction off; the predictor block is imported/validated separately (unknown fields dropped, invalid → defaults with a repair note). Program, processor or predictor changes mark the predictor-comparison results **outdated**. All logs (events, training, BTB updates, recoveries) are bounded ring buffers (default 2000); tables ≤ 4096 entries; runs are bounded by the cycle limit. Simulation results and logs are run-time only and are not saved in the document (re-running reproduces them exactly — tested).

### UI
Pipeline configuration → predictor selection (kind, BTB/table size, initial states, log capacity) and an active-configuration summary; bottom tabs **Prediction accuracy**, **Branch history** (index, old state, actual, new state), **BTB** (entries + update/replacement events), **Recovery**, **Prediction timeline** (prediction / resolution / correct / misprediction / recovery / BTB update / training), **Predictor comparison** (all five predictors + none on the loaded program); the pipeline diagram shows prediction and recovery chips. Ten example programs (Prediction 1–10) are in the configuration panel.

### Measured results (default configuration; cycles for none / always-NT / always-T / BTFNT / one-bit / two-bit)
| Example | completed | cycles | correct of resolved (predictors, same order minus none) |
|---|---|---|---|
| 1·2 mixed branches | 32 | 50 / 44 / 50 / 44 / 44 / 46 | 9·6·9·9·8 of 13 |
| 3 backward loop | 28 | 46 / 46 / 36 / 36 / 36 / 36 | 1·6·6·6·6 of 8 |
| 4 repeated pattern | 44 | 86 / 86 / 54 / 72 / 54 / 54 | 1·17·8·17·17 of 20 |
| 5 alternating | 71 | 109 / 109 / 93 / 91 / 103 / 103 | 7·15·16·10·10 of 24 |
| 6 BTB miss & training | 8 | 16 all | 1 of 3 all |
| 7 misprediction | 12 | 20 / 20 / 20 / 22 / 22 / 22 | 2·2·1·1·1 of 4 |
| 8 wrong-path store | 7 | 13 all | 0 of 1 all (data[10]=data[11]=0, data[12]=77) |
| 9 multiple branches | 26 | 38 / 38 / 42 / 38 / 40 / 40 | 5·3·5·4·4 of 9 |
| 10 combined | 50 | 72 / 72 / 68 / 68 / 68 / 68 | 2·4·4·4·4 of 9 |
Observations that are measured, not assumed: a predictor is not always faster (always-taken is slower than none on 9, equal on 1·2); on the alternating pattern both dynamic predictors lag the pattern and are wrong most of the time. Final registers, memory, flags, PC and the committed instruction sequence are identical to the sequential reference for every example × predictor × 4 pipeline configurations.

### Tests (Chunk 23): `predict-units` 31 · `predict-integration` 28 (incl. 300 random programs × 6 settings × 3 configurations vs the sequential engine, per-cycle wrong-path side-effect and accounting checks, 1-entry BTB/table stress) · `predict-examples` 14 · `predict-persistence` 4. Format assertions in cpu-/pipeline-/digital-persistence updated 20 → 21. Full suite: 77 files, 1319 tests passing; `tsc --noEmit` and `vite build` clean.

### Limitations
Single-issue in-order only; branch resolution only in EX; direction predictors are untagged (aliasing is real and shown); BTB is direct-mapped (no set-associativity/LRU); no return-address stack, no tournament/perceptron/neural predictors; BTB is cold at every reset; a mispredicted branch always costs the number of valid wrong-path instructions flushed (≤ 2); the shared-memory-port model can make fewer than 2 wrong-path instructions exist (the cycle identity is asserted for the default configuration only); prediction is incompatible with the `stall` branch policy; results/logs are not saved in the document; instruction addresses are 16-bit; Firefox/Safari/touch untested (checked in headless Chromium only).


## Chunk 24 — Out-of-order execution, register renaming & reorder buffer (`src/cpu/ooo/`, CPU workspace → Mode → Out-of-order)

A third processor model next to the sequential (Chunk 21) and five-stage pipelined (Chunk 22/23) models. **In-order** fetch, decode, rename and dispatch (ONE instruction per cycle); **out-of-order** issue, execute and complete; **in-order** retirement. IPC therefore cannot exceed 1.

**Structures** (one file each): `prf.ts` physical register file (width-checked values, ready/allocated bits) and FIFO free list (double allocation/release throws); `rename.ts` speculative RAT, separate committed map, renamed flags, branch checkpoints; `rob.ts` circular ROB (8/16/32, head/tail/count, exception status, old+new physical register per entry); `lsq.ts` load/store queue with the memory-ordering rule; `engine.ts` (`OooCpu`) the cycle engine; `metrics.ts`, `compare.ts` (sequential vs pipelined vs OoO), `examples.ts` (ten examples), `config.ts` (validated/imported configuration).

**Cycle order:** retire → complete (branch resolution, address generation, ONE CDB broadcast, oldest first) → issue (scheduler) → memory start → dispatch → rename → decode → fetch. Complete at cycle c ⇒ retire at c+1 at the earliest. A broadcast wakes dependants in the same cycle (no speculative wake-up). Issue at I ⇒ execute I+1…I+L ⇒ complete ≥ I+L+1. Units (INT×n, one BRANCH, AGU×n) are not pipelined and stay busy while a finished result waits for the CDB.

**Reused, not duplicated:** `decode`, `generateControl`, `runAlu` (the only arithmetic), `branchTaken`, `fetchStage`, `Ring`, and the Chunk 23 `BranchPredictor` (BTB-driven fetch; trained ONCE per branch, at retirement; squashed predictions train nothing).

**Renaming & flags:** sources are read from the RAT before the destination is renamed; the old physical register is freed only when the renaming instruction retires; the flag resource is renamed (tag = producing instruction) and committed in order. Rename stalls (cause recorded: `rob-full`, `phys-regs`, `checkpoints`, `dispatch-blocked`) never corrupt the map; dispatch stalls with `rs-full` / `lsq-full`.

**Memory model (conservative, single core, sequentially consistent):** stores are buffered and write data memory only at retirement (squashed stores never write); a load proceeds only when every older store address is known; the youngest older store with the same address forwards its value (1 cycle) or, with forwarding off, the load waits for that store to retire; loads may pass older stores to different known addresses; one memory access starts per cycle.

**Branches & recovery:** branches resolve in program order (only the oldest unresolved branch may issue). A misprediction (predicted next PC ≠ actual) squashes everything younger (ROB, RS, LSQ, units, pending memory operations, front-end latches), returns the squashed physical registers to the free list, restores the RAT and flag map from the branch checkpoint and redirects fetch. Recovery penalty = cycles from the recovery until the first correct-path instruction is renamed.

**Exceptions:** recorded in the ROB entry (fetch fault, illegal instruction, bad data address, PC overflow), delivered only at the head: older instructions have retired, the faulting instruction and everything younger are squashed (never committed), the processor is `faulted` with the faulting address; Reset recovers.

**Metrics** (all engine counters; definitions in `metrics.ts`): fetched/decoded/renamed/dispatched/issued/completed/retired/squashed/faulted, stall cycles by cause, CDB conflicts, memory-order stalls, forwards, recoveries and recovery cycles, exceptions, IPC/CPI from retired instructions only, average occupancy and utilisation (average ÷ capacity; units: busy unit-cycles ÷ (units × cycles)).

**UI:** toolbar *Mode* selector (Sequential / Pipelined / Out-of-order — all three work), right-dock *Out-of-order* tab (all sizes, latencies, scheduler, forwarding, predictor, limits, initial state), architecture diagram of the implemented components only, bottom tabs: Timeline (F D R S h w I X M b **C** · **T** ✗ !; complete and retired shown distinctly), Rename map, Physical registers, Reorder buffer (head highlighted), Reservation stations, Execution units, Memory order (forwarding events), Events, Performance (+ three-model comparison with stale detection), Examples (Load / Run on the engine).

**Persistence:** document format **22** adds `cpu.ooo` (validated on import; invalid blocks are repaired to defaults without discarding the rest; pipelined and out-of-order modes are mutually exclusive). Only configuration and the initial-state TEXT are stored; PRF, ROB, queues, predictor tables and traces are run-time state, rebuilt by Reset.

**Limits (untrusted input):** physical registers ≤ 128, RS ≤ 16, LSQ ≤ 32, checkpoints ≤ 16, latencies ≤ 8, units ≤ 4, cycles ≤ 10 000 000 per run (default 100 000), trace ≤ 100 000 instructions and event log ≤ 20 000 (both bounded rings); a 64-cycle no-progress watchdog turns an internal deadlock into a reported fault.

**Not implemented / limitations:** single dispatch and single retirement per cycle (no superscalar), no SMT/multicore/caches/coherence/weak memory/OS/HDL; no speculative wake-up (dependent ops are ≥ L+1 cycles apart); non-pipelined execution units; branches resolve in order; a program filling instruction memory to address 65535 reports `invalid-pc` instead of `pc-overflow` for the fall-through (extreme edge); the model is educational and does not claim to represent any real microarchitecture or hardware. Browser checks were done in headless Chromium only.

### Tests (Chunk 24): `ooo-units` 19 · `ooo-integration` 40 (incl. 300 random programs × 4 configurations × per-cycle invariants vs the sequential engine) · `ooo-examples` 25 · `ooo-persistence` 7. Format assertions in cpu-/pipeline-/digital-/predict-persistence updated 21 → 22. Full suite: 81 files, 1410 tests passing; `tsc --noEmit` and `vite build` clean.

## Chunk 25 — Superscalar architecture & multiple-issue execution (`src/cpu/ooo/`, `docs/superscalar-architecture.md`)

The Chunk 24 out-of-order engine widened to a real two-way machine (no second engine). Width settings (fetch, decode, rename/dispatch, issue, retire, result buses, memory ports; each 1..2, branch units fixed at 1, optional pipelined units) with *Scalar* and *Two-way* presets; defaults reproduce Chunk 24 exactly. Fetch packets, sequential in-packet rename, packet-partial rename/dispatch, multi-issue, multi-completion with result-bus arbitration, multi-retire with precise exceptions, per-branch checkpoints. Every unused issue slot is classified (structural / control-flow / data / memory-ordering / front-end) and `slots = issued + unused` is checked every cycle. UI: Superscalar overview (two lanes), Dashboard (IPC, issue/retire width, ROB occupancy, histograms, utilisation, stall causes, scalar-vs-two-way comparison), Superscalar examples (16), width/preset controls and a simulation-speed selector. Document format **23**. Measured two-way speedups are modest (1.03x to 1.60x on the supplied programs); the UI never claims 2x.

### Tests (Chunk 25): `ss-config` 13 · `ss-frontend` 28 · `ss-backend` 43 · `ss-performance` 31 · `ss-equivalence` 10 (8 configurations x 250 random programs vs the sequential model). Format assertions updated 22 -> 23. Full suite: 86 files, 1535 tests passing; `tsc --noEmit` and `vite build` clean; headless-Chromium smoke test: 0 console errors.

## Chunk 26 — Memory hierarchy & CPU cache architecture (`src/cpu/mem/`, `docs/memory-hierarchy.md`)

A configurable cycle-accurate hierarchy (L1 instruction cache, L1 data cache, unified L2, main memory with real data; L3 not available) integrated into the out-of-order engine; off by default, in which case behaviour is bit-identical to Chunk 25. Word-addressed (no byte accesses/endianness in this ISA). Power-of-two geometry with tag/index/offset decoding; LRU/FIFO/seeded-random replacement; write-back/write-through x write-allocate/no-write-allocate; bounded queues, miss registers with request merging; fetch through the I-cache with real stalls, loads through the D-cache, stores at retirement only; non-inclusive policy; flush/invalidate/write-back maintenance; per-cache metrics and an AMAT estimate shown beside the observed latency; six workloads with variants. UI: CPU workspace (out-of-order) tabs Memory hierarchy, Cache lines, Address decoder, Memory requests, Memory dashboard, Memory workloads, plus hierarchy controls in Configuration. Document format 24.

**Not implemented:** coherence/MESI, multicore, virtual memory/TLB, prefetching, DRAM modelling, L3, inclusive/exclusive policies.

### Tests (Chunk 26): `mem-core` 32 · `mem-integration` 36 · `mem-workloads` 20 · `mem-persistence` 6 · `mem-perf-ui` 4.

## Chunk 27 — Virtual memory & address translation (`src/cpu/vm/`, `docs/virtual-memory.md`)
Multi-level page tables stored in simulated memory, a table walker with per-level diagnostics, multiple isolated address spaces, R/W/X/U permissions with write-xor-execute, accessed/dirty bits, a frame allocator, transactional map/unmap/protect, precise page faults in the out-of-order core with real resolution and optional demand allocation, virtual instruction fetch and data access, address-space switching, persistence (format 25) and a Virtual Memory workspace (dashboard, configuration, address spaces, translation inspector, page-table viewer, frames, fault centre, trace, overhead measurement).

**Not implemented:** TLB (Chunk 28), page replacement/swap, an operating system, multi-core, byte-granular access. Walk costs are modelled (entry reads bypass the caches).

### Tests (Chunk 27): `vm-core` 33 · `vm-integration` 15.
