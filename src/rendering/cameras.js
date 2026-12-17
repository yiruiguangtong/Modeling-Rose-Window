import { OrthographicCamera, PerspectiveCamera, Vector3 } from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

const defaultTarget = new Vector3(0, 1.4, 0)
const direction = new Vector3(4, 4, 10).normalize()
const fov = 34

// Fit a 12 by 8 area at the target. Leave room for the inspector without
// moving the world origin or distorting the projection.
export function frameCamera(camera, width, height, reservedWidth, frame) {
  const target = frame ? new Vector3() : defaultTarget
  const visibleWidth = width - reservedWidth
  const padding = Math.min(160, height * 0.32)
  const worldHeight = frame
    ? Math.max(frame.height * height / (height - padding), frame.width * height / visibleWidth)
    : Math.max(8, 12 * height / visibleWidth)
  const worldWidth = worldHeight * width / height
  const distance = worldHeight / (2 * Math.tan(fov * Math.PI / 360))

  if (camera.isPerspectiveCamera) {
    camera.position.copy(target).addScaledVector(direction, distance)
  } else {
    camera.left = -worldWidth / 2
    camera.right = worldWidth / 2
    camera.top = worldHeight / 2
    camera.bottom = -worldHeight / 2
    camera.position.copy(target).add(new Vector3(0, 0, 15))
  }
  camera.zoom = 1
  camera.lookAt(target)
  camera.setViewOffset(width, height, reservedWidth / 2, 0, width, height)
  return camera.position.distanceTo(target)
}

export function createCameras(canvas, onChange) {
  const views = {
    perspective: new PerspectiveCamera(fov, 1, 0.1, 500),
    front: new OrthographicCamera(-1, 1, 1, -1, 0.1, 500),
  }
  const controls = new OrbitControls(views.perspective, canvas)
  controls.minDistance = 1
  controls.maxDistance = 150
  controls.minZoom = 0.15
  controls.maxZoom = 12
  controls.addEventListener('change', onChange)
  let homeDistance
  let frame

  function reset() {
    const { clientWidth: width, clientHeight: height } = canvas
    const style = getComputedStyle(canvas)
    const panelWidth = parseFloat(style.getPropertyValue('--inspector'))
    const reserved = panelWidth ? panelWidth + 32 : 0
    homeDistance = frameCamera(controls.object, width, height, reserved, frame)
    controls.target.copy(frame ? new Vector3() : defaultTarget)
    controls.update()
    onChange()
  }

  return {
    setFrame(value) { frame = value },
    get camera() { return controls.object },
    get zoom() {
      return controls.object.isPerspectiveCamera
        ? homeDistance / controls.getDistance()
        : controls.object.zoom
    },
    switchTo(view) {
      controls.object = views[view]
      controls.enableRotate = view === 'perspective'
      reset()
    },
    reset,
  }
}
