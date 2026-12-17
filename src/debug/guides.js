import { ArrowHelper, BufferGeometry, Group, LineBasicMaterial, LineSegments, Vector3 } from 'three'

// Keep segments short. Some WebGL drivers drop long lines when one endpoint
// is behind the camera, leaving gaps in the perspective grid.
function makeGrid() {
  const points = []
  for (let i = -50; i <= 50; i++) {
    for (let start = -50; start < 50; start += 5) {
      points.push(new Vector3(start, 0, i), new Vector3(start + 5, 0, i))
      points.push(new Vector3(i, 0, start), new Vector3(i, 0, start + 5))
    }
  }
  return new LineSegments(
    new BufferGeometry().setFromPoints(points),
    new LineBasicMaterial({ color: 0x445065, transparent: true, opacity: 0.5, depthWrite: false }),
  )
}

export function createGuides(container) {
  const grid = makeGrid()
  const axes = new Group()
  const labels = []
  const origin = new Vector3()

  function addAxis(name, direction, length, color) {
    const arrow = new ArrowHelper(direction, origin, length, color, 0.19, 0.12)
    axes.add(arrow)
    const label = document.createElement('span')
    label.className = name.toLowerCase()
    label.textContent = name
    container.append(label)
    labels.push({ name, arrow, label, point: direction.multiplyScalar(length + 0.23) })
  }
  addAxis('X', new Vector3(1, 0, 0), 4.5, 0xff6875)
  addAxis('Y', new Vector3(0, 1, 0), 4.1, 0x71dd90)
  addAxis('Z', new Vector3(0, 0, 1), 2.7, 0x639eff)

  return {
    grid, axes,
    update(camera) {
      const front = camera.isOrthographicCamera
      grid.rotation.x = front ? Math.PI / 2 : 0
      grid.position.z = front ? -1.5 : 0
      // The Z axis points straight at the viewer in front view.
      for (const { name, arrow, label, point } of labels) {
        arrow.visible = !front || name !== 'Z'
        const p = point.clone().project(camera)
        label.hidden = !axes.visible || !arrow.visible || Math.abs(p.z) > 1
        label.style.left = (p.x + 1) * 50 + '%'
        label.style.top = (1 - p.y) * 50 + '%'
      }
    },
  }
}
