import { parameters, presets, ornaments, resolveRules } from '../rules/parameters.js'
import { structureRenderer, stoneFields } from './structure.js'
import { radialFields } from './radial.js'

function initial(preset) {
  return { ...parameters(preset), view: '3D stone', wireframe: false }
}

const state = initial()
export const designer = {
  title: 'Window generator', state, perspective: true,
  fields(fields) {
    fields.select('preset', 'Style preset', Object.keys(presets), true,
      preset => Object.assign(state, initial(preset)))
    fields.action('reset-model', 'Reset defaults', () => Object.assign(state, initial()))
    fields.number('seed', 'Random seed', 0, 999999)
    fields.range('depth', 'Generation depth', 1, 3)
    fields.select('subdivision', 'Subdivision · level 2', ['Lancets', 'Roundels'])
    fields.select('ornament', 'Ornament · level 3', ornaments)
    radialFields(fields)
    fields.range('riseRatio', 'Arch rise / half-span', 1.2, 1.9, 0.05)
    fields.range('minFeature', 'Minimum feature', 0.06, 0.22, 0.01)
    stoneFields(fields)
  },
  render: structureRenderer(state, resolveRules),
}
