import { TAU, EPS, polar, transform, requireGeometry, length } from '../geometry/plane.js'
import { generatePointedArch, generateCircle, generateTrefoil, generateQuatrefoil } from '../geometry/primitives.js'
import { circularBoundary, radialLayout, riseRatio } from '../layout/radial.js'
import { node, walk } from './tree.js'

export const minimum = 0.14

// Include contact points explicitly so independently sampled circles meet.
function circle(parent, type, level, radius, pose, angles) {
  // Keep the samples next to a contact well spaced. Nearly coincident
  // vertices on one side of a joint can cross the other curve's chord.
  const samples = generateCircle(radius).paths[0].slice(0, -1).filter(p =>
    angles.every(angle => Math.hypot(p.x - radius * Math.cos(angle), p.y - radius * Math.sin(angle)) > radius * 0.016))
  const tips = [0, Math.PI / 2, Math.PI, -Math.PI / 2, Math.PI / 2 + TAU / 3, Math.PI / 2 - TAU / 3]
  const neighbors = tips.flatMap(a => {
    // At twelve o'clock the roundel also meets the enclosing central ring.
    const gap = type === 'Roundel' && a === Math.PI / 2 ? 0.04 : 0.022
    return [a - gap, a, a + gap]
  })
  for (const angle of [...angles, ...neighbors]) {
    const p = polar(radius, angle)
    if (!samples.some(q => Math.hypot(p.x - q.x, p.y - q.y) < EPS)) samples.push(p)
  }
  samples.sort((a, b) => Math.atan2(a.y, a.x) - Math.atan2(b.y, b.x))
  return node(parent, type, level, { radius }, [[...samples, samples[0]]], pose)
}

function insertFoil(parent, level, lobes, limit) {
  const { radius } = parent.dimensions
  // The diameter of a single lobe equals the outer radius.
  if (!lobes || radius < limit) return
  const generate = lobes === 3 ? generateTrefoil : generateQuatrefoil
  node(parent, lobes === 3 ? 'Trefoil' : 'Quatrefoil', level, { radius }, generate(radius).paths)
}

// Pack n equal circles between a concentric hub and its containing circle.
// Two neighboring centers are 2 * (R - r) * sin(pi/n) apart. Set this to 2r.
function subdivideDisk(parent, radius, rules) {
  const { sectors, depth, limit } = rules
  const level = parent.level + 1
  if (level > depth) return
  const s = Math.sin(Math.PI / sectors)
  const r = radius * s / (1 + s)
  const hubRadius = radius - 2 * r
  if (Math.min(2 * r, 2 * hubRadius) < limit) return
  const hub = node(parent, 'Hub', level, { radius: hubRadius }, [circularBoundary(hubRadius, sectors)])
  for (let i = 0; i < sectors; i++) {
    const angle = i * TAU / sectors
    const pose = { ...polar(radius - r, angle + Math.PI / 2), angle }
    const opening = circle(parent, 'Roundel', level, r, pose,
      [-Math.PI / sectors, Math.PI + Math.PI / sectors, Math.PI / 2 + TAU / 3, Math.PI / 2 - TAU / 3])
    if (level < depth) insertFoil(opening, level + 1, rules.centerLobes, limit)
  }
  subdivideDisk(hub, hubRadius, rules)
}

// The oculus center lies r above the spring line. Internal tangency
// gives c² + r² = (R - r)², where c is the crown circle's center offset.
function crownContacts(a, ratio) {
  const radius = a * (ratio ** 2 + 1) / 2
  const r = (a * ratio) ** 2 / (2 * radius)
  const angle = Math.atan2(r, radius - a)
  return { r, angles: [angle, Math.PI - angle] }
}

// Keep the sides radial and terminate them on the collar. The shared foot
// already belongs to the collar, so it is drawn just once.
function archPath(inner, halfAngle, a, spring, ratio) {
  const crown = generatePointedArch(2 * a, a * ratio).paths[0].map(transform({ y: spring }))
  const { r, angles } = crownContacts(a, ratio)
  for (const angle of angles) {
    const contact = polar(r, angle, { x: 0, y: spring + r })
    crown.push(contact)
    // Refine the containing arc near internal tangency. Sampling both
    // circles at identical angular increments produces overlapping chords.
    const radius = a * (ratio ** 2 + 1) / 2
    const center = { x: -Math.sign(contact.x) * (radius - a), y: spring }
    for (const delta of [-0.023, -0.009, 0.009, 0.023]) {
      crown.push(polar(radius, angle + delta, center))
    }
  }
  crown.sort((p, q) => p.x - q.x)
  return [polar(inner, Math.PI / 2 + halfAngle), ...crown, polar(inner, Math.PI / 2 - halfAngle)]
}

