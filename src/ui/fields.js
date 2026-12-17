export function createFields(container, state, refresh) {
  function field(key, title, input) {
    const label = document.createElement('label')
    input.id = key
    label.append(title, input)
    container.append(label)
    return label
  }
  function select(key, title, choices, rebuild = false) {
    const input = document.createElement('select')
    for (const choice of choices) input.add(new Option(choice, choice))
    input.value = state[key]
    input.onchange = () => {
      state[key] = input.value
      refresh({ rebuild })
    }
    field(key, title, input)
  }
  function range(key, title, min, max, step = 1, onChange) {
    const input = document.createElement('input')
    Object.assign(input, { type: 'range', min, max, step, value: state[key] })
    const label = field(key, title, input)
    const value = document.createElement('output')
    value.value = input.value
    label.append(value)
    input.oninput = () => {
      state[key] = input.valueAsNumber
      value.value = input.value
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
  return { select, range, toggle }
}
