import { describe, expect, it } from 'vitest'
import { Raycaster, Vector3 } from 'three'
import { defaults } from '../src/layout/radial.js'
import { inspectWindow } from '../src/validation/validate.js'
import { buildStone, disposeStone } from '../src/meshing/stone.js'
import { stoneDefaults } from '../src/rules/parameters.js'

const { report } = inspectWindow({ ...defaults, depth: 3 })
const build = options => buildStone(report, { ...stoneDefaults, ...options })

describe('Stone solids', () => {
  it('shares one matte limestone or wireframe material across all members', () => {
    for (const wireframe of [false, true]) {
      const { group } = build({ wireframe })
      const material = group.children[0].material
      expect(group.children.every(mesh => mesh.material === material)).toBe(true)
      expect(material.color.getHexString()).toBe(wireframe ? '54504a' : 'd8d0c2')
      expect(material.roughness).toBeGreaterThan(0.9)
      disposeStone(group)
    }
  })

  it('creates one separate solid per member with finite, nonempty geometry', () => {
    const { group, meshes, vertices, triangles } = build()
    expect(meshes).toBe(report.elements)
    expect(vertices).toBeGreaterThan(0)
    expect(triangles).toBeGreaterThan(vertices)
    for (const mesh of group.children) {
      const { position, normal } = mesh.geometry.attributes
      expect(position.array.every(Number.isFinite)).toBe(true)
      expect(normal.array.every(Number.isFinite)).toBe(true)
      expect(mesh.geometry.boundingBox.min.z).toBeLessThan(0)
    }
    disposeStone(group)
    expect(group.children).toHaveLength(0)
  })
  it('keeps the center open through both faces and at a slight angle', () => {
    const { group } = build()
    for (const sign of [-1, 1]) {
      const ray = new Raycaster(new Vector3(0, 0, sign * 2), new Vector3(0, 0, -sign))
      expect(ray.intersectObject(group)).toHaveLength(0)
      ray.ray.direction.set(0.06, 0, -sign).normalize()
      expect(ray.intersectObject(group)).toHaveLength(0)
      ray.ray.direction.set(0, 0, -sign)
      ray.ray.origin.x = defaults.radius - defaults.frameWidth / 2
      const hit = ray.intersectObject(group)[0]
      expect(hit.face.normal.z).toBeCloseTo(sign)
      expect(hit.point.z).toBeCloseTo(sign * stoneDefaults.stoneDepth / 2)
    }
    disposeStone(group)
  })
  it('preserves the frame footprint, varies depth and supports zero bevel and wireframe', () => {
    for (const [stoneDepth, bevel] of [[0.15, 0], [0.85, 0.02]]) {
      const { group } = build({ stoneDepth, bevel, wireframe: true })
      const frame = group.children[0]
      expect(frame.material.wireframe).toBe(true)
      const bounds = frame.geometry.boundingBox
      expect(bounds.max.z - bounds.min.z).toBeCloseTo(stoneDepth)
      expect(bounds.max.x).toBeCloseTo(defaults.radius)
      expect(bounds.min.y).toBeCloseTo(-defaults.radius)
      disposeStone(group)
    }
  })
  it('blocks invalid sections and failed validation results', () => {
    for (const param of [{ stoneDepth: 0 }, { width: NaN }, { bevel: 0.06 }]) expect(() => build(param)).toThrow()
    expect(() => buildStone({ ok: false }, stoneDefaults)).toThrow()
  })
})
