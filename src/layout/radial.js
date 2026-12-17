import { EPS, TAU, length, polar, requireGeometry, transform } from '../geometry/plane.js'
import { generatePointedArch } from '../geometry/primitives.js'

export const defaults = { radius: 5, sectors: 12, opening: 1.25, frameWidth: 0.35 }
export const riseRatio = 1.45

// Use identical angular samples in every sector, including the arch feet,
// sector boundaries and tips. This keeps the tessellated contacts exact.
export function circularBoundary(radius, sectors) {
  const count = 32 * sectors
  const path = Array.from({ length: count }, (_, i) => polar(radius, Math.PI / 2 + i * TAU / count))
  return [...path, path[0]]
}

export function radialLayout({ radius, sectors, opening, frameWidth, riseRatio: ratio = riseRatio,
  archTicks = 14, collarFraction = 0.035 }) {
  length(radius, 'Window radius')
  length(opening, 'Opening radius')
  length(frameWidth, 'Frame width')
  requireGeometry(Number.isFinite(ratio) && ratio >= 1.2 && ratio <= 1.9,
    'Arch rise must be 1.2 to 1.9 times the half-span.')
  requireGeometry([10, 12, 14].includes(archTicks) && collarFraction >= 0.035 && collarFraction <= 0.06,
    'Invalid sector clearance or collar thickness.')
  requireGeometry(Number.isInteger(sectors) && sectors >= 6 && sectors <= 24,
    'Choose an integer sector count from 6 to 24.')
  const step = TAU / sectors
  const outer = radius - frameWidth
  const collar = collarFraction * radius
  const inner = opening + collar
  const depth = outer - inner
  requireGeometry(depth >= 0.24 * radius - EPS,
    'Too little space between rings. Reduce the opening or frame width.')

  // Draw one sector around +Y. Reserve at least 1/8 of its angle for ribs.
  // At the spring line, a = spring * tan(t) and spring = outer - ratio * a.
  const t = archTicks * step / 32
  const slope = Math.tan(t)
  const halfSpan = outer * slope / (1 + ratio * slope)
  const rise = ratio * halfSpan
  const spring = outer - rise
  requireGeometry(spring > inner + EPS,
    'The arch needs more radial depth. Reduce the opening or increase the sector count.')
  const crown = generatePointedArch(2 * halfSpan, rise).paths[0].map(transform({ y: spring }))
  // Follow the same edges as the collar, from right to left.
  const foot = Array.from({ length: 2 * archTicks + 1 }, (_, j) =>
    polar(inner, Math.PI / 2 + (j - archTicks) * step / 32))
  const profile = [...crown, ...foot, crown[0]]
  const frame = [circularBoundary(radius, sectors), circularBoundary(outer, sectors).reverse()]
  const center = [circularBoundary(inner, sectors), circularBoundary(opening, sectors).reverse()]
  const units = Array.from({ length: sectors }, (_, i) => {
    const angle = i * step
    const axis = Math.PI / 2 + angle
    return {
      angle, path: profile.map(transform({ angle })),
      boundary: [polar(inner, axis - step / 2), polar(outer, axis - step / 2)],
      axis: [polar(inner, axis), polar(outer, axis)],
    }
  })
  return { radius, sectors, opening, frameWidth, frame, center, inner, outer, collar,
    step, halfAngle: t, halfSpan, spring, rise, profile, units }
}
