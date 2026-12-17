import { BufferGeometry, Float32BufferAttribute } from 'three'
import { distance, EPS, requireGeometry } from '../geometry/plane.js'

function normal(a, b) {
  const size = distance(a, b)
  return { x: (a.y - b.y) / size, y: (b.x - a.x) / size }
}

// The intersection of two offset lines lies on the angle bisector.
// Its scale preserves the perpendicular distance to each segment.
function directions(path, closed) {
  return path.map((p, i) => {
    const before = path[i - 1] ?? (closed ? path.at(-1) : null)
    const after = path[i + 1] ?? (closed ? path[0] : null)
    if (!before) return normal(p, after)
    if (!after) return normal(before, p)
    const a = normal(before, p), b = normal(p, after)
    const divisor = 1 + a.x * b.x + a.y * b.y
    requireGeometry(divisor > 0.1, 'Stone path doubles back at a sharp corner.')
    return { x: (a.x + b.x) / divisor, y: (a.y + b.y) / divisor }
  })
}

// At a cusp, an inside offset can travel past the next sample. Keep the
// corner, replacing only the short adjoining chords with a longer chord.
function stations(points, halfWidth, closed) {
  const path = closed ? points.slice(0, -1) : points.slice()
  for (let pass = 0; pass < 16; pass++) {
    const normals = directions(path, closed)
    const remove = new Set()
    for (let i = 0; i < path.length - (closed ? 0 : 1); i++) {
      const j = (i + 1) % path.length
      const a = path[i], b = path[j], n = normals[i], m = normals[j]
      const dx = b.x - a.x, dy = b.y - a.y
      const loss = halfWidth * Math.abs((n.x - m.x) * dx + (n.y - m.y) * dy)
      if (loss + EPS ** 2 >= dx * dx + dy * dy) {
        const index = Math.hypot(n.x, n.y) > Math.hypot(m.x, m.y) ? j : i
        requireGeometry(closed || (index !== 0 && index !== path.length - 1), 'Tracery width exceeds the arch clearance.')
        remove.add(index)
      }
    }
    if (!remove.size) return { path, normals }
    for (const index of [...remove].sort((a, b) => b - a)) path.splice(index, 1)
    requireGeometry(path.length >= (closed ? 3 : 2), 'Stone width closes a profile.')
  }
  requireGeometry(false, 'Unable to fit the stone section. Reduce the width.')
}

// Each pair is [lateral offset, z]. Cut all four corners for a shallow bevel.
// The full width and depth include the bevel, so settings retain their meaning.
function section(w, h, b) {
  if (b === 0) return [[-w, -h], [w, -h], [w, h], [-w, h]]
  return [[-w+b, -h], [w-b, -h], [w, -h+b], [w, h-b],
    [w-b, h], [-w+b, h], [-w, h-b], [-w, -h+b]]
}

export function sweep(points, width, depth, bevel) {
  const closed = distance(points[0], points.at(-1)) < EPS
  const { path, normals } = stations(points, width / 2, closed)
  const shape = section(width / 2, depth / 2, bevel)
  const vertices = [], indices = []
  const stride = shape.length
  for (const [i, p] of path.entries()) {
    const n = normals[i]
    for (const [offset, z] of shape) vertices.push(p.x + n.x * offset, p.y + n.y * offset, z)
    if (!closed && i === path.length - 1) break
    const a = i * stride, b = ((i + 1) % path.length) * stride
    for (let j = 0; j < stride; j++) {
      const k = (j + 1) % stride
      indices.push(a + j, a + k, b + k, a + j, b + k, b + j)
    }
  }
  if (!closed) {
    const last = (path.length - 1) * stride
    for (let j = 1; j < stride - 1; j++) {
      indices.push(0, j + 1, j, last, last + j, last + j + 1)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  geometry.setIndex(indices)
  // Flat shading computes the face normal per fragment, preserving crisp bevels.
  geometry.computeVertexNormals()
  geometry.computeBoundingBox()
  return geometry
}
