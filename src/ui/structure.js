import { defaults } from '../layout/radial.js'
import { inspectWindow } from '../validation/validate.js'
import { buildStone, stoneDefaults } from '../meshing/stone.js'
import { radialFrame } from './radial.js'

export const structureDefaults = { ...defaults, ...stoneDefaults, depth: 3, wireframe: false, view: '3D stone' }

export function stoneFields(fields) {
  fields.select('view', 'Structure', ['3D stone', '2D paths'])
  fields.toggle('wireframe', 'Wireframe')
  fields.range('width', 'Tracery width', 0.045, 0.16, 0.005)
  fields.range('stoneDepth', 'Stone depth', 0.1, 1, 0.01)
  fields.range('bevel', 'Bevel size', 0, 0.03, 0.002)
}

// Each viewer caches one validated 2D result. Changing only the section
// or display mode reuses that result without retaining old meshes.
export function structureRenderer(state) {
  let key, report
  return pen => {
    const { width, stoneDepth, bevel, view, wireframe, ...geometry } = state
    const next = JSON.stringify(geometry)
    if (key !== next) {
      report = inspectWindow(geometry).report
      key = next
    }
    const frame = radialFrame(state.radius)
    if (view === '2D paths' || !report.ok) {
      const bad = new Set(report.issues.flatMap(issue => [issue.id, issue.other]))
      for (const { element, points } of report.drawable) {
        pen.line(points, bad.has(element.id) ? '#ff637e' : '#62e5d0')
      }
      return { frame, report, count: report.elements, triangles: 0,
        note: report.ok ? 'Validated paths before adding width.' : 'Generation stopped. Resolve the validation issues.' }
    }
    const stone = buildStone(report, { width, stoneDepth, bevel, wireframe })
    pen.stone(stone.group)
    const format = number => number.toLocaleString('en-US')
    return { frame, report, count: stone.meshes, triangles: stone.triangles,
      stats: format(stone.meshes) + ' meshes · ' + format(stone.vertices) + ' vertices · ' +
        format(stone.triangles) + ' triangles',
      note: 'Separate stone members. Secondary ribs are narrower and recessed.' }
  }
}

const state = { ...structureDefaults }
export const structure = {
  title: 'Stone structure', state, perspective: true,
  fields(fields) {
    stoneFields(fields)
    fields.range('depth', 'Generation depth', 1, 3)
  },
  render: structureRenderer(state),
}
