import { describe, expect, it } from 'vitest'
import { Group, Vector3 } from 'three'
import { parameters, presets, resolveRules, ornaments } from '../src/rules/parameters.js'
import { inspectWindow } from '../src/validation/validate.js'
import { buildStone, disposeStone } from '../src/meshing/stone.js'
import { createDrawing } from '../src/rendering/drawing.js'

const styles = Object.keys(presets)
const inspect = settings => inspectWindow(resolveRules(settings))

describe('Shared parameter pipeline', () => {
  for (const preset of styles) {
    it('validates ' + preset + ' with its defaults and alternate seeds', () => {
      for (const seed of [presets[preset].seed, 0, 731, 999999]) {
        const { report } = inspect({ ...parameters(preset), seed })
        expect(report.issues).toEqual([])
        expect(report.ok).toBe(true)
      }
    })
    it('avoids degenerate triangles and inverted front/back faces for ' + preset, () => {
      const settings = parameters(preset)
      const { group } = buildStone(inspect(settings).report, settings)
      const a = new Vector3(), b = new Vector3(), c = new Vector3()
      let invalid = 0
      for (const { geometry } of group.children) {
        const { position } = geometry.attributes
        const indices = geometry.index.array
        for (let i = 0; i < indices.length; i += 3) {
          a.fromBufferAttribute(position, indices[i])
          b.fromBufferAttribute(position, indices[i + 1])
          c.fromBufferAttribute(position, indices[i + 2])
          const flat = a.z === b.z && a.z === c.z
          const normal = b.sub(a).cross(c.sub(a))
          if (normal.lengthSq() < 1e-24 || (flat && normal.z * a.z <= 0)) invalid++
        }
      }
      expect(invalid).toBe(0)
      disposeStone(group)
    })
  }
  it('changes structural rules between presets', () => {
    const groups = styles.map(name => inspect(parameters(name)).model.nodes.map(n => n.element.type))
    expect(groups[0]).not.toContain('Oculus')
    expect(groups[1]).toContain('Quatrefoil')
    expect(groups[1]).not.toContain('Lancet')
    expect(groups[2]).toContain('Lancet')
    expect(groups[2]).toContain('Trefoil')
    expect(groups[2]).toContain('Quatrefoil')
  })
  it('repeats coordinates from the same seed and varies them across seeds', () => {
    const sample = seed => JSON.stringify(inspect({ ...parameters(), seed }).model.root)
    const first = sample(42)
    expect(sample(43)).not.toBe(first)
    expect(sample(42)).toBe(first)
    const edited = parameters()
    edited.radius = 6.7
    expect(parameters().radius).toBe(5)
  })
  it('supports independent ornament selection and arch proportions', () => {
    for (const [i, ornament] of ornaments.entries()) {
      const { report, model } = inspect({ ...parameters(), ornament, riseRatio: [1.2, 1.4, 1.65, 1.9][i] })
      expect(report.ok).toBe(true)
      expect(model.layout.rise / model.layout.halfSpan).toBeCloseTo([1.2, 1.4, 1.65, 1.9][i])
      const types = model.nodes.map(n => n.element.type)
      expect(types.includes('Trefoil')).toBe(['Mixed', 'Trefoil'].includes(ornament))
      expect(types.includes('Quatrefoil')).toBe(['Mixed', 'Quatrefoil'].includes(ornament))
    }
  })
  it('rejects invalid parameters and unknown styles', () => {
    for (const seed of [NaN, -1, 1000000, 0.1]) expect(() => resolveRules({ ...parameters(), seed })).toThrow()
    expect(() => parameters('unknown')).toThrow()
    expect(inspect({ ...parameters(), riseRatio: 1 }).report.ok).toBe(false)
  })
  it('detaches drawings and disposes every geometry and shared material on regeneration', () => {
    const scene = new Group()
    const reports = styles.map(name => inspect(parameters(name)).report)
    for (let i = 0; i < 12; i++) {
      const index = i % styles.length
      const stone = buildStone(reports[index], { ...parameters(styles[index]), wireframe: i % 2 === 0 })
      const drawing = createDrawing()
      drawing.stone(stone.group)
      scene.add(drawing.group)
      expect(scene.children.length).toBe(1)
      let geometries = 0, materials = 0
      for (const mesh of stone.group.children) {
        mesh.geometry.addEventListener('dispose', () => geometries++)
      }
      stone.group.children[0].material.addEventListener('dispose', () => materials++)
      drawing.dispose()
      expect(geometries).toBe(stone.meshes)
      expect(materials).toBe(1)
      expect(scene.children.length).toBe(0)
    }
  })
})
