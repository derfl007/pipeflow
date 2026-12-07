# Independent visual review prompt

Act as an independent senior technical artist. Read the approved style guide and references. Launch the visual lab and inspect actual rendered images from representative fixtures. Do not modify implementation.

Score art direction, silhouettes, materials, lighting, environment, connections, animation, information readability, camera composition, scalability and overall quality from 1–10. Explain each score with concrete visual evidence. Mark unobserved categories as unverified rather than guessing.

Identify the five highest-impact shortcomings. For each provide observed problem, affected fixture, likely cause (distinguish hypothesis from evidence), specific modification, expected impact, complexity and visual acceptance criterion. Avoid vague advice. Save `visual-quality-review.md`.

# Focused refinement prompt

Read the latest review and select the highest-impact approved unresolved issue. Capture a baseline. Implement a scoped improvement. Render with identical camera, resolution and timestamp. Inspect and compare images. Verify functionality and performance. Perform up to three meaningful refinement passes; revert or revise unsuccessful changes without disturbing unrelated work. If still blocked, escalate with evidence. Update review and progress documents. Do not declare success solely from compilation.
