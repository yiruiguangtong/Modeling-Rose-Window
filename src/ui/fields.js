export function updateRange(input) {
  const span = input.max - input.min
  const fraction = span ? (input.valueAsNumber - input.min) / span : 1
  input.style.setProperty('--fill', fraction * 100 + '%')
  input.nextElementSibling.value = input.value
}

export function createFields(container, state, refresh) {
  function field(key, title, input) {
    const label = document.createElement('label')
    input.id = key
    label.append(title, input)
    container.append(label)
    return label
  }
  function select(key, title, choices, rebuild = false, onChange) {
    const input = document.createElement('select')
    for (const choice of choices) input.add(new Option(choice, choice))
    input.value = state[key]
    input.onchange = () => {
      state[key] = input.value
      onChange?.(state[key])
      refresh({ rebuild })
    }
    field(key, title, input)
  }
  function range(key, title, min, max, step = 1, onChange) {
    const input = document.createElement('input')
    Object.assign(input, { type: 'range', min, max, step, value: state[key] })
    const label = field(key, title, input)
    const value = document.createElement('output')
    label.append(value)
    updateRange(input)
    input.oninput = () => {
      state[key] = input.valueAsNumber
      updateRange(input)
      onChange?.(state[key])
      refresh()
    }
  }
  function toggle(key, title) {
    const input = document.createElement('input')
    input.type = 'checkbox'
    input.checked = state[key]
    input.onchange = () => {
      state[key] = input.checked
      refresh()
    }
    field(key, title, input)
  }
  function number(key, title, min, max) {
    const input = document.createElement('input')
    Object.assign(input, { type: 'number', min, max, step: 1, value: state[key], required: true })
    input.oninput = () => {
      state[key] = input.valueAsNumber
      refresh()
    }
    field(key, title, input)
  }
  function action(key, title, onClick) {
    const button = document.createElement('button')
    button.id = key
    button.textContent = title
    button.onclick = () => {
      onClick()
      refresh({ rebuild: true, reset: true })
    }
    container.append(button)
  }
  return { select, range, toggle, number, action }
}
