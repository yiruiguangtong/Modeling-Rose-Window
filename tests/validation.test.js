import { describe, it, expect } from 'vitest'
import { defaults } from '../src/layout/radial.js'
import { inspectWindow } from '../src/validation/validate.js'
import { fault } from '../src/validation/examples.js'

const params = { ...defaults, depth: 3 }

describe('Sampled geometric validation', () => {
  for (const sectors of [6, 7, 8, 9, 10, 11, 12, 14, 16, 18, 20, 23, 24]) {
    it('permits structural contacts in ' + sectors + ' sectors', () => {
      const { report } = inspectWindow({ ...params, sectors, radius: 5 + sectors / 20,
        depth: sectors % 3 + 1, opening: 1 + sectors / 100 })
      expect(report.issues).toEqual([])
      expect(report.ok).toBe(true)
      expect(report.elements).toBeGreaterThan(sectors)
    })
  }
  for (const [name, rule] of Object.entries({
    'Outside boundary': 'Boundary', 'Crossing rib': 'Intersection', 'Duplicate arch': 'Duplicate',
    'Open ring': 'Profile', 'Collapsed edge': 'Profile', 'Negative span': 'Dimensions',
    'Undersized rib': 'Size', 'Broken symmetry': 'Symmetry',
  })) {
    it('reports the offending element for ' + name, () => {
      const { report } = inspectWindow(params, fault(name))
      expect(report.ok).toBe(false)
      expect(report.issues.some(issue => issue.rule === rule && issue.id.startsWith('W.'))).toBe(true)
    })
  }
  it('rejects invalid parameters, non-finite vertices and self-intersection', () => {
    expect(inspectWindow({ ...params, radius: 0 }).report.ok).toBe(false)
    for (const edit of [path => { path[0].x = NaN }, path => { [path[4], path[8]] = [path[8], path[4]] }]) {
      const { report } = inspectWindow(params, m => edit(m.root.children[1].paths[0]))
      expect(report.ok).toBe(false)
      expect(report.invalidProfiles + report.intersections).toBeGreaterThan(0)
    }
  })
})
