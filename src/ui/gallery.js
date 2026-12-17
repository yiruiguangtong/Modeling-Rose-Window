import { generateArc, generateCircle, generateRing, generatePointedArch,
  generateTrefoil, generateQuatrefoil } from '../geometry/primitives.js'
import { polar, transform } from '../geometry/plane.js'
import { drawingColors as colors } from '../rendering/colors.js'

const names = ['Circle', 'Ring', 'Circular arc', 'Pointed arch', 'Trefoil', 'Quatrefoil']
const centers = { label: 'Centers', color: colors.center, shape: 'circle' }
const controls = { label: 'Controls', color: colors.control, shape: 'square' }
const endpoints = { label: 'Endpoints', color: colors.endpoint, shape: 'diamond' }
const state = { primitive: 'All six', radius: 1, thickness: 0.25, sweep: 140,
  rise: 1.65, construction: true, samples: false }

export const gallery = {
  title: 'Primitive gallery', state,
  fields({ select, range, toggle }) {
    select('primitive', 'Profile', ['All six', ...names], true)
    const show = name => state.primitive === name || state.primitive === 'All six'
    range('radius', 'Scale', 0.65, 1.15, 0.05)
    if (show('Ring')) range('thickness', 'Ring width / radius', 0.1, 0.7, 0.05)
    if (show('Circular arc')) range('sweep', 'Arc sweep (°)', 20, 330, 5)
    if (show('Pointed arch')) range('rise', 'Rise / half-span', 1.1, 2, 0.05)
    toggle('construction', 'Construction guides')
    toggle('samples', 'Sampled points')
  },
  render(pen) {
    const { radius: r, thickness, sweep, rise, primitive, construction, samples } = state
    const angle = sweep * Math.PI / 180
    const profiles = [generateCircle(r), generateRing(r, thickness * r),
      generateArc(r, Math.PI / 2 - angle / 2, angle), generatePointedArch(2 * r, rise * r),
      generateTrefoil(r), generateQuatrefoil(r)]
    const all = primitive === 'All six'
    const arch = primitive === 'Pointed arch'
    const span = all ? 10.1 : arch && construction ? 10 : 3.9
    let count = 0
    profiles.forEach((profile, i) => {
      if (!all && primitive !== names[i]) return
      count++
      const x = all ? (i % 3 - 1) * 3.2 : 0
      const y = all ? (i < 3 ? 1.75 : -1.35) : 0
      const isArch = i === 3
      const move = transform({ x, y: y - (isArch && (all || !construction) ? rise * r / 2 : 0) })
      if (all) pen.label(names[i], { x, y: y - 1.36 })
      if (construction) {
        for (const a of profile.axes) {
          const extent = isArch ? rise * r + 0.2 : 1.28 * r
          pen.line([polar(isArch ? -0.15 : -extent, a), polar(extent, a)].map(move), colors.guide, 1)
        }
        for (const arc of profile.arcs) {
          const center = move(arc.center)
          if (!all || !isArch) {
            const shift = transform(center)
            pen.line(generateCircle(arc.radius).paths[0].map(shift), colors.guide, 1)
          }
          if (Math.abs(arc.sweep) < 2 * Math.PI) {
            pen.line([move(arc.points[0]), center, move(arc.points.at(-1))], colors.guide, 1)
          }
        }
      }
      for (const path of profile.paths) {
        pen.line(path.map(move), colors.outline, 3)
        if (samples) pen.dots(path.map(move), colors.sample, 1.6)
      }
      if (construction) {
        pen.markers(profile.arcs.map(a => move(a.center)), centers)
        pen.markers(profile.controls.map(move), controls)
        for (const arc of profile.arcs) {
          pen.markers([arc.points[0], arc.points.at(-1)].map(move), endpoints)
        }
      }
    })
    return { count, frame: { width: span, height: all ? 7 : arch && construction ? 6.5 : span },
      legend: construction ? [centers, controls, endpoints] : [],
      note: all ? 'Select a profile to inspect its full construction.' : 'Join tolerance 10⁻⁸ model units.' }
  },
}
