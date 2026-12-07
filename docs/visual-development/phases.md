# Execution phases

Execute one phase at a time. Read AGENTS.md, art-direction.md, architecture.md and visual-validation.md. Update progress.md at each gate.

## 1 — Repository assessment
Act as a senior creative technologist and technical artist. Inspect the repository, data model, dependency graph, scene generation, assets, materials, lighting, animations, controls, testing and tooling. Compare the current screenshot with the running application if possible. Identify architecture boundaries and visual shortcomings. Propose incremental modernization, tools, risks and measurable acceptance criteria. Write `visual-development-plan.md`. Do not overhaul visuals yet. Stop for plan review.

## 2 — Agentic infrastructure
Implement the visual lab and deterministic fixtures from visual-validation.md. Establish screenshot commands, readiness signaling, fixed cameras and image inspection. Investigate Blender availability and reproducible export tooling. Capture baseline evidence and verify the full modify → render → inspect loop. Document commands. Stop if the loop is blocked; otherwise record readiness.

## 3 — Art direction and vertical slice
Act as art director. Use supplied references and art-direction.md to develop a coherent style guide. Build a representative three-machine scene on stone pads in a stylized meadow, connected by pneumatic tubes. Refine composition, geometry, materials, lighting and readability separately. Save browser screenshots and the approved-candidate style guide. Stop for explicit human approval. If concept art is unavailable, say so and request or use a clearly identified provisional reference.

## 4 — Reference machine
Use one production-quality Blender build machine to verify the proposed asset contract and reproducible source/export workflow. The Blender author provides the structural frame, housing, input/output mechanism, actuators and display mounts. Integrate the export, live display, indicators and state-dependent animations in the viewer. Render multiple views and validate a placeholder-to-production swap in the vertical slice. Document the contract and evidence. Stop for explicit human approval before expanding the machine library.

## 5 — Asset library
Expand the approved benchmark to test, security, package, publish, deploy and generic machines. Distinct functional silhouettes, shared scale/materials/anchors. Develop one asset at a time: concept, model, materials, animation, render, inspect, refine, integrate. Maintain a catalog with previews, metadata and licenses. Avoid merely swapping icons on identical bases. Stop if consistency or performance fails.

## 6 — Dynamic world
Integrate the asset library with the actual pipeline graph. Improve stage grouping, spacing, pneumatic pipe routing, branches/merges, stone pads, natural terrain and event-driven animations. Use transparent inspection sections, brass couplings and capsule motion where semantically justified. Keep scenery outside label and connection sightlines. Preserve dependency semantics, interaction and existing functionality. Test all fixtures and large graphs. Measure performance, inspect overview and close-ups, document trade-offs.

## 7 — Independent review
Start a fresh session with review-prompt.md. Inspect actual renders and compare with approved references. Produce a prioritized review without modifying implementation. Save `visual-quality-review.md`.

## 8 — Continuous improvement
Use the refinement prompt in review-prompt.md. Select one high-impact issue, capture baseline, implement, compare, refine and record. Repeat as needed with bounded iterations. Escalate persistent visual problems to a stronger model or human review.
