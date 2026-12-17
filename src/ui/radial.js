import { defaults, radialLayout } from '../layout/radial.js'
import { generateCircle } from '../geometry/primitives.js'

export function radialFields({ range }) {
  range('radius', 'Window radius', 4, 7, 0.1)
  range('sectors', 'Radial sectors', 6, 24)
  range('opening', 'Opening radius', 0.85, 3.3, 0.05)
  range('frameWidth', 'Outer frame width', 0.15, 0.75, 0.05)
}

export function radialGuides(pen, layout) {
  pen.line(generateCircle(Math.hypot(layout.halfSpan, layout.spring)).paths[0], '#586d88', 1)
  for (const unit of layout.units) {
    pen.line(unit.boundary, '#cc9a63', 1.4)
    pen.line(unit.axis, '#586d88', 1)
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
    if (state.construction) radialGuides(pen, layout)
    for (const path of [...layout.frame, ...layout.center]) pen.line(path, '#62e5d0', 2.5)
    for (const unit of layout.units) pen.line(unit.path, '#bcbbff', 2)
    return {
      count: layout.sectors + 2, frame: radialFrame(layout.radius),
      legend: state.construction ? ['#e1ae76 Sector edges', '#91a8c8 Axes & spring circle'] : [],
      note: layout.sectors + ' equal sectors · ' + (360 / layout.sectors).toFixed(2) + '° per sector.',
    }
  },
}
