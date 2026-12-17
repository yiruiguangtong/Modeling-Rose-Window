import { describe, it, expect } from 'vitest'
import { distance, transform, TAU, EPS } from '../src/geometry/plane.js'
import { generateArc, generateCircle, generateRing, generatePointedArch,
  generateTrefoil, generateQuatrefoil } from '../src/geometry/primitives.js'

function expectSymmetry(points, map) {
  for (const p of points) {
    expect(points.some(q => distance(map(p), q) <= EPS)).toBe(true)
  }
}

describe('Primitive profiles', () => {
  for (const r of [0.2, 1, 7.5]) {
    it('closes circles, rings and foils at radius ' + r, () => {
      for (const profile of [generateCircle(r), generateRing(r, r / 3), generateTrefoil(r), generateQuatrefoil(r)]) {
        for (const path of profile.paths) {
          expect(path.at(-1)).toEqual(path[0])
          expect(path.every(p => Number.isFinite(p.x) && Number.isFinite(p.y))).toBe(true)
          expectSymmetry(path, p => ({ x: -p.x, y: p.y }))
        }
        for (const a of profile.arcs) {
          expect(a.points.every(p => Math.abs(distance(a.center, p) - a.radius) < EPS)).toBe(true)
        }
      }
      const ring = generateRing(r, r / 3)
      expect(ring.paths[1][0].x).toBeCloseTo(2 * r / 3)
      expect(ring.paths[1][1].y).toBeLessThan(0)
    })
    it('joins circular arch halves at the apex for span ' + 2 * r, () => {
      const { arcs, paths } = generatePointedArch(2 * r, 1.8 * r)
      expect(arcs.length).toBe(2)
      expect(distance(arcs[0].points.at(-1), arcs[1].points[0])).toBeLessThan(EPS)
      expect(distance(arcs[0].points.at(-1), { x: 0, y: 1.8 * r })).toBeLessThan(EPS)
      expect(paths[0][0].x).toBeCloseTo(-r)
      expect(paths[0].at(-1).x).toBeCloseTo(r)
      expectSymmetry(paths[0], p => ({ x: -p.x, y: p.y }))
    })
  }
  it('joins lobes and has n-fold symmetry', () => {
    for (const [n, make] of [[3, generateTrefoil], [4, generateQuatrefoil]]) {
      const { arcs, paths } = make(2)
      expect(arcs.length).toBe(n)
      arcs.forEach((a, i) => expect(distance(a.points.at(-1), arcs[(i + 1) % n].points[0])).toBeLessThan(EPS))
      expectSymmetry(paths[0], transform({ angle: TAU / n }))
    }
  })
  it('preserves circular arc endpoints and signed sweep', () => {
    const path = generateArc(3, Math.PI / 2, -Math.PI / 2).paths[0]
    expect(distance(path[0], { x: 0, y: 3 })).toBeLessThan(EPS)
    expect(distance(path.at(-1), { x: 3, y: 0 })).toBeLessThan(EPS)
  })
  it('rejects invalid parameters before sampling', () => {
    for (const bad of [() => generateCircle(NaN), () => generateRing(1, 1), () => generateArc(1, 0, 0),
      () => generateArc(1, Infinity, TAU), () => generatePointedArch(3, 1.5),
      () => generateTrefoil(-1), () => generateQuatrefoil(Infinity)]) expect(bad).toThrow(RangeError)
  })
})
