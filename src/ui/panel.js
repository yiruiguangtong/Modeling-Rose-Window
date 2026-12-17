const layers = {
  circle: ['Circle', '<circle cx="12" cy="12" r="9" stroke="#62e5d0"/>'],
  cube: ['Cube', '<path stroke="#b3aaff" d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10"/>'],
  axes: ['Coordinate axes', '<path stroke="#91e8a7" d="M10 14V2"/><path stroke="#ff7e88" d="M10 14h12"/><path stroke="#78acff" d="m10 14-8 8"/>'],
  grid: ['Grid', '<path stroke="#a4afbf" d="M8 3v18m8-18v18M3 8h18M3 16h18"/><rect x="3" y="3" width="18" height="18" rx="1" stroke="#a4afbf"/>'],
}

export function setupPanel({ stages, cameras, objects, draw }) {
  const selector = document.querySelector('#stage')
  for (const name of Object.keys(stages)) selector.add(new Option(name, name))
  selector.onchange = () => stages[selector.value]()

  const buttons = document.querySelectorAll('[data-view]')
  for (const button of buttons) {
    button.onclick = () => {
      for (const other of buttons) other.setAttribute('aria-pressed', other === button)
      document.querySelector('#orbit').hidden = button.dataset.view === 'front'
      cameras.switchTo(button.dataset.view)
    }
  }
  document.querySelector('#reset').onclick = cameras.reset
  window.addEventListener('keydown', event => {
    if (event.key === 'r' && !event.ctrlKey && !event.metaKey && !event.altKey) cameras.reset()
  })

  for (const [key, [title, icon]] of Object.entries(layers)) {
    const label = document.createElement('label')
    label.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${icon}</svg>${title}`
    const toggle = document.createElement('input')
    toggle.type = 'checkbox'
    toggle.checked = objects[key].visible
    toggle.onchange = () => {
      objects[key].visible = toggle.checked
      draw()
    }
    label.append(toggle)
    document.querySelector('#visibility').append(label)
  }

  if (matchMedia('(max-width: 820px)').matches) {
    document.querySelector('details:last-child').open = false
  }
}

export function updateDebug(objects, cameras, canvas) {
  function show(id, value) {
    document.getElementById(id).textContent = value
  }
  const visible = Object.values(objects).filter(object => object.visible)
  show('objects', visible.length)
  // Count solid model faces only. Ignore line rendering and construction guides.
  const triangles = visible.reduce((count, object) => {
    return count + (object.isMesh && !object.isLine2 ? object.geometry.index.count / 3 : 0)
  }, 0)
  show('triangles', triangles)
  show('size', canvas.clientWidth + ' × ' + canvas.clientHeight)
  show('zoom', Math.round(cameras.zoom * 100) + '%')
  for (const axis of ['x', 'y', 'z']) show(axis, cameras.camera.position[axis].toFixed(2))
}
