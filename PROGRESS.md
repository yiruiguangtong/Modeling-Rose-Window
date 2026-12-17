# Project progress

Stage 0 accepted at `94be4b4`. Work proceeds in three batches as described in
[PLAN.md](PLAN.md). The stage selector and URL fragments keep each result accessible.

## Batch 1

### Stage 1 · Primitive gallery

Implemented six 2D constructions, individual inspection, editable dimensions,
symmetry axes, control and sample points, centers, endpoints and construction
circles. The primitives store circular definitions separately from the display
paths. Arcs are sampled at up to 128 intervals per revolution. Joins must agree
within 10⁻⁸ model units. Closed paths reuse their first point. An isolated
arch or partial arc is intentionally open.

- `npm test` passed 17/17 including placement, projection, parameter errors,
  endpoints, closure, winding and symmetry.
- Chrome passed all six selections, guide toggles, maximum arch proportions
  and switching to Stage 0 and back. No console errors.
- The overview omits the large arch construction circles to keep adjacent
  profiles clear. Select **Pointed arch** to see both in full.
- Built-in stage links start with `#stage-0` and `#stage-1`.

### Stage 2 · Radial layout

Stage 1 checkpoint `5e58dc4`. Open `#stage-2` for the two circular frames,
equal angular sectors and one closed pointed opening per sector. The opening
follows 28 collar edges and reserves an eighth of the sector angle for ribs.
The spring circle marks where the straight sides meet the pointed arch.

- `npm test` passed 24/24. Tested 6, 8, 12, 16 and 24 sectors for angular
  spacing, rotated correspondence, strict wedge separation, frame bounds,
  shared foot samples and closure. Also tested regeneration and invalid input.
- Chrome exercised all five counts, dimension changes, guide visibility and
  recovery from insufficient space between rings. No console errors.
- Circular boundaries use 32 segments per sector. A too-large central opening
  or frame can leave insufficient depth. The UI explains the conflict and
  retains the last valid drawing. This is a planar construction.

### Stage 3 · Hierarchical generation

Stage 2 checkpoint `867344a`. Open `#stage-3` for the latest drawing.
Batch 1 was accepted before work began on Stage 4.

| Depth | Newly added geometry at the default settings | Added | Total |
| --- | --- | ---: | ---: |
| 1 | Outer frame, central ring, main arches and sector ribs | 26 | 26 |
| 2 | Circular openings, mullions, paired lancets and a subdivided center | 61 | 87 |
| 3 | Foils, smaller arch openings and a second central subdivision | 61 | 148 |

Each node has a local pose and dimensions, generation level, parent ID and
children. The generation tree shows all generated nodes including grouping
regions. Use **Through level** or **Only this level** to control which
geometry is drawn. Depth and minimum feature size bound the recursion.
When the main construction cannot fit, a viewport warning identifies the
constraint. Leaving that stage restores its last valid settings.

- `npm test` passed 34/34 across four test files. Coverage includes sampled
  child containment in every ancestor, shared crown contacts, preservation
  of prior levels, complete sector rotation, recursive size cutoffs and
  rejection of impossible parameters.
- Chrome verified all four stage links, level replay and isolation, tree
  expansion, parameter changes, invalid edit recovery and a phone viewport.
  No browser console errors. The 24-sector inspection exposed disconnected
  oculi when the lancets were omitted. The crown and oculus now share both
  analytically computed tangent points, covered by a regression test.
- `npm run build` passed. Vite reports a 581 kB minified JavaScript chunk
  (150 kB gzip), above its default 500 kB warning threshold.
- Containment tests use sampled vertices against analytic regions. The
  minimum size applies to feature dimensions, not gaps between strokes.
  Closely spaced lines can merge visually at low zoom. A general intersection
  checker, solid cross-sections and extrusion belong to Batch 2.

#### Browser captures

[Gallery](docs/batch-1/gallery.png) · [Arch](docs/batch-1/arch.png) ·
[Radial layout](docs/batch-1/radial.png) · [Depth 1](docs/batch-1/hierarchy1.png) ·
[Depth 2](docs/batch-1/hierarchy2.png) · [Depth 3](docs/batch-1/hierarchy3.png) ·
[Tree](docs/batch-1/tree.png) · [6 sectors](docs/batch-1/six.png) ·
[24 sectors](docs/batch-1/dense.png)

