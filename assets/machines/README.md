# Pipeline Viewer machine studies

These editable Blender studies and GLB exports share a scale, fittings, and display anchors. The [model comparison](../../references/visual-development/machine-studies/model-comparison.jpg) shows all seven at the same camera scale. The [connected scene](../../references/visual-development/machine-studies/slice-overview.png) shows Build, Test, and Package on a sample pipeline for art-direction review.

| Study | Mechanism | Files |
|---|---|---|
| Build | Guided assembly press with a separately mounted instrument head | [Blender](build/build.blend) · [GLB](build/build.glb) · [Notes](build/README.md) |
| Test | Sample carousel under a fixed optical probe | [Blender](test/test.blend) · [GLB](test/test.glb) · [Notes](test/README.md) |
| Security | Optical carriage over a roller-fed inspection tunnel | [Blender](security/security.blend) · [GLB](security/security.glb) · [Notes](security/README.md) |
| Package | Roller-fed carton sealer with a sliding tape reel carriage | [Blender](package/package.blend) · [GLB](package/package.glb) · [Notes](package/README.md) |
| Publish | Stepped distribution magazines with a diverter wheel | [Blender](publish/publish.blend) · [GLB](publish/publish.glb) · [Notes](publish/README.md) |
| Deploy | Pneumatic dispatch tower with a captive lifting cassette | [Blender](deploy/deploy.blend) · [GLB](deploy/deploy.glb) · [Notes](deploy/README.md) |
| Release | Open rocket berth with a priming mast | [Blender](release/release.blend) · [GLB](release/release.glb) · [Notes](release/README.md) |
| Generic | Low utility pump with a guarded flywheel | [Blender](generic/generic.blend) · [GLB](generic/generic.glb) · [Notes](generic/README.md) |

## Joint close-ups

The original is on the left and the revised model is on the right, with matching Three.js cameras.

| Study | Close-up |
|---|---|
| Deploy | [Cabinet seam, chamber seat, lamp shelf, and socket](../../references/visual-development/machine-studies/joints/deploy.jpg) |
| Generic | [Lamp and valve saddles](../../references/visual-development/machine-studies/joints/generic.jpg) · [Socket casting](../../references/visual-development/machine-studies/joints/generic-port.jpg) |
| Package | [Centered port carrier and roof bridge](../../references/visual-development/machine-studies/joints/package.jpg) |
| Publish | [Continuous distribution housing](../../references/visual-development/machine-studies/joints/publish.jpg) |
| Security | [Formed hood grille and scanner rail mounts](../../references/visual-development/machine-studies/joints/security.jpg) |
| Test | [Fitted dome lamp seat](../../references/visual-development/machine-studies/joints/test.jpg) |

## Rebuild and preview

The authors use [study.py](study.py) for the common palette, bevels, fittings, and export settings. Blender 5.3.0 produced the editable files and the uncompressed glTF 2.0 binaries with +Y up, baked modifier geometry, named nodes, and custom properties. Each model has its own authoring script. Rebuilding replaces its generated files.

```sh
flatpak run --command=blender org.blender.Blender --background --python-exit-code 1 \
  --python-expr 'import sys; sys.dont_write_bytecode = True' \
  --python "$PWD/assets/machines/test/author.py"
```

From the repository root, run the fixed-camera Three.js lab with an existing Playwright and Chromium installation. Set `PLAYWRIGHT_MODULE` to an installed Playwright module path if it isn't on this project's Node resolution path. The destination argument is optional and defaults to `references/visual-development/machine-studies`.

```sh
node tools/visual-lab/capture.mjs test,security,package,publish,deploy,release,generic
node tools/visual-lab/capture.mjs slice-baseline,slice
```

Models, fixture geometry, and materials were created for Pipeline Viewer. See the [project references](../../docs/visual-development/reference-guide.md) for visual provenance. The exports contain no external meshes or textures. The repository has no declared distribution license for the assets.
