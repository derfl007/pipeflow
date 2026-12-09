# Build assembly press

This Blender study uses the proposed machine contract. The open bay shows a hydraulic die over a workpiece. A separate ivory lamp lens, teal bezel and two brass pneumatic flanges provide attachment points for the dashboard.

| Deliverable | File |
|---|---|
| Editable source | [build.blend](build.blend) |
| Runtime export | [build.glb](build.glb) |
| Model generator | [author.py](author.py) |
| Preview | [Before and after](../../../references/visual-development/build-study/comparison.png) |

Dimensions are 2.43 m wide × 2.24 m deep × 4.25 m high. Locally, the feet sit at zero, the mating faces are at ±1.05 m, the bore diameter is 0.56 m, and the screen opening is 1.80 × 0.70 m. `PIVOT_RAM` travels 0.55 m down from its rest pose along Blender −Z or Three.js −Y. Its crosshead and brass sleeves slide along the two guide rods, which are seated in the tool bed and upper support. The die clears the workpiece by approximately 4 mm at full stroke. The instrument head sits on a cast saddle and two mounting feet. [Head mount comparison](../../../references/visual-development/build-study/head-mount-comparison.jpg) · [Rear and guide detail comparison](../../../references/visual-development/build-study/detail-comparison.jpg)

Authored by Codex for Pipeline Viewer. All geometry and materials were created for this study using the repository’s [concept references](../../../docs/visual-development/reference-guide.md). The files contain no external meshes or textures. The repository has no declared distribution license for the asset.

## Rebuild

Blender 5.3.0 produced the editable file and an uncompressed glTF 2.0 binary with +Y up, baked modifier geometry, metallic-roughness materials, named nodes, and custom properties. The press uses a movable pivot for runtime control. Running the generator rewrites both files from its parametric source. Save manual Blender edits separately before regenerating.

```sh
flatpak run --command=blender org.blender.Blender --background \
  --python-exit-code 1 --python-expr 'import sys; sys.dont_write_bytecode = True' \
  --python "$PWD/assets/machines/build/author.py"
```

With an existing Playwright installation and Chromium available, run the browser capture from the repository root. Set `PLAYWRIGHT_MODULE` to an installed Playwright module path if it isn't on this project's Node resolution path. Pass an optional destination directory after the asset name to preserve existing screenshots.

```sh
node tools/visual-lab/capture.mjs baseline,build references/visual-development/build-study
```
