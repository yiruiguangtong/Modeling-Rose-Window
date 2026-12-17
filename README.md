# Tracery Lab

An incremental Three.js course project for procedural Gothic rose windows.
Only Stage 0 is implemented. Its test scene lets you check camera projections,
lighting and construction guides before building a window.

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

Vitest checks placement, camera framing at three viewport sizes and
undistorted orthographic projection. Use the inspection steps above to check
interaction and rendering in the browser. See [the implementation plan](PLAN.md)
for later stages and risks.
