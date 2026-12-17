# Gothic rose window modeling plan

The workspace starts empty. Build a local JavaScript application with Three.js,
Vite, native HTML controls and Vitest. Each stage must remain selectable after
the next one is added. Test, inspect in a browser, report, commit and wait for
approval at each boundary.

| Stage | Work | Risk and check |
| --- | --- | --- |
| 0 | Build the viewer, camera controls, diagnostics and a test scene. | Resizing and switching projections can clip objects or leave stale controls. Check both cameras, portrait and landscape framing, and reset after navigation. |
| 1 | Define 2D primitives in plain JavaScript and inspect them in a gallery. | Rounding can open profiles or separate arc endpoints. Specify a tolerance and test closure, symmetry and dimensions. |
| 2 | Divide the annulus into equal sectors and rotate a bounded unit. | Narrow sectors can cause overlap. Check the full range of sector counts and reject impossible dimensions. |
| 3 | Generate a tree of local regions and nested openings. | Stop subdivision at depth and size limits. Inspect each level for containment and newly generated geometry. |
| 4 | Validate profiles, boundaries, symmetry and contacts. | Mark intentional contacts explicitly. Document sampling limits and test both valid and deliberately invalid cases. |
| 5 | Extrude profiles with real holes and optional bevels. | Check winding, bevel clearance and coincident surfaces against the 2D view. Document mesh topology. |
| 6 | Add shared parameters, seeded variation and presets. | Test repeatability, invalid inputs and resource disposal on repeated regeneration. |
| 7 | Optionally add separate glass and presentation controls. | Compare the structural geometry with glass on and off. |
| 8 | Document constructions, limitations and sources. Run the full test matrix. | Recheck all stages and the production build. Distinguish historical inspiration from verified reconstruction. |

Keep mathematical rules separate from the renderer. Use the XY plane for
profiles, with positive Y up and the front camera looking along negative Z.
The Stage 0 ground grid lies in XZ to make depth visible in perspective.
