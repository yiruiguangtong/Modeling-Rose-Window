import { EPS, TAU, transform, distance, GeometryError } from '../geometry/plane.js'
import { generateTracery, minimum } from '../rules/tracery.js'
import { walk } from '../rules/tree.js'
import { riseRatio } from '../layout/radial.js'
import { checkIntersections } from './intersections.js'

const openPaths = new Set(['Main arch', 'Lancet', 'Radial rib', 'Mullion'])
const rings = new Set(['Outer frame', 'Central ring'])
const finite = p => Number.isFinite(p.x) && Number.isFinite(p.y)
const radius = p => Math.hypot(p.x, p.y)

function feature(element) {
  const d = element.dimensions
  if (element.type === 'Outer frame') return Math.min(d.width, d.radius - d.width)
  if (element.type === 'Central ring') return Math.min(d.radius - d.opening, 2 * d.opening)
  if (element.type.endsWith('foil')) return d.radius
  if (d.halfSpan) return Math.min(2 * d.halfSpan, d.spring - d.inner, 2 * d.inner * Math.sin(d.halfAngle))
  return d.length ?? 2 * d.radius
}

function inside(element, p, ratio) {
  const d = element.dimensions
  if (element.type === 'Sector') {
    return radius(p) >= d.inner - EPS && radius(p) <= d.outer + EPS &&
      Math.abs(Math.atan2(p.x, p.y)) <= d.angle / 2 + EPS
  }
  if (d.halfSpan) {
    if (radius(p) < d.inner - EPS || Math.abs(p.x) > p.y * Math.tan(d.halfAngle) + EPS) return false
    const c = d.halfSpan * (ratio ** 2 - 1) / 2
    return p.y <= d.spring || Math.hypot(Math.abs(p.x) + c, p.y - d.spring) <= c + d.halfSpan + EPS
  }
  return radius(p) <= (d.opening ?? d.radius) + EPS
}

function invalidPath(points, closed) {
  if (!points.every(finite)) return 'Non-finite coordinates'
  if (points.length < (closed ? 4 : 2)) return 'Too few vertices'
  if (closed && distance(points[0], points.at(-1)) > EPS) return 'Unclosed profile'
  let area = 0
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i]
    if (distance(a, b) <= EPS) return 'Zero-length edge'
    area += a.x * b.y - a.y * b.x
  }
  if (closed && Math.abs(area) <= EPS) return 'Zero-area profile'
}

function consistent(element, path, index) {
  const { type, dimensions: d } = element
  if (d.radius) {
    const expected = index === 0 ? d.radius : d.opening ?? d.radius - d.width
    // Foils meet their bounding circle only at the lobe tips.
    if (type.endsWith('foil')) {
      return path.every(p => radius(p) <= expected + EPS) && path.some(p => Math.abs(radius(p) - expected) < EPS)
    }
    return path.every(p => Math.abs(radius(p) - expected) < EPS)
  }
  if (d.halfSpan) {
    return [path[0], path.at(-1)].every(p => Math.abs(radius(p) - d.inner) < EPS) &&
      path.some(p => Math.abs(p.x + d.halfSpan) < EPS && Math.abs(p.y - d.spring) < EPS) &&
      path.some(p => Math.abs(p.x - d.halfSpan) < EPS && Math.abs(p.y - d.spring) < EPS)
  }
  return path.length === 2 && Math.abs(distance(path[0], path[1]) - d.length) < EPS
}

// A closed loop can start at any vertex and can run in either direction.
function matches(a, b, closed) {
  if (a.length !== b.length) return false
  const n = closed ? a.length - 1 : a.length
  const start = b.findIndex(p => distance(a[0], p) <= EPS)
  if (start < 0 || (!closed && start !== 0 && start !== n - 1)) return false
  return [1, -1].some(direction => {
    if (!closed && (start === 0) !== (direction === 1)) return false
    for (let i = 1; i < n; i++) {
      if (distance(a[i], b[(start + direction * i + n) % n]) > EPS) return false
    }
    return true
  })
}

function bounds(points) {
  let left = Infinity, bottom = Infinity
  for (const p of points) {
    left = Math.min(left, p.x)
    bottom = Math.min(bottom, p.y)
  }
  return { left, bottom }
}

