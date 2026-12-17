import { transform } from '../geometry/plane.js'

// Store local data only. Parent IDs allow inspection and JSON export
// without cyclic references. A node may allocate a region without drawing it.
export function node(parent, type, level, dimensions, paths = [], pose = {}) {
  const id = parent ? parent.id + '.' + (parent.children.length + 1) : 'W'
  const element = {
    id, parentId: parent?.id ?? null, type, level, dimensions,
    pose: { x: 0, y: 0, angle: 0, ...pose }, paths, children: [],
  }
  parent?.children.push(element)
  return element
}

export function* walk(root, parentMap = p => p) {
  const local = transform(root.pose)
  const toWorld = p => parentMap(local(p))
  yield { element: root, toWorld }
  for (const child of root.children) yield* walk(child, toWorld)
}
