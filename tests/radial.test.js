import { describe, it, expect } from 'vitest'
import { defaults, radialLayout } from '../src/layout/radial.js'
import { distance, transform, EPS, TAU } from '../src/geometry/plane.js'

describe('Radial layout', () => {
  for (const sectors of [6, 8, 12, 16, 24]) {
    it('keeps ' + sectors + ' congruent units in disjoint sector interiors', () => {
      const layout = radialLayout({ ...defaults, sectors })
      const { units, step, inner, outer, frame, center, radius } = layout
      expect(units.length).toBe(sectors)
      expect(step * sectors).toBeCloseTo(TAU)
      const rotate = transform({ angle: step })
      for (const [i, unit] of units.entries()) {
        const next = units[(i + 1) % sectors]
        const local = transform({ angle: -unit.angle })
        expect(unit.angle).toBeCloseTo(i * step)
        expect(unit.path[0]).toEqual(unit.path.at(-1))
        expect(unit.path.every((p, j) => distance(rotate(p), next.path[j]) < EPS)).toBe(true)
        const radii = unit.path.map(p => Math.hypot(p.x, p.y))
        expect(Math.min(...radii)).toBeCloseTo(inner)
        expect(Math.max(...radii)).toBeCloseTo(outer)
        const contact = unit.path.filter(p => Math.abs(Math.hypot(p.x, p.y) - inner) < EPS)
        expect(contact.length).toBe(29)
        expect(contact.every(p => center[0].some(q => distance(p, q) < EPS))).toBe(true)
        // Each wedge is convex. Chords between these points stay strictly
        // inside the same wedge, proving separation from both neighbors.
        expect(unit.path.map(local).every(p => Math.abs(Math.atan2(p.x, p.y)) < step / 2 - EPS)).toBe(true)
      }
      for (const path of [...frame, ...center]) {
        expect(path.every(p => Math.hypot(p.x, p.y) <= radius + EPS)).toBe(true)
        expect(path.slice(0, -1).every((p, j) =>
          distance(rotate(p), path[(j + 32) % (path.length - 1)]) < EPS ||
          distance(rotate(p), path[(j - 32 + path.length - 1) % (path.length - 1)]) < EPS)).toBe(true)
      }
    })
  }
  it('updates both bounds and the profile when dimensions change', () => {
    const before = radialLayout(defaults)
    const after = radialLayout({ ...defaults, radius: 6, opening: 1.65, frameWidth: 0.55 })
    expect(after.outer).toBeCloseTo(5.45)
    expect(after.inner).toBeCloseTo(1.86)
    expect(after.profile).not.toEqual(before.profile)
  })
  it('rejects invalid counts, dimensions and exhausted annuli', () => {
    for (const param of [{ sectors: 5 }, { sectors: 25 }, { sectors: 9.5 },
      { opening: 4.5 }, { radius: NaN }, { frameWidth: 0 }, { opening: 3.1, sectors: 6 }]) {
      expect(() => radialLayout({ ...defaults, ...param })).toThrow(RangeError)
    }
  })
})
