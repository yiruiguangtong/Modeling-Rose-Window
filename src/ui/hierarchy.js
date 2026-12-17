import { defaults } from '../layout/radial.js'
import { generateTracery, minimum } from '../rules/tracery.js'
import { radialFields, radialFrame, radialGuides } from './radial.js'
import { levelColors as colors, levelWidths } from '../rendering/colors.js'
import { updateRange } from './fields.js'

const state = { ...defaults, depth: 3, minFeature: minimum, construction: false,
  display: 'Through level', level: 3 }
const tree = document.querySelector('#tree')

function describe(element) {
  const values = { ...element.pose, ...element.dimensions }
  return Object.entries(values).map(([name, value]) => {
    const radians = name === 'angle' || name === 'halfAngle'
    return name + ' ' + (radians ? (value * 180 / Math.PI).toFixed(2) + '°' : value.toFixed(3))
  }).join(' · ')
}

function branch(element) {
  const section = document.createElement('details')
  const heading = document.createElement('summary')
  heading.style.color = colors[element.level - 1] ?? 'var(--text)'
  heading.textContent = element.type + ' · ' + element.id
  section.open = element.level === 0
  const info = document.createElement('p')
  info.textContent = 'L' + element.level + ' · ' + describe(element)
  section.append(heading, info)
  for (const child of element.children) section.append(branch(child))
  return section
}

export const hierarchy = {
  title: 'Hierarchy', state,
  fields(fields) {
    fields.range('depth', 'Generation depth', 1, 3, 1, depth => {
      state.level = depth
      const slider = document.getElementById('level')
      slider.max = depth
      slider.value = depth
      updateRange(slider)
    })
    radialFields(fields)
    fields.range('minFeature', 'Minimum feature', 0.06, 0.22, 0.01)
    fields.toggle('construction', 'Construction guides')
    fields.select('display', 'Level display', ['Through level', 'Only this level'])
    fields.range('level', 'Inspect level', 1, state.depth)
  },
  render(pen) {
    const { nodes, root, layout, levels } = generateTracery(state)
    if (state.construction) radialGuides(pen, layout)
    let count = 0
    for (const { element, toWorld } of nodes) {
      const { level, paths } = element
      if (!paths.length || level > state.level) continue
      if (state.display === 'Only this level' && level !== state.level) continue
      for (const path of paths) pen.line(path.map(toWorld), colors[level - 1], levelWidths[level - 1])
      count++
    }
    return {
      root, count, frame: radialFrame(layout.radius),
      legend: levels.map((n, i) => ({ color: colors[i], label: 'L' + (i + 1) + ' · ' + n })),
      note: count + ' visible of ' + levels.reduce((a, b) => a + b) +
        ' elements. Small subdivisions stop at the size limit.',
    }
  },
  debug({ root }) {
    tree.replaceChildren(branch(root))
  },
}
