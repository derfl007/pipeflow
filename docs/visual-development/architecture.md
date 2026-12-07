# Proposed architecture and asset contract

This Phase 1 proposal is ready for review. The dimensions below are a starting specification for Blender blockouts. Phase 2 verifies the export and import path, Phase 3 checks the proportions in context, and Phase 4 approves the reference machine and freezes the production contract before the asset library expands.

## Ownership and integration

| Blender author | Application integration |
|---|---|
| Model interchangeable machines, housings, fittings up to the mating plane, optional mechanical clips, and optional scenery modules. Provide editable sources, runtime exports, and provenance. | Validate and cache exports, resolve the asset catalog, place machines and scenery, route connections, bind job data to displays and animation, and render and test the result. |
| Keep machines self-contained and scenery modular. Model stone pad kits separately if desired. | Generate variable-length tubing, junction placement, ground and pad placement, planting, signage, and interaction targets. Provide temporary procedural machines or GLBs that expose the same contract. |

Use an asset catalog keyed by stable IDs such as `machine.build.standard`. Map semantic roles to those IDs independently of mesh files. The catalog entry carries the contract version, kind, runtime GLB URL, clearance envelope, port declarations, and any optional animation bindings. Keep the GLB as the source of node transforms. The catalog supplies routing intent and behavior, so Blender coordinates do not need to be maintained twice. Environment entries use the same loading path with their own placement dimensions. Store source path or handoff reference, author, license, third-party inputs, Blender version, and export notes alongside the catalog record. Keep source files outside the public directory and document their location if stored separately.

The existing provider adapter and UI continue supplying data. Derive job role, state, and supported relationships before producing a deterministic layout. Scene composition consumes that layout and binds the catalog assets. The Three.js renderer owns the camera, picking, materials, lighting, and the frame loop. The procedural and GLB implementations expose equivalent anchors and runtime bindings. A same-profile replacement changes the GLB or catalog entry and requires zero application code edits. Unsupported or invalid exports resolve to a procedural fallback with the same port profile and readable job information.

## Machine contract v1 proposal

All positions are root-local. Blender uses Metric with Unit Scale 1. One Blender unit equals one meter and one Three.js unit. Center the origin on the pad contact plane between the machine feet. Face Blender `−Y` toward the viewer, with `+Z` up and `+X` to the machine's right when viewed from the front. Export with **+Y Up**. In Three.js the mapping is `(x, y, z) → (x, z, −y)`, so the front is `+Z` and up is `+Y`. The placement group applies world position and yaw. The asset root keeps identity local rotation and scale.

| Standard profile | Proposed value |
|---|---|
| Footprint and static envelope | 2.60 m wide × 2.40 m deep, centered at the origin. Static height up to 4.80 m. Include bezels, feet, and fixed fittings in the envelope. Keep contact surfaces at ground level and give the pad to scene composition. |
| Moving clearance | Stay within the footprint in plan for the first profile. Declare the actual maximum moving height up to 7.60 m, including effects that need clearance. Keep declared bounds stable during state updates. Discuss larger assets before modeling them. |
| Primary mating centers | `PORT_IN_01` at Blender `(−1.05, 0, 1.955)` and `PORT_OUT_01` at `(+1.05, 0, 1.955)`. In Three.js these become `(±1.05, 1.955, 0)`. The planes correspond to the existing endpoints when the bottom of the current machine base is treated as ground. |
| Circular pipe and coupling | Tube outside diameter 0.68 m, nominal clear bore 0.56 m, and machine-side flange outside diameter 0.86 m. Place the Empty at the center of the outer mating face. The asset owns the flange behind that plane and the runtime owns the tube beyond it. Keep a straight approach of at least 0.50 m beyond each face clear of protrusions that intersect the tube or coupling. |
| Orientation and tolerance | The Empty's Blender local `−Y` points out of the machine along `−X` for input or `+X` for output. Its local `+Z` points up. Three.js reads outward from the exported node's local `+Z` and up from local `+Y`. Proposed fit checks allow 0.01 m position or diameter error and 1° direction error. |

The primary ports serve standard and fallback machines. Reserve suffixes `02`, `03`, and so on for declared additional ports with known roles and positions. The router may serve several edges through a shared manifold off the primary port. Port count specifies geometry. Dependency or transport meaning comes from the pipeline model.

### Node and material names

Names are case-sensitive and unique per export. Use ASCII letters, digits, and underscores. Keep reserved names stable across variants. Descriptive names such as `BODY_HOUSING` and `PART_RAM` are free for static and movable geometry. Resolve reserved names within each instance, so duplicate asset instances remain independent.

