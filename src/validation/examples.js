// Deliberate faults are applied to a fresh model only in the validation lab.
// They never enter the normal generation rules or the mesh builder.
export const examples = {
  'Generated window': null,
  'Outside boundary': arch => { arch.paths[0][2].y += 4 },
  'Crossing rib': (_, rib) => { rib.paths[0][1].x += 2.5 },
  'Duplicate arch': (arch, _, sector) => {
    const copy = structuredClone(arch)
    copy.id += '-copy'
    copy.children = []
    sector.children.push(copy)
  },
  'Open ring': (_, __, ___, central) => { central.paths[0].splice(-16) },
  'Collapsed edge': arch => { arch.paths[0][2] = arch.paths[0][1] },
  'Negative span': arch => { arch.dimensions.halfSpan *= -1 },
  'Undersized rib': (_, rib) => { rib.dimensions.length = 0.001 },
  'Broken symmetry': arch => { arch.paths[0][1].x += 0.025 },
}

export function fault(name) {
  return model => {
    const [, central, sector] = model.root.children
    const [rib, arch] = sector.children
    examples[name]?.(arch, rib, sector, central)
  }
}
