import { afterEach, describe, expect, it } from 'vitest'
import { validation } from '../src/ui/validation.js'
import { examples } from '../src/validation/examples.js'

describe('Stage 4 sampled paths', () => {
  const initial = validation.state.example
  afterEach(() => { validation.state.example = initial })

  it.each(Object.keys(examples))('preserves all unaffected paths for %s', example => {
    const strokes = new Map()
    validation.state.example = example
    const { report } = validation.render({
      line(points, color, width) { strokes.set(points, { color, width }) },
    })
    expect(report.ok).toBe(example === 'Generated window')
    expect(strokes.size).toBe(report.drawable.length)

    const affected = new Set(report.issues.flatMap(issue => [issue.id, issue.other]))
    for (const { element, points } of report.drawable) {
      const stroke = strokes.get(points)
      if (affected.has(element.id)) {
        expect(stroke.color).toBe('#F0847A')
      } else if (element.level === 1) {
        expect(stroke).toEqual({ color: '#E5E0D6', width: 3 })
      } else {
        expect(stroke.color).toBe('#C4BEB3')
        expect(stroke.width).toBeLessThan(3)
      }
    }
  })
})
