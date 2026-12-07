# Visual validation protocol

## Visual lab
Create an isolated development route or equivalent harness. Support individual assets, job states, connections, materials, lighting, full pipelines, fixed camera presets and controlled animation timestamps. Example route: `/dev/visual-lab?machine=test&state=running`. Adapt to existing routing.

## Fixtures
Include single machine; sequential pipeline; parallel jobs; branch/merge; failure/blocked/manual/skipped/cancelled/retry; unknown job type; large graph. Use synthetic data, not live credentials. Include long labels and dense graphs.

## Capture
Use Playwright or equivalent to launch the app, wait for explicit scene readiness (assets, shaders, layout), freeze animation time and seed randomness. Capture fixed-resolution overview and close-up images. Record viewport, camera, fixture, timestamp, renderer settings and commit. Capture console errors and performance metrics. For animation review, inspect multiple frames or a recording.

## Acceptance
Compare before/after using identical settings unless the setting itself is the change. Inspect images using an actual image-capable tool. Assess silhouette, composition, material consistency, lighting, connections, label legibility, state accuracy and visual scalability. Explicitly check for cartoon engineering identity, pipe readability, natural scenery, crisp edges, restrained gloss and absence of generic industrial sci-fi styling or cinematic blur. Verify no regressions in interactions or data semantics. Record frame timing, draw calls and asset size where available; establish budgets from baseline and target hardware rather than inventing them.

Use automated screenshot regression for unintended changes, not as a substitute for aesthetic judgment. Store selected evidence and review notes; avoid committing huge transient render sets.

If rendering fails, WebGL is unavailable, or the agent cannot inspect images, report the exact limitation. Do not claim completion based on code alone.
