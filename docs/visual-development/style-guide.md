# Engineering park style guide

Candidate for human review with the [connected Build, Test, and Package fixture](../../references/visual-development/machine-studies/slice-overview.png).

## Machines

- Give each job category a distinct silhouette tied to a visible mechanism. Leave clear sightlines from front and three-quarter views. Mount rods, rollers, motors, bezels, and separate housings on visible seats, bearings, brackets, or flanges.
- Use a 2.60 × 2.40 m base profile and a fixed height envelope up to 4.80 m. Center the origin on the contact plane, face Blender −Y, and export +Y up for Three.js. Put the stone pads in the scene. See the [asset contract](architecture.md#machine-contract-v1-proposal).
- Use broader curves on the free edges of enamel castings. Stop those curves before the mating faces, and keep the edge breaks on plates, seams, and fasteners small. Give a fitting on a curved casting a shaped saddle or a machined flat. Let adjacent housing faces meet at a consistent seam, with a foot, gasket, or fastener where it explains the assembly.
- Use matte painted metal, sparse brass, and transparent panels only where they reveal a mechanism. For the fixture, transparent parts avoid solid cast shadows.

| Surface | sRGB | Finish |
|---|---|---|
| Ivory enamel | `#E3D8BF` | Roughness 0.62, metallic 0.04 |
| Teal enamel | `#487F7A` | Roughness 0.56, metallic 0.08 |
| Brass fittings | `#B88C50` | Roughness 0.46, metallic 0.35 |
| Cast bases and brackets | `#344B4D` | Roughness 0.67, metallic 0.13 |
| Tool steel | `#929E97` | Roughness 0.46, metallic 0.26 |
| Terracotta accents | `#B76D51` | Roughness 0.67 |
| Limestone pads | `#B9B39D` | Matte, with darker joints |
| Meadow | `#96A771` | Muted green with varied planting |

## Connections and setting

- Use Ø0.68 m teal tubes with a Ø0.56 m bore, Ø0.86 m machine flanges, and an unobstructed 0.50 m straight approach. Center machine mating faces at x ±1.05 m, y 1.955 m, z 0 in Three.js. Register the local mounting panel or boss to the connector axis. Use a short clear section and brass unions where a pipe run benefits from a visible joint.
- The calibration slice spaces machines 4.45 m apart on low stone pads with a stepping-stone path. Keep trees behind the machines and use small flower clusters near path edges. Leave open space at pipe and display sightlines.
- Render with an orthographic three-quarter overview, warm directional daylight, cool fill, and contact shadows. Use a fixed 5.4 m vertical span for single-machine three-quarter shots, and 8.15 m for the connected overview at 1440 × 900. Keep bloom and depth of field off.

## Dashboard feedback

- Keep the dashboard's high-contrast system type, dynamic text, status colors, and progress ticks. Fit the instrument to each model's declared opening. Check long job names and overview legibility with viewer labels or tooltips before integration.
- Use runtime text and indicators to distinguish status. Keep lamp colors and mechanisms neutral in the export. Accept only real provider evidence for job or artifact semantics. The slice has a labeled unknown timing state and one illustrative capsule in the link into Test.
- Give each motion a grounded mechanical cause and a named pivot with a documented range. Stop motion when a job stops and honor the movement preference. Allow the renderer to update text independently of motion. The authored studies use static rest poses while state-dependent bindings are evaluated.
