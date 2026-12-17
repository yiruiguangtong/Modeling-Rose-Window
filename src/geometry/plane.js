export const TAU = 2 * Math.PI
export const EPS = 1e-8
export const origin = { x: 0, y: 0 }

export class GeometryError extends RangeError {}

export function requireGeometry(condition, message) {
  if (!condition) throw new GeometryError(message)
}

export function length(value, name) {
  requireGeometry(Number.isFinite(value) && value > EPS && value <= 1e6,
    name + ' must be positive, finite and at most 1,000,000.')
}

export function polar(radius, angle, center = origin) {
  return { x: center.x + radius * Math.cos(angle), y: center.y + radius * Math.sin(angle) }
}

// Local coordinates are scaled, rotated counterclockwise, then translated.
export function transform({ x = 0, y = 0, angle = 0, scale = 1 } = {}) {
  const c = Math.cos(angle) * scale
  const s = Math.sin(angle) * scale
  return p => ({ x: x + c * p.x - s * p.y, y: y + s * p.x + c * p.y })
}

export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