| Node | Definition |
|---|---|
| `MCH_ROOT` | Required Empty at the pad contact origin. Parent all exported machine nodes to it. Keep anchors and indicator attachments static under this hierarchy. |
| `PORT_IN_01`, `PORT_OUT_01` | Required Empty nodes at the mating faces with axes as specified above. |
| `DISPLAY_MAIN` | Required Empty centered on the screen face. Blender local `+X` points screen right, `+Z` points screen up, and `−Y` points out of the screen. The default opening is 1.80 × 0.70 m and stays fully visible from the front. The catalog may declare another opening size for a variant. Leave the bezel opening clear or place an opaque backing fully behind the plane. The runtime fits and offsets a screen plane toward the viewer to avoid z-fighting. |
| `STATUS_LAMP` | Required visible lens mesh with one dedicated `MAT_STATUS_LENS` material. Default tint is neutral with minimal emission. The runtime controls tint and emission on a per-instance material and supplements color with text or a symbol. Keep the lamp separate from the housing. |
| `PIVOT_<NAME>` | Optional Empty at the wheel axle, hinge, or actuator guide. Parent moving meshes to it and record the local movement axis, rest pose, and travel or angle limits for runtime-driven movement. Keep the pivot at unit scale. |
| `ENV_ROOT` | Root Empty for a separate scenery export at terrain contact. Use the same axis conventions. Declare footprint and height for placement, with tile dimensions and seams documented for repeatable ground or path pieces. |

Use glTF metallic-roughness materials derived from Principled BSDF. Suggested material slot names are `MAT_ENAMEL_IVORY`, `MAT_ENAMEL_TEAL`, `MAT_BRASS`, `MAT_TERRACOTTA`, `MAT_STONE`, `MAT_GLASS`, and `MAT_STATUS_LENS`. Keep enamel matte and use brass selectively at functional fittings. Default to opaque materials. Use alpha blending sparingly for glass and keep those surfaces separate for browser sorting. Bake necessary procedural inputs to UV textures. Use sRGB for base color and emissive maps and linear data for normal, metallic, roughness and occlusion maps. The reference palette and final finish are subject to Phase 3 review.

### Presentation and movement

The runtime supplies job names, state text, estimate qualifiers, and progress indicators. Preserve the existing unknown timing and over-estimate states. Distinguish a historical estimate from measured completion. Use a readable overview label or existing tooltip when a machine screen is too small to read. Keep signs, text, and status colors editable at runtime.

A static machine is valid. For scripted motion use a declared pivot binding with axis and limits. For Blender-authored movement use object transform clips with reserved names `running_loop`, `success_once`, and `failure_once`. All are optional. Start from an intentional rest pose, make the loop seamless, and keep the root and attachment nodes out of animation tracks. Assign one owner per animated transform. The state controller starts the running loop only for running jobs, stops it when the state changes, and triggers optional one-shots once on observed transitions. Polling the same state or loading a historical run should not replay completion or failure. Preserve the user's speed and motion settings. Timers and status updates continue when motion is disabled.

Use the current normalized states pending, running, success, failed, and stopped. Manual, blocked, skipped, cancelled, and retry presentations require explicit source metadata before live display. The lab can simulate them using fixture data. Render confirmed dependencies, inferred stage relationships, and unknown ordering according to their provenance. A capsule can illustrate activity only with a documented meaning. An actual artifact transfer requires a source event.

### GLB delivery and runtime checks

Deliver a self-contained glTF 2.0 Binary `.glb`, the editable `.blend` with resources packed or supplied alongside, and front, side, and three-quarter previews. Export the asset collection including its Empties, UVs and normals, PBR materials, embedded textures, and any intended clips. Exclude lights, cameras and authoring helpers. Start with an uncompressed export and core glTF materials. Adopt optional extensions or decoders only after verifying the bundled loader and measuring the benefit. Record the Blender version and export settings so the same source can be exported again.

Phase 2 should prove the transform convention with an asymmetric calibration asset and check round-trip naming, the front-facing display, and mating axes. Validate mesh bounds and motion clearance, node and clip names, expected materials, and unit scale. Use the installed Three.js version of GLTFLoader and its dependencies. The local server currently serves a flat public directory and two Three.js modules. Add a scoped same-origin asset and vendor route with explicit content types and check texture loading under the current content security policy in both browser and Electron. Embedded GLB textures may need `blob:` under `img-src` depending on the decoder path.

Cache immutable templates and share geometry and static materials. Give each instance its own animation state, display texture, and lamp material. Dispose instance-owned resources during teardown and release shared resources only when their cache ownership ends. Guard asynchronous loads against stale scene selections. Keep the current asset or fallback visible while a replacement loads.
