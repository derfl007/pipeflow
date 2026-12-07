# Visual development instructions

Apply these instructions to visualizer work; preserve existing repository-specific rules.

Read `docs/visual-development/README.md`, `progress.md`, and the relevant phase before starting. The phase documents are in `docs/visual-development/`.

- Treat this as a whimsical cartoon engineering park and an accurate CI/CD dashboard, not a collection of 3D icons. Follow the updated reference-guide.md; pneumatic pipes and natural scenery are core identity. Avoid Satisfactory-like industrial styling and AI illustration effects.
- Preserve pipeline semantics, existing interactions and business logic. Prefer incremental changes.
- Keep Three.js as the runtime unless repository evidence justifies a change. Use Blender or other asset tools where useful; do not assume all geometry must be authored in runtime code.
- Separate asset authoring, layout, state mapping and rendering.
- Use approved visual references and style guide. Do not silently change approved art direction.
- For every significant visual change: capture baseline, implement a focused change, render, actually inspect images, critique, refine, and validate in the target runtime.
- Compilation and passing tests are not proof of visual quality. If image inspection or rendering is unavailable, report the blocker and do not claim visual acceptance.
- Use deterministic fixtures and fixed cameras. Preserve comparable screenshots.
- Limit routine refinement to three focused passes; escalate unresolved issues rather than looping indefinitely.
- Track asset provenance and licenses. Do not download or install tools without appropriate permission.
- Keep changes scoped; do not overwrite unrelated user work. Record decisions, commands, evidence, remaining issues and next steps in progress.md.
- Stop at human approval gates. Do not self-approve art direction or the reference machine.