function checkCopies(paths, sectors, fail) {
  const rotate = transform({ angle: TAU / sectors })
  const similar = (a, b) => Math.abs(a.left - b.left) <= EPS && Math.abs(a.bottom - b.bottom) <= EPS
  paths.forEach((path, i) => {
    for (let j = 0; j < i; j++) {
      const other = paths[j]
      if (similar(path, other) && matches(path.points, other.points, path.closed)) {
        fail('Duplicate', 'Matches ' + other.element.id, path.element, other.element)
        break
      }
    }
    const rotated = path.points.map(rotate)
    const box = bounds(rotated)
    if (!paths.some(other => other.element.type === path.element.type &&
        other.element.level === path.element.level && similar(box, other) &&
        matches(rotated, other.points, path.closed))) {
      fail('Symmetry', 'Missing rotated counterpart', path.element)
    }
  })
}

export function validate(model, params) {
  const start = performance.now()
  const issues = [], paths = [], drawable = []
  const invalid = new Set(), outside = new Set(), ids = new Set()
  const limit = params.minFeature ?? minimum
  const fail = (rule, reason, element, other) => {
    issues.push({ rule, reason, id: element.id, type: element.type, other: other?.id })
    if (rule === 'Boundary') outside.add(element.id)
    if (rule === 'Profile') invalid.add(element.id)
  }
  const parents = new Map()
  for (const { element, toWorld } of walk(model.root)) {
    const { id, type, paths: local, dimensions, pose } = element
    if (ids.has(id)) fail('Duplicate', 'Repeated node ID', element)
    ids.add(id)
    parents.set(id, element)
    if (!Object.values(dimensions).every(n => Number.isFinite(n) && n > 0) ||
        !Object.values(pose).every(Number.isFinite)) fail('Dimensions', 'Invalid dimension or pose', element)
    if (type === 'Window' || type === 'Sector') continue
    if (element.level < 1 || element.level > params.depth) fail('Hierarchy', 'Invalid generation level', element)
    const size = feature(element)
    if (!Number.isFinite(size) || size + EPS < limit) fail('Size', 'Feature below minimum ' + limit, element)
    if (local.length !== (rings.has(type) ? 2 : 1)) fail('Profile', 'Missing or extra paths', element)
    local.forEach((path, index) => {
      const points = path.map(toWorld)
      const closed = !openPaths.has(type)
      const problem = invalidPath(points, closed)
      if (points.length > 1 && points.every(finite)) drawable.push({ element, points })
      if (problem) {
        fail('Profile', problem, element)
        return
      }
      paths.push({ element, key: id + ':' + index, points, closed, ...bounds(points) })
      if (!consistent(element, path, index)) fail('Dimensions', 'Path disagrees with local dimensions', element)
      // Move up the tree one coordinate system at a time.
      let child = element, samples = path
      while (child.parentId) {
        samples = samples.map(transform(child.pose))
        const parent = parents.get(child.parentId)
        if (!parent || !samples.every(p => inside(parent, p, params.riseRatio ?? riseRatio))) {
          fail('Boundary', 'Outside parent ' + child.parentId, element)
          break
        }
        child = parent
      }
      if (points.some(p => radius(p) > params.radius + EPS) && !outside.has(id)) {
        fail('Boundary', 'Outside window radius', element)
      }
    })
  }
  if (!paths.length) fail('Profile', 'Empty window', model.root)
  for (const [type, required] of [['Outer frame', 1], ['Central ring', 1], ['Sector', params.sectors],
    ['Main arch', params.sectors], ['Radial rib', params.sectors]]) {
    if ([...parents.values()].filter(e => e.type === type).length !== required) {
      fail('Hierarchy', 'Incorrect count for ' + type, model.root)
    }
  }
  checkCopies(paths, params.sectors, fail)
  const intersections = checkIntersections(paths, fail)
  return { ok: !issues.length, issues, drawable, intersections, boundaries: outside.size,
    invalidProfiles: invalid.size, elements: ids.size - 1 - model.layout.sectors, depth: params.depth,
    ms: performance.now() - start }
}

export function inspectWindow(params, edit) {
  const start = performance.now()
  try {
    const model = generateTracery(params)
    edit?.(model)
    return { model, report: validate(model, params) }
  } catch (error) {
    if (!(error instanceof GeometryError)) throw error
    const issues = [{ id: 'W', type: 'Window', rule: 'Parameters', reason: error.message }]
    return { report: { ok: false, issues, drawable: [], elements: 0, depth: params.depth,
      boundaries: 0, invalidProfiles: 0, intersections: 0, ms: performance.now() - start } }
  }
}