// A lower circular opening touches the collar at its foot and both sloping
// jambs. Its center lies at y = inner + r, so r = y * sin(halfAngle).
function lowerRoundel(arch, rules, level) {
  const { inner, halfAngle, spring } = arch.dimensions
  const y = inner / (1 - Math.sin(halfAngle))
  const r = y - inner
  if (2 * r < rules.limit || y + r >= spring - EPS) return
  const angles = [Math.PI + halfAngle, -halfAngle]
  const opening = circle(arch, 'Oculus', level, r, { y }, angles)
  const path = arch.paths[0]
  path.splice(1, 0, polar(r, angles[0], { x: 0, y }))
  path.splice(-1, 0, polar(r, angles[1], { x: 0, y }))
  if (level < rules.depth) insertFoil(opening, level + 1, rules.centerLobes, rules.limit)
}

function subdivideArch(arch, rules) {
  const { depth, limit, tick, ratio } = rules
  const { inner, halfSpan, spring, halfAngle } = arch.dimensions
  const level = arch.level + 1
  if (level > depth) return

  // Place an oculus above the spring line. Its bottom touches the mullion.
  const { r, angles } = crownContacts(halfSpan, ratio)
  if (2 * r < limit) return
  const oculus = circle(arch, 'Oculus', level, r, { y: spring + r }, angles)
  if (level < depth) insertFoil(oculus, level + 1, rules.archLobes, limit)
  if (rules.subdivision === 'Roundels') return lowerRoundel(arch, rules, level)

  // Each sub-arch occupies less than half the parent's angle. Reserve
  // one collar sampling interval on each side so the ribs have space.
  const tilt = halfAngle / 2
  const angle = tilt - tick
  if (angle <= 0) return
  const a = spring * Math.tan(angle) / (1 + ratio * Math.tan(angle))
  const childSpring = spring - ratio * a
  const footWidth = 2 * inner * Math.sin(angle)
  if (Math.min(footWidth, childSpring - inner, 2 * a) < limit) return

  node(arch, 'Mullion', level, { length: spring - inner },
    [[{ x: 0, y: inner }, { x: 0, y: spring }]])
  for (const side of [-1, 1]) {
    const child = node(arch, 'Lancet', level,
      { inner, halfSpan: a, spring: childSpring, halfAngle: angle },
      [archPath(inner, angle, a, childSpring, ratio)], { angle: side * tilt })
    subdivideArch(child, rules)
  }
}

export function generateTracery(params) {
  const { depth, minFeature: limit = minimum } = params
  requireGeometry(Number.isInteger(depth) && depth >= 1 && depth <= 3,
    'Choose a generation depth from 1 to 3.')
  length(limit, 'Minimum feature size')
  const layout = radialLayout(params)
  const { sectors, radius, frame, center, inner, outer, opening, step, halfAngle,
    halfSpan, spring, frameWidth, collar } = layout
  const smallest = Math.min(frameWidth, collar, 2 * opening, 2 * inner * Math.sin(halfAngle),
    spring - inner, 2 * halfSpan)
  requireGeometry(smallest + EPS >= limit,
    'The main arch or ring is too small. Increase the available space or reduce the minimum size.')

  const { riseRatio: ratio = riseRatio, subdivision = 'Lancets', archLobes = 4, centerLobes = 3 } = params
  requireGeometry(['Lancets', 'Roundels'].includes(subdivision) &&
    [0, 3, 4].includes(archLobes) && [0, 3, 4].includes(centerLobes), 'Unsupported subdivision or ornament.')
  const rules = { depth, sectors, limit, tick: step / 32, ratio, subdivision, archLobes, centerLobes }
  const root = node(null, 'Window', 0, { radius })
  node(root, 'Outer frame', 1, { radius, width: frameWidth }, frame)
  const central = node(root, 'Central ring', 1, { radius: inner, opening }, center)
  subdivideDisk(central, opening, rules)

  for (const unit of layout.units) {
    const sector = node(root, 'Sector', 1, { inner, outer, angle: step }, [], { angle: unit.angle })
    node(sector, 'Radial rib', 1, { length: outer - inner },
      [[{ x: 0, y: inner }, { x: 0, y: outer }]], { angle: -step / 2 })
    const arch = node(sector, 'Main arch', 1, { inner, halfSpan, spring, halfAngle },
      [archPath(inner, halfAngle, halfSpan, spring, ratio)])
    subdivideArch(arch, rules)
  }

  const nodes = [...walk(root)]
  const levels = Array.from({ length: depth }, (_, i) =>
    nodes.filter(({ element }) => element.paths.length && element.level === i + 1).length)
  requireGeometry(levels.every(count => count > 0),
    'No subdivision fits at this depth. Reduce the minimum size or choose a lower depth.')
  return { root, nodes, layout, levels }
}
