import { distance, EPS } from '../geometry/plane.js'

// Contacts must use a shared vertex. Even these type pairs cannot cross
// through the middle of an edge or share a positive length of edge.
const contacts = {
  'Outer frame': ['Main arch', 'Radial rib'],
  'Central ring': ['Main arch', 'Lancet', 'Radial rib', 'Mullion', 'Roundel', 'Oculus', 'Trefoil', 'Quatrefoil'],
  'Main arch': ['Oculus'],
  Lancet: ['Oculus'],
  Oculus: ['Mullion', 'Trefoil', 'Quatrefoil'],
  Mullion: ['Trefoil', 'Quatrefoil'],
  Roundel: ['Hub', 'Roundel', 'Trefoil', 'Quatrefoil'],
  Hub: ['Trefoil', 'Quatrefoil'],
  Trefoil: ['Trefoil'],
}

function permitted(a, b) {
  if (a.id === b.id) return false
  return contacts[a.type]?.includes(b.type) || contacts[b.type]?.includes(a.type)
}

const side = (a, b, p) => (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)

function relation({ a, b }, { a: c, b: d }) {
  // Bounding boxes already overlap. Classify each endpoint relative to the opposite line.
  const ab = EPS * distance(a, b), cd = EPS * distance(c, d)
  const sign = (x, tolerance) => Math.abs(x) <= tolerance ? 0 : Math.sign(x)
  const s = sign(side(a, b, c), ab), t = sign(side(a, b, d), ab)
  const u = sign(side(c, d, a), cd), v = sign(side(c, d, b), cd)
  if (s * t > 0 || u * v > 0) return
  if (!(s || t || u || v)) {
    const axis = Math.abs(b.x - a.x) > Math.abs(b.y - a.y) ? 'x' : 'y'
    const lo = Math.max(Math.min(a[axis], b[axis]), Math.min(c[axis], d[axis]))
    const hi = Math.min(Math.max(a[axis], b[axis]), Math.max(c[axis], d[axis]))
    if (hi - lo > EPS) return 'overlap'
  }
  if (Math.min(distance(a, c), distance(a, d), distance(b, c), distance(b, d)) <= EPS) return 'vertex'
  return 'crossing'
}

// Sweep left to right. Only test pairs whose x and y intervals overlap.
export function checkIntersections(paths, fail) {
  const edges = []
  for (const path of paths) {
    for (let i = 1; i < path.points.length; i++) {
      const a = path.points[i - 1], b = path.points[i]
      edges.push({ a, b, path, i, left: Math.min(a.x, b.x), right: Math.max(a.x, b.x),
        low: Math.min(a.y, b.y), high: Math.max(a.y, b.y) })
    }
  }
  edges.sort((a, b) => a.left - b.left)
  const pairs = new Set()
  for (let i = 0; i < edges.length; i++) {
    const a = edges[i]
    for (let j = i + 1; j < edges.length && edges[j].left <= a.right + EPS; j++) {
      const b = edges[j]
      if (a.low > b.high + EPS || a.high < b.low - EPS) continue
      const kind = relation(a, b)
      if (!kind) continue
      const first = a.path.element, second = b.path.element
      if (kind === 'vertex') {
        const gap = Math.abs(a.i - b.i)
        if (a.path === b.path && (gap === 1 || (a.path.closed && gap === a.path.points.length - 2))) continue
        if (permitted(first, second)) continue
      }
      const key = [a.path.key, b.path.key].sort().join('/')
      if (!pairs.has(key)) {
        pairs.add(key)
        fail('Intersection', 'Unexpected ' + kind + ' with ' + second.type + ' ' + second.id, first, second)
      }
    }
  }
  return pairs.size
}
