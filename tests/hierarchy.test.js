import { describe, it, expect } from 'vitest'
import { generateTracery, minimum } from '../src/rules/tracery.js'
import { EPS, TAU, transform, distance } from '../src/geometry/plane.js'
import { defaults, riseRatio } from '../src/layout/radial.js'
import { walk } from '../src/rules/tree.js'

const build = (options = {}) => generateTracery({ ...defaults, depth: 3, ...options })

// Test in the parent's local coordinates, against analytic regions. Include
// descendants, not just immediate children. A sector has no paths of its own.
function inside(parent, p) {
  const d = parent.dimensions
  const r = Math.hypot(p.x, p.y)
  switch (parent.type) {
    case 'Sector':
      return r >= d.inner - EPS && r <= d.outer + EPS &&
        Math.abs(Math.atan2(p.x, p.y)) <= d.angle / 2 + EPS
    case 'Main arch':
    case 'Lancet': {
      if (r < d.inner - EPS || Math.abs(p.x) > p.y * Math.tan(d.halfAngle) + EPS) return false
      if (p.y <= d.spring) return true
      const c = d.halfSpan * (riseRatio ** 2 - 1) / 2
      return Math.hypot(Math.abs(p.x) + c, p.y - d.spring) <= c + d.halfSpan + EPS
    }
    default:
      return r <= (d.opening ?? d.radius) + EPS
  }
}

function inspect(parent, limit) {
  for (const child of parent.children) {
    expect(child.parentId).toBe(parent.id)
    expect(child.level).toBeGreaterThanOrEqual(parent.level)
    expect(child.level).toBeLessThanOrEqual(parent.level + 1)
    for (const { element, toWorld } of walk(child)) {
      for (const path of element.paths) {
        if (!path.every(p => inside(parent, toWorld(p)))) {
          throw Error(element.type + ' ' + element.id + ' outside ' + parent.type)
        }
      }
    }
    const d = child.dimensions
    if (d.halfSpan) {
      expect(Math.min(2 * d.halfSpan, 2 * d.inner * Math.sin(d.halfAngle),
        d.spring - d.inner)).toBeGreaterThanOrEqual(limit - EPS)
    } else if (d.radius) {
      const size = child.type.endsWith('foil') ? d.radius : 2 * d.radius
      expect(size).toBeGreaterThanOrEqual(limit - EPS)
    }
    inspect(child, limit)
  }
}

describe('Hierarchical generation', () => {
  for (const sectors of [6, 8, 12, 16, 24]) {
    it('contains every generated point and bounds recursion for ' + sectors + ' sectors', () => {
      const { root, nodes, levels } = build({ sectors })
      expect(root.parentId).toBeNull()
      expect(new Set(nodes.map(n => n.element.id)).size).toBe(nodes.length)
      expect(levels.every(n => n > 0)).toBe(true)
      expect(nodes.every(n => n.element.level <= 3)).toBe(true)
      inspect(root, minimum)
    })
  }
  it('retains the previous levels exactly and introduces new geometry', () => {
    const models = [1, 2, 3].map(depth => build({ depth }))
    const geometry = (model, depth) => model.nodes
      .filter(n => n.element.level <= depth)
      .map(({ element }) => [element.type, element.pose, element.paths])
    for (const [i, model] of models.entries()) {
      expect(model.levels).toHaveLength(i + 1)
      expect(model.nodes.every(n => n.element.level <= i + 1)).toBe(true)
      expect(geometry(model, 3)).toEqual(geometry(models[2], i + 1))
    }
    expect(models[0].levels[0]).toBe(2 + 2 * defaults.sectors)
    const types = models[2].nodes.map(n => n.element.type)
    for (const type of ['Lancet', 'Oculus', 'Hub', 'Roundel', 'Trefoil', 'Quatrefoil', 'Mullion']) {
      expect(types).toContain(type)
    }
  })
  it('rotates all sector descendants together', () => {
    const { root } = build()
    const sectors = root.children.filter(e => e.type === 'Sector')
    const rotate = transform({ angle: TAU / defaults.sectors })
    const points = sector => [...walk(sector)].flatMap(n => n.element.paths.flat().map(n.toWorld))
    const first = points(sectors[0])
    const next = points(sectors[1])
    expect(first.every((p, i) => distance(rotate(p), next[i]) < EPS)).toBe(true)
  })
  it('packs tangent roundels and stops subdivision at the size limit', () => {
    const regular = build()
    const roundels = regular.root.children[1].children.filter(e => e.type === 'Roundel')
    expect(roundels.length).toBe(defaults.sectors)
    expect(distance(roundels[0].pose, roundels[1].pose)).toBeCloseTo(2 * roundels[0].dimensions.radius)
    const fine = build({ minFeature: 0.06 })
    expect(fine.levels[2]).toBeGreaterThan(regular.levels[2])
    inspect(fine.root, 0.06)
  })
  it('shares both crown contacts even when narrow sectors prevent further lancets', () => {
    const { nodes, root } = build({ sectors: 24 })
    const shared = (a, b) => {
      const first = a.paths[0].slice(0, -1).map(transform(a.pose))
      const second = b.paths[0].map(transform(b.pose))
      return first.filter(p => second.some(q => distance(p, q) < EPS)).length
    }
    const roundels = root.children[1].children.filter(e => e.type === 'Roundel')
    expect(shared(roundels[0], roundels[1])).toBe(1)
    for (const { element } of nodes.filter(n => n.element.type === 'Main arch')) {
      const oculus = element.children.find(c => c.type === 'Oculus')
      expect(shared(oculus, element)).toBe(2)
    }
  })
  it('rejects invalid depth, undersized primary features and impossible windows', () => {
    for (const options of [{ depth: 0 }, { depth: 4 }, { depth: 1.5 }, { minFeature: 0 },
      { minFeature: 0.4 }, { radius: 4, opening: 3.3 }, { sectors: 6, opening: 2.45 }]) {
      expect(() => build(options)).toThrow(RangeError)
    }
  })
})
