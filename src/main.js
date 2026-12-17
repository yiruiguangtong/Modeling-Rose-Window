import './model.css'
import { Fog, WebGLRenderer } from 'three'
import { drawingColors, sceneColors } from './rendering/colors.js'
import { createCameras } from './rendering/cameras.js'
import { createTestScene } from './rendering/testScene.js'
import { createGuides } from './debug/guides.js'
import { setupPanel, updateDebug } from './ui/panel.js'
import { setupStages } from './ui/stages.js'

const canvas = document.querySelector('canvas')
const context = canvas.getContext('webgl2', { antialias: true, alpha: true })
if (context) start()
else document.querySelector('#error').hidden = false

function start() {
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  renderer.shadowMap.enabled = true
  const { scene, objects, ground, setStoneLighting } = createTestScene()
  const guides = createGuides(document.querySelector('#labels'))
  scene.add(guides.grid, guides.axes)
  scene.fog = new Fog(sceneColors.viewport)

  function setDrawingTheme(enabled, stoneView) {
    const root = document.documentElement
    root.classList.toggle('drawing-theme', enabled)
    const styles = getComputedStyle(root)
    document.querySelector('meta[name=theme-color]').content = styles.getPropertyValue('--page').trim()
    scene.fog.color.set(styles.getPropertyValue('--viewport').trim())
    scene.background = enabled ? scene.fog.color : null
    setStoneLighting(stoneView)
    guides.syncAxisColors()

    // Render the grid first in the drawing stages so it cannot tint the strokes.
    const grid = guides.grid.material
    const gridColor = stoneView ? drawingColors.guide : drawingColors.grid
    grid.color.set(enabled ? gridColor : sceneColors.grid)
    grid.opacity = enabled ? 1 : 0.5
    grid.transparent = grid.fog = grid.toneMapped = !enabled
    grid.needsUpdate = true
  }

  // Render on input or resize so the viewer uses no animation loop while idle.
  let pending = false
  function draw() {
    if (pending) return
    pending = true
    requestAnimationFrame(() => {
      pending = false
      const { camera } = cameras
      camera.updateMatrixWorld()
      guides.update(camera)
      ground.visible = !stages.active && camera.isPerspectiveCamera
      stages.update(camera)
      scene.fog.near = camera.position.length() + 4
      scene.fog.far = scene.fog.near + 17
      renderer.render(scene, camera)
      updateDebug(objects, cameras, canvas, stages.count, stages.triangles)
    })
  }

  const cameras = createCameras(canvas, draw)
  setupPanel({
    objects: { ...objects, axes: guides.axes, grid: guides.grid },
    cameras, draw,
  })
  const stages = setupStages({ scene, objects, cameras, draw, setDrawingTheme })

  new ResizeObserver(() => {
    if (!canvas.clientWidth || !canvas.clientHeight) return
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false)
    cameras.reset()
  }).observe(canvas)
}
