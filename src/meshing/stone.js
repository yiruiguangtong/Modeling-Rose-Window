import { Group, Mesh, MeshStandardMaterial } from 'three'
import { requireGeometry, length } from '../geometry/plane.js'
import { sweep } from './sweep.js'

// Related members are recessed progressively, avoiding coplanar surfaces
// where a secondary member runs into its supporting arch.
const proportions = {
  'Outer frame': [1, 1], 'Central ring': [1, 0.96],
  'Radial rib': [0.85, 0.84], 'Main arch': [1, 0.92],
  Mullion: [0.61, 0.66], Lancet: [0.62, 0.74],
  Oculus: [0.72, 0.80], Roundel: [0.56, 0.76], Hub: [0.7, 0.83],
  Trefoil: [0.42, 0.54], Quatrefoil: [0.47, 0.56],
}

function member(element, paths, params) {
  const { type, dimensions: d, level } = element
  const [widthScale, relief] = proportions[type]
  let path = paths[0]
  let width = params.width * widthScale
  if (paths.length === 2) {
    // Match the exact radii of the two concentric boundaries. A polygon
    // miter stretches by sec(pi/n), so compensate in the width.
    const thickness = d.width ?? d.radius - d.opening
    width = thickness * Math.cos(Math.PI / (path.length - 1))
    const scale = 1 - thickness / (2 * d.radius)
    path = path.map(p => ({ x: p.x * scale, y: p.y * scale }))
  } else {
    if (level === 3) width *= 0.76
    // Scale down a secondary member so it cannot consume a small opening.
    if (d.radius) width = Math.min(width, d.radius * 0.24)
    if (d.halfSpan) width = Math.min(width, d.halfSpan * 0.42, d.inner * Math.sin(d.halfAngle) * 0.72)
  }
  const depth = params.stoneDepth * relief * (level === 3 ? 0.82 : 1)
  const bevel = Math.min(params.bevel, width * 0.28, depth * 0.25)
  return sweep(path, width, depth, bevel)
}

export function disposeStone(group) {
  const materials = new Set()
  for (const mesh of group.children) {
    mesh.geometry.dispose()
    materials.add(mesh.material)
  }
  for (const material of materials) material.dispose()
  group.clear()
  group.removeFromParent()
}

export function buildStone(report, params) {
  requireGeometry(report.ok, 'Fix the 2D validation errors before building stone.')
  length(params.width, 'Tracery width')
  length(params.stoneDepth, 'Stone depth')
  requireGeometry(params.width <= 0.18 && params.stoneDepth <= 1.5, 'Stone section exceeds the supported range.')
  requireGeometry(Number.isFinite(params.bevel) && params.bevel >= 0 &&
    params.bevel < Math.min(params.width, params.stoneDepth) / 2, 'Bevel must be smaller than half the section.')
  const group = new Group()
  const material = new MeshStandardMaterial({
    color: params.wireframe ? 0x54504a : 0xd8d0c2, roughness: 0.94, flatShading: true,
    fog: false, wireframe: params.wireframe ?? false,
  })
  const paths = new Map()
  for (const entry of report.drawable) {
    if (!paths.has(entry.element)) paths.set(entry.element, [])
    paths.get(entry.element).push(entry.points)
  }
  let triangles = 0, vertices = 0
  try {
    for (const [element, curves] of paths) {
      const geometry = member(element, curves, params)
      const mesh = new Mesh(geometry, material)
      mesh.castShadow = mesh.receiveShadow = !material.wireframe
      mesh.name = element.id + ' ' + element.type
      group.add(mesh)
      triangles += geometry.index.count / 3
      vertices += geometry.attributes.position.count
    }
  } catch (error) {
    disposeStone(group)
    material.dispose()
    throw error
  }
  return { group, triangles, vertices, meshes: group.children.length }
}
