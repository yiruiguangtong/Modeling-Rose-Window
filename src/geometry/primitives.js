import { EPS, TAU, origin, polar, distance, requireGeometry, length } from './plane.js'

// All angles are radians. Keep the mathematical arcs alongside the sampled paths.
function arc(center, radius, start, sweep) {
  length(radius, 'Radius')
  requireGeometry(Number.isFinite(start) && Math.abs(start) <= TAU * 2 &&
    Math.abs(sweep) > EPS && Math.abs(sweep) <= TAU, 'Invalid start angle or sweep.')
  const segments = Math.ceil(128 * Math.abs(sweep) / TAU)
  const points = Array.from({ length: segments + 1 }, (_, i) =>
    polar(radius, start + sweep * i / segments, center))
  if (Math.abs(sweep) === TAU) points[segments] = points[0]
  return { center, radius, start, sweep, points }
}

function join(arcs, closed = false) {
  const path = [...arcs[0].points]
  for (const next of arcs.slice(1)) {
    requireGeometry(distance(path.at(-1), next.points[0]) <= EPS, 'Arc endpoints do not meet.')
    path.push(...next.points.slice(1))
  }
  if (closed) {
    requireGeometry(distance(path.at(-1), path[0]) <= EPS, 'Open profile.')
    path[path.length - 1] = path[0]
  }
  return path
}

export function generateCircle(radius) {
  const circle = arc(origin, radius, 0, TAU)
  return { paths: [circle.points], arcs: [circle], controls: [polar(radius, 0)], axes: [0, Math.PI / 2] }
}

export function generateRing(radius, width) {
  length(width, 'Ring width')
  length(radius - width, 'Inner radius')
  const outer = generateCircle(radius)
  const inner = arc(origin, radius - width, 0, -TAU)
  return { ...outer, paths: [...outer.paths, inner.points], arcs: [...outer.arcs, inner],
    controls: [...outer.controls, inner.points[0]] }
}

export function generateArc(radius, start, sweep) {
  const segment = arc(origin, radius, start, sweep)
  return { paths: [segment.points], arcs: [segment], controls: [polar(radius, start + sweep / 2)],
    axes: [start + sweep / 2] }
}

// The left arc's center (c,0) is equidistant from (-a,0) and (0,rise).
// (a+c)^2 = c^2 + rise^2. The right arc is its mirror.
export function generatePointedArch(span, rise) {
  length(span, 'Arch span')
  length(rise, 'Arch rise')
  const a = span / 2
  requireGeometry(rise > a + EPS, 'A pointed arch requires rise greater than half the span.')
  const c = (rise ** 2 - a ** 2) / (2 * a)
  const angle = Math.atan2(rise, c)
  const arcs = [arc({ x: c, y: 0 }, a + c, Math.PI, -angle),
    arc({ x: -c, y: 0 }, a + c, angle, -angle)]
  return { paths: [join(arcs)], arcs, controls: [{ x: -a, y: 0 }, { x: 0, y: rise }, { x: a, y: 0 }],
    axes: [Math.PI / 2] }
}

// Adjacent equal circles meet on the angle bisector. Use the farther
// intersection to trim each circle, retaining only its outward lobe.
function foil(radius, count) {
  length(radius, 'Foil radius')
  const offset = radius / 2
  const lobe = radius - offset
  const half = Math.PI / count
  const intersection = offset * Math.cos(half) +
    Math.sqrt(lobe ** 2 - (offset * Math.sin(half)) ** 2)
  const end = polar(intersection, half)
  const angle = Math.atan2(end.y, end.x - offset)
  const axes = Array.from({ length: count }, (_, i) => Math.PI / 2 + i * TAU / count)
  const arcs = axes.map(a => arc(polar(offset, a), lobe, a - angle, 2 * angle))
  return { paths: [join(arcs, true)], arcs, controls: axes.map(a => polar(radius, a)),
    axes: axes.map((_, i) => Math.PI / 2 + i * half) }
}

export const generateTrefoil = radius => foil(radius, 3)
export const generateQuatrefoil = radius => foil(radius, 4)
