import { defaults } from '../layout/radial.js'
import { generateCircle } from '../geometry/primitives.js'
import { radialFields, radialFrame } from './radial.js'
import { inspectWindow } from '../validation/validate.js'
import { examples, fault } from '../validation/examples.js'
import { drawingColors, levelWidths } from '../rendering/colors.js'

const state = { ...defaults, depth: 3, example: 'Generated window' }

export function reportPanel(report) {
  const panel = document.getElementById('report')
  panel.replaceChildren()
  panel.hidden = !report
  if (!report) return
  panel.className = report.ok ? 'pass' : 'fail'
  const heading = document.createElement('strong')
  heading.textContent = report.ok ? 'PASS' : 'FAIL'
  panel.append(heading)
  const metrics = document.createElement('dl')
  for (const [label, value] of Object.entries({
    Elements: report.elements, 'Intersecting pairs': report.intersections,
    'Boundary violations': report.boundaries, 'Invalid profiles': report.invalidProfiles,
    Depth: report.depth, Validation: report.ms.toFixed(1) + ' ms',
  })) {
    const row = document.createElement('div')
    const dt = document.createElement('dt'), dd = document.createElement('dd')
    dt.textContent = label
    dd.textContent = value
    row.append(dt, dd)
    metrics.append(row)
  }
  panel.append(metrics)
  for (const issue of report.issues) {
    const message = document.createElement('p')
    message.textContent = issue.rule + ' · ' + issue.type + ' ' + issue.id + ' — ' + issue.reason
    panel.append(message)
  }
}

export function drawInspection(pen, report, settings) {
  const bad = new Set(report.issues.flatMap(issue => [issue.id, issue.other]))
  for (const { element, points } of report.drawable) {
    if (bad.has(element.id)) continue
    const color = element.level === 1 ? drawingColors.outline : drawingColors.detail
    pen.line(points, color, levelWidths[element.level - 1])
  }
  for (const { element, points } of report.drawable) {
    if (bad.has(element.id)) pen.line(points, drawingColors.failure, 4)
  }
  if (!report.drawable.length) {
    for (const radius of [settings.opening, settings.radius - settings.frameWidth, settings.radius]) {
      pen.line(generateCircle(radius).paths[0], drawingColors.failure)
    }
  }
}

export const validation = {
  title: 'Geometry validation', state,
  fields(fields) {
    fields.select('example', 'Inspection case', Object.keys(examples))
    fields.range('depth', 'Generation depth', 1, 3)
    radialFields(fields)
  },
  render(pen) {
    const { report } = inspectWindow(state, fault(state.example))
    drawInspection(pen, report, state)
    return { report, count: report.elements, frame: radialFrame(state.radius),
      note: 'Sampled 2D paths. Shared joints are permitted. Red marks failed elements.' }
  },
}