## Batch 2

Batch 1 accepted at `c0e425c`.

### Stage 4 · Geometry validation

Open `#stage-4`. The validation module checks generated paths, local dimensions,
minimum features, ancestor boundaries, duplicate paths, rotational copies and
intersections. Only designated type pairs may touch at a shared sample.
Open arch and rib centerlines are intentional. Rings and foils must close.
The report counts intersecting path pairs (including self-intersections),
elements with boundary violations and elements with invalid profiles.
Coordinates are compared within 10⁻⁸ model units.

- `npm test` passed 56/56 including 13 varied valid configurations, eight
  deliberate fault cases, invalid input, non-finite vertices and self-crossing.
  Chrome verified PASS, all eight FAIL cases and parameter recovery.
- Initial sweeps exposed chord crossings at analytic tangencies. Contact
  sampling was refined without changing the underlying circular geometry.
  All 19 sector counts passed the default depth-three validation sweep.
- Tests operate on sampled paths. They cannot certify continuous curves or
  clearance after adding stone width. A generator rejection reports zero
  elements and highlights the conflicting circular bounds.

### Stage 5 · Stone structure

Stage 4 checkpoint `8ac69f4`. Open `#stage-5` for the validated 3D model.
One indexed mesh per member uses a swept, optionally beveled section.
The default has 148 meshes, 146,208 vertices and 292,176 triangles.

- `npm test` passed 60/60. Ray tests from both faces verified open central
  sight lines and outward-facing frame caps. Tests cover dimensions,
  finite geometry, disposal, wireframe, bevels and validation gating.
- Chrome verified front and angled views, 2D switching, depth, width,
  wireframe, bevel removal and depth-one generation. No console errors.
- Members meet or overlap at structural joints. The assembly is not
  Boolean-unioned or tested for watertightness. Recessed secondary elements
  use reduced widths and depths. Sharp corners may replace short adjoining
  chords with longer ones to avoid folded offsets.

### Stage 6 · Window generator

Stage 5 checkpoint `b0c1712`. Open `#stage-6` for the unified controls.
Batch 2 is ready for acceptance. Batch 3 has not started.

| Default preset | Seed | Meshes | Triangles | Sampled 2D validation |
| --- | ---: | ---: | ---: | --- |
| Radial Arch Window | 33 | 34 | 30,848 | PASS |
| Foil-Based Rose Window | 19 | 76 | 192,064 | PASS |
| Hierarchical Mixed Tracery Window | 42 | 148 | 292,176 | PASS |

All three presets share the same construction, validation and meshing code.
The seed sets collar thickness, angular clearance and mixed foil placement.
The lower roundel rule uses a circle tangent to both radial jambs and the
collar. The paired lancet rule recursively splits the available arch.

- `npm test` passed 71/71 across seven files. Twelve successive rebuilds
  released every replaced geometry and shared material. No default preset
  produced collapsed triangles or inverted front/back faces in the tests.
- A separate sweep built and validated 105 configurations with varied seeds,
  sector counts and rise ratios. Chrome exercised stages 0–6, invalid inputs,
  preset switching, 2D and 3D views, default reset and a mobile viewport.
  No browser console errors.
- `npm run build` passed. Vite reported a 598 kB minified JavaScript chunk
  (157 kB gzip), above its default warning threshold. Dense models can be
  slower to rebuild. A smaller feature cutoff allows more nested members.
- The Stage 4 sampling limits and Stage 5 separate-mesh limitations still
  apply. The model uses a plain inspection material. Glass and presentation
  features are reserved for Batch 3.

#### Browser captures

[Validation](docs/batch-2/validation.png) · [Crossing rib](docs/batch-2/crossing.png) ·
[Stone](docs/batch-2/stone.png) · [Front](docs/batch-2/front-stone.png) ·
[Side](docs/batch-2/side-stone.png) · [Wireframe](docs/batch-2/wireframe.png) ·
[Radial](docs/batch-2/radial-3d.png) · [Foils](docs/batch-2/foil-3d.png) ·
[Mixed](docs/batch-2/mixed-3d.png)
