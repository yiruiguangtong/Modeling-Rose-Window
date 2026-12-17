import { BufferGeometry, Group, Points, PointsMaterial, Vector3 } from 'three'
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js'
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js'
import { LineMaterial } from 'three/addons/lines/LineMaterial.js'
import { disposeStone } from '../meshing/stone.js'

// Batch paths with the same style into a single draw call. Model data stays 2D.
export function createDrawing(container) {
  const group = new Group()
  const labels = []
  const batches = new Map()
  function batch(kind, color, size) {
    const key = [kind, color, size].join()
    if (!batches.has(key)) batches.set(key, { kind, color, size, positions: [] })
    return batches.get(key).positions
  }
  function line(path, color, width = 2) {
    const positions = batch('line', color, width)
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i]
      positions.push(a.x, a.y, 0, b.x, b.y, 0)
    }
  }
  function dots(points, color, size) {
    const positions = batch('dots', color, size)
    for (const p of points) positions.push(new Vector3(p.x, p.y, 0))
  }
  function label(text, point) {
    const el = document.createElement('span')
    el.className = 'caption'
    el.textContent = text
    container.append(el)
    labels.push({ el, position: new Vector3(point.x, point.y, 0) })
  }
  function finish() {
    for (const { kind, color, size, positions } of batches.values()) {
      if (!positions.length) continue
      const style = { color, depthTest: false, depthWrite: false, fog: false }
      const item = kind === 'line'
        ? new LineSegments2(new LineSegmentsGeometry().setPositions(positions),
          new LineMaterial({ ...style, linewidth: size }))
        : new Points(new BufferGeometry().setFromPoints(positions),
          new PointsMaterial({ ...style, size, sizeAttenuation: false }))
      item.renderOrder = group.children.length + 1
      group.add(item)
    }
    batches.clear()
  }
  function update(camera) {
    for (const { el, position } of labels) {
      const p = position.clone().project(camera)
      el.hidden = Math.abs(p.z) > 1
      el.style.left = (p.x + 1) * 50 + '%'
      el.style.top = (1 - p.y) * 50 + '%'
    }
  }
  let solids
  function stone(meshes) {
    solids = meshes
    group.add(meshes)
  }
  function dispose() {
    if (solids) disposeStone(solids)
    for (const item of group.children) {
      item.geometry.dispose()
      item.material.dispose()
    }
    group.removeFromParent()
    for (const { el } of labels) el.remove()
  }
  return { group, line, dots, label, finish, update, dispose, stone }
}
