# Engineering park kit

Original geometry authored for Pipeflow from the approved engineering park references. The kit contains no third-party meshes, fonts, or textures. The reference illustrations were used for shape and material guidance and are absent from the export. The source and export are part of this repository and carry its existing terms.

- [Editable model definitions](../../public/park-kit-models.js) use metre-scale Three.js profiles, extrusions, and assemblies.
- [Runtime GLB](park-kit.glb) contains the bench kit, source, buffer, collector, depot, and sign furniture. Run `node assets/park/export.mjs` from the repository root with its installed Three.js dependency to regenerate the file. The export excludes cameras, lights, labels, and machine data.
- [Route fitting and rendering](../../public/pneumatic-kit.js) instantiate the kit, size straight spans in metres, register elbows and junction sockets, and attach animated liquid to inspection sections. [Scene layout](../../public/scene.js) keeps the existing stage and lane relationships. The runtime can construct the same kit from source if the GLB is unavailable.
- [Meadow models](../../public/park-scene.js) use original editable contours and seeded placement for terrain, limestone, trees, groundcover, and flowers. The same geometry serves the job, pipeline, and repository views.

| Piece | Mating dimensions and orientation |
| --- | --- |
| Sleeve and glass | Local +Y along the pipe. Unit length and Ø0.68 m jacket. Sleeve bore Ø0.56 m. Scale length to the route. |
| Elbow | 90° in local XY, Ø0.68 m jacket, 0.72 m centerline radius. Register the incoming and outgoing tangents to the straight sleeves. |
| Union | Local +Y along the pipe. Gasket and bolted brass ring centered on the joint. |
| Branch and merge | Cast junction at the route center, with sleeve sockets and unions facing the active layout directions. A dark cradle and stone footing meet the junction from below. |
| Source, buffer, and collector | Local up +Y, front +Z. Matching side sockets have mating faces at x ±0.80 m and y 1.955 m above the mounting datum. A separate blanking cap closes each unused socket. |
| Transfer sight glass | A lightly tinted sleeve with two highlights spans directly between the end fittings. Its liquid core appears on the active side of a buffer. |

Activity bands advance along the inspection window at 1.15 m/s at default speed with a 0.88 m repeat. The coordinate includes straight distances and elbow arc lengths. Standby uses a steady fill, and disabling motion freezes the active pattern. Bands illustrate normalized running activity from the existing stage routing. Artifact movement would require provider events.

The source, buffer, and collector share the tall shell profile with sockets near mid-body. The buffer’s front gauge shows an illustrative held level while the receiving stage is waiting and a lower level while it is drawing. It has no provider reading.
