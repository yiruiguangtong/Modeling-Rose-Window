import { defaults, radialLayout } from '../layout/radial.js'
import { generateCircle } from '../geometry/primitives.js'
import { drawingColors } from '../rendering/colors.js'

export function radialFields({ range }) {
  range('radius', 'Window radius', 4, 7, 0.1)
  range('sectors', 'Radial sectors', 6, 24)
  range('opening', 'Opening radius', 0.85, 3.3, 0.05)
  range('frameWidth', 'Outer frame width', 0.15, 0.75, 0.05)
}

export function radialGuides(pen, layout, boundaryColor = drawingColors.guide) {
  pen.line(generateCircle(Math.hypot(layout.halfSpan, layout.spring)).paths[0], drawingColors.guide, 1)
  for (const unit of layout.units) {
    pen.line(unit.boundary, boundaryColor, 1)
    pen.line(unit.axis, drawingColors.guide, 1)
  }
}

export function radialFrame(radius) {
  return { width: 2.22 * radius, height: 2.12 * radius }
}

const state = { ...defaults, construction: true }
export const radial = {
  title: 'Radial layout', state,
  fields(fields) {
    radialFields(fields)
    fields.toggle('construction', 'Construction guides')
  },
  render(pen) {
    const layout = radialLayout(state)
    if (state.construction) radialGuides(pen, layout, drawingColors.sectorEdge)
    for (const path of [...layout.frame, ...layout.center]) pen.line(path, drawingColors.outline, 3)
    for (const unit of layout.units) pen.line(unit.path, drawingColors.outline, 3)
    return {
      count: layout.sectors + 2, frame: radialFrame(layout.radius),
      legend: state.construction ? [
        { color: drawingColors.sectorEdge, label: 'Sector edges' },
        { color: drawingColors.guide, label: 'Axes & spring circle' },
      ] : [],
      note: layout.sectors + ' equal sectors · ' + (360 / layout.sectors).toFixed(2) + '° per sector.',
    }
  },
}
