# Progress and handoff

Current gate: Phase 1 plan review.
Repository assessment: complete.
Art direction approval: pending.
Reference machine approval: pending.

| Phase | Status | Evidence / output |
|---|---|---|
| 1 Assessment | Complete, plan review pending | [Plan](visual-development-plan.md), [asset contract](architecture.md), [Blender guide](blender-asset-guide.md), [live demo screenshot](../../references/visual-development/phase-1-live-demo-overview.png) |
| 2 Infrastructure | Pending approval to proceed | |
| 3 Art direction | Pending | |
| 4 Reference machine | Pending | |
| 5 Asset library | Pending | |
| 6 Dynamic world | Pending | |
| 7 Review | Pending | |
| 8 Refinement | Pending | |

## Phase 1 handoff

- **Decision.** Keep Three.js and the current application flow. Blender assets and procedural stand-ins share a versioned machine profile for geometry, ports, display, lamp and motion. The initial dimensions are proposed for blockouts and need a round trip and in-scene fit check.
- **Commands.** `npm run check`, `node --check public/scene.js`, and `node --check public/workshop.js` passed. `git status --short` reported that the workspace lacks a Git repository. Inspected the reference images using ImageMagick previews.
- **Live evidence.** Started the server on an ephemeral loopback port with `PIPEFLOW_DATA=/dev/null`, using Playwright from the neighboring `ipcp-headless` checkout. Ran headless Chromium with SwiftShader, used the repository and pipeline selectors for running demo 2841, waited for the populated job payload and canvas, and captured the scene element at the default overview. Viewport 1500 × 980, DPR 1, capture 1196 × 541. The animation clock was live. This was an assessment capture alongside the supplied screenshot, with different run and camera framing.
- **Findings.** Preserve the pneumatic identity, interactive screens, playful mechanical motion and stage grouping. Review tall loops, faint stage titles, repetitive silhouettes and flat scenery in the vertical slice. Chromium logged the existing external font CSP violation and the fallback from removed `PCFSoftShadowMap` to `PCFShadowMap`.
- **Limitations.** Blender was absent from PATH. The GLB round trip, full interaction regressions, Electron rendering, fixed-time evidence and performance budgets are unverified. Provider APIs were outside the demo smoke check. No performance numbers were recorded.
- **Next gate.** Stop for plan review. If approved, Phase 2 starts with deterministic capture and Blender export/import calibration. No source or runtime implementation was edited.

## Build machine collaboration

- **Ownership.** The user will design and manually model the production machines in Blender, starting with Build. The assistant will advise on geometry, materials, origins, pivots, and anchors, then validate the user's GLB in the visual lab and handle Three.js integration, live displays, indicators, and state-dependent motion. Review proportions and finish together using runtime renders.
- **Reference review.** Inspected ImageMagick previews of the Phase 1 live capture and reference sheets 01, 03, 06, and 07. The concept sheets suggest a rounded housing around an exposed mechanism and prominent side collars. In the live overview, tall pipe loops compete with the machines and the screens are difficult to read. Use the existing capture as qualitative evidence while Phase 2 establishes the fixed-camera baseline.
- **Proposed first session.** After plan approval, begin Phase 2 with a deterministic single-machine fixture, fixed overview and close-up cameras, and an asymmetric GLB calibration using the [proposed contract](architecture.md#machine-contract-v1-proposal). Verify ground contact, export axes, both pipe joints, display placement, and a movable ram parent. As a Blender sketch, the user can explore an assembly press with feet, a rounded housing around an open work bay, a bed and sliding ram, side collars, a front bezel and a separate lamp. Review the silhouette and ram travel from front, side, and three-quarter views before finish work. See the [Blender guide](blender-asset-guide.md) for setup and handoff.
- **Open checks and gates.** `command -v blender` still found no Blender executable on this host. Calibration can use an uncompressed export from the user's Blender installation. The lab baseline and GLB round trip are pending. Phase 3 still requires human approval of the rendered vertical slice and style guide, and Phase 4 requires approval of the reference machine before expanding the library.
