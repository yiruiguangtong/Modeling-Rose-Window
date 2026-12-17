import { createDrawing, markerSymbol } from '../rendering/drawing.js'
import { GeometryError } from '../geometry/plane.js'
import { createFields } from './fields.js'
import { gallery } from './gallery.js'
import { radial } from './radial.js'
import { hierarchy } from './hierarchy.js'
import { validation, reportPanel } from './validation.js'
import { structure } from './structure.js'
import { designer } from './designer.js'

const stages = [{ title: 'Test scene' }, gallery, radial, hierarchy, validation, structure, designer]
const get = id => document.getElementById(id)

export function setupStages({ scene, objects, cameras, draw, setDrawingTheme }) {
  const selector = get('stage')
  stages.forEach(({ title }, i) => selector.add(new Option('Stage ' + i + ' · ' + title, i)))
  selector.onchange = () => { location.hash = 'stage-' + selector.value }
  let stage, drawing, result
  const saved = new Map()
  const validStates = new Map()

  function refresh({ rebuild = false, reset = false } = {}) {
    if (rebuild) {
      get('fields').replaceChildren()
      stage.fields(createFields(get('fields'), stage.state, refresh))
    }
    const next = createDrawing(get('labels'))
    const note = get('note')
    try {
      const model = stage.render(next)
      next.finish()
      drawing?.dispose()
      drawing = next
      scene.add(next.group)
      get('legend').replaceChildren()
      for (const entry of model.legend ?? []) {
        const tag = document.createElement('span')
        tag.append(markerSymbol(entry), entry.label)
        get('legend').append(tag)
      }
      note.textContent = model.note
      get('stats').hidden = !model.stats
      get('stats').textContent = model.stats ?? ''
      reportPanel(model.report)
      const failed = stage.perspective && model.report?.ok === false
      get('geometry-error').hidden = !failed
      if (failed) get('geometry-error').textContent = 'FAIL · ' + model.report.issues[0].reason
      if (model.report?.ok !== false) validStates.set(stage, { ...stage.state })
      const fit = model.frame.width !== result?.frame.width || model.frame.height !== result?.frame.height
      result = model
      cameras.setFrame(model.frame)
      if (reset) document.querySelector('[data-view=perspective]').click()
      else if (fit) cameras.reset()
      stage.debug?.(model)
      draw()
    } catch (error) {
      next.dispose()
      if (!(error instanceof GeometryError)) throw error
      const warning = get('geometry-error')
      warning.hidden = false
      warning.textContent = 'FAIL · ' + error.message + (result?.report?.ok === false
        ? ' Showing the previous diagnostic.' : result ? ' Showing last valid drawing.' : '')
      reportPanel(undefined)
    }
  }

  function switchStage() {
    // Keep the last accepted parameters for a stage when leaving a failed edit.
    if (validStates.has(stage)) Object.assign(stage.state, validStates.get(stage))
    get('geometry-error').hidden = true
    const index = stages.findIndex((_, i) => location.hash === '#stage-' + i)
    selector.selectedIndex = index < 0 ? stages.length - 1 : index
    stage = stages[selector.selectedIndex]
    const active = Boolean(stage.render)
    setDrawingTheme(active, stage === structure || stage === designer)
    drawing?.dispose()
    drawing = result = undefined
    cameras.setFrame(undefined)
    get('model').hidden = !active
    get('tree-panel').hidden = !stage.debug
    get('tree').replaceChildren()
    get('model-title').textContent = stage.title
    get('model').open = true
    for (const label of get('visibility').children) {
      const name = label.dataset.layer
      const input = label.querySelector('input')
      label.hidden = active && name in objects
      if (active && !saved.has(name)) saved.set(name, input.checked)
      input.checked = active ? false : saved.get(name) ?? input.checked
      input.onchange()
    }
    if (!active) saved.clear()
    if (active) refresh({ rebuild: true })
    const view = !active || (stage.perspective && stage.state.view === '3D stone') ? 'perspective' : 'front'
    document.querySelector('[data-view=' + view + ']').click()
    document.querySelector('aside').scrollTop = 0
  }
  window.addEventListener('hashchange', switchStage)
  switchStage()
  return {
    get active() { return Boolean(stage.render) },
    get triangles() { return result?.triangles },
    get count() { return stage.render ? result?.count ?? 0 : undefined },
    update(camera) { drawing?.update(camera) },
  }
}
