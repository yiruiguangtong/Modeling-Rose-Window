# Tracery Lab

An incremental Three.js course project for procedural Gothic rose windows.
Stages 0–6 are implemented. The windows are Gothic-inspired geometric
constructions. Historical accuracy and structural performance are unverified.

## Run locally

Use Node.js 24 and a browser with WebGL 2. In the project directory run

```sh
npm install
npm run dev
```

Open the local address printed by Vite. In Windows PowerShell, use `npm.cmd`
if script execution policy blocks `npm.ps1`. The project pins Rollup's
WebAssembly package because Windows Application Control blocked its native
module on the development machine.

## Inspect Batch 2

The app opens on **Stage 6 · Window generator**. The selector in the header
keeps every stage accessible. Direct links use URL fragments from `#stage-0`
through `#stage-6`.

| Preset | Construction | Default seed |
| --- | --- | ---: |
| Radial Arch Window | 16 sectors, one level of pointed arches and radial ribs | 33 |
| Foil-Based Rose Window | 8 sectors with circular openings tangent to the arch sides and quatrefoils | 19 |
| Hierarchical Mixed Tracery Window | 12 sectors, paired lancets, trefoils and quatrefoils | 42 |

Change **Generation depth** to enable secondary subdivision at level 2
and ornament insertion at level 3. Roundels occupy the lower arch wherever
they fit. Lancets divide the same space into two smaller arches. The rise
control is the ratio of arch height to half-span. Small secondary geometry
stops at the selected minimum feature size.

An integer seed from 0 to 999999 controls the angular clearance, central
collar width and placement of mixed foils. The same choices apply to all
sectors to preserve symmetry. To reproduce a result, keep both the seed
and the other parameters. **Reset defaults** restores the mixed preset,
seed 42 and perspective camera. **Reset** on the viewport only resets the
camera. Scroll the right panel to see mesh statistics and the validation
report. Each stage keeps its own parameters.

### Validation and extrusion

Stage 4 checks the sampled 2D construction. Select an inspection case to
inject one fault into a fresh copy. The red overlay identifies affected
members. Scroll the report to read the node IDs and failed rules. Return
to **Generated window** for the usual parameter checks.

Stage 5 sweeps a rectangular or shallow-beveled cross-section along each
validated path. The front and rear surfaces are connected by actual side
walls. Each arch and straight rib has end caps. Circular bands and foils
have no caps across their openings. Frame depth is the full depth setting.
Smaller members are recessed and limited in width to fit their local
dimensions. The bevel cuts into the profile and is capped on thin members.
Use **Front** and switch between **2D paths** and **3D stone** to compare.

The model consists of separate intersecting meshes at structural joints.
There is no Boolean union or claim of a watertight assembly. PASS describes
the sampled 2D paths. It does not certify the topology of the combined solid.

## Inspect Batch 1

Front view is best for checking dimensions.

1. **Primitive gallery** shows all six constructions. Select **Pointed arch**,
   enable **Sampled points** and vary the rise. The crown uses two circles.
   The foil profiles follow the exposed arcs of three or four overlapping
   circles. The guide colors identify centers, controls and endpoints.
2. **Radial layout** divides the annulus into equal sectors. Each pointed
   opening follows the central collar and meets the outer frame. Try 6, 8,
   12, 16 and 24 sectors. The orange lines show sector boundaries. The camera
   refits when the radius changes. Enable **Grid** for a unit reference.
3. **Hierarchy** builds a tree of local regions. Drag **Generation depth** from
   1 through 3. Use **Inspect level** to replay the generated levels, or choose
   **Only this level** to see a single pass in isolation. Collapse **Hierarchy**
   to give **Generation tree** more space. Expand a sector and its main arch
   to inspect the local pose, dimensions and descendants. The root and sector
   regions organize the tree and are excluded from visible object counts.

The minimum feature setting measures model dimensions such as ring widths,
arch spans, jamb heights, opening diameters and lobe diameters. It stops
subdivision when a feature would be too small. It does not impose a
minimum distance between every pair of strokes. Try six sectors to see
more nested arches, or 24 to see the size cutoff. Invalid primary dimensions
produce a warning and leave the last valid drawing on screen. Switching
stages discards the failed edit. Refresh to restore all default parameters.

See [PROGRESS.md](PROGRESS.md) for test results and limitations.

## Inspect Stage 0

- In **Perspective**, drag to orbit, right-drag to pan and scroll to zoom.
  Touch controls use one finger to orbit and two to pan or pinch.
- Click **Reset** or press **R** to restore the current camera. Switching views
  or resizing the viewport also restores the framing.
- In **Front**, rotation is locked. The camera looks straight down the Z axis.
  A unit of length occupies the same number of pixels at every depth.
- Toggle the objects, axes or one-unit grid under **Scene controls**.
  The grid lies on the XZ ground in perspective and behind the objects,
  parallel to XY, in front view. The Z arrow is hidden in front view.
- **Debug info** counts visible test objects and solid model triangles.
  The circle, edge lines, shadows and guides contribute no solid triangles.
  Zoom is relative to the reset framing.

The built-in Three.js ellipse with equal radii provides a test circle.
It is sampled at 128 intervals and placed upright to the left of the origin.
A box with equal sides sits on the right. Both touch the ground at Y = 0.
In front view the circle looks round and the cube looks square.

## Verify

```sh
npm test
npm run build
npm run preview
```

Vitest checks camera framing, primitive construction, radial symmetry,
hierarchy, containment, termination, fault detection, mesh construction,
seed repeatability and disposal. Use the inspection steps above to check
interaction and rendering in the browser. See [the implementation plan](PLAN.md)
for later stages and risks.
