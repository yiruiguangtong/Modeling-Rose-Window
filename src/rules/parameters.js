import { defaults, riseRatio } from '../layout/radial.js'
import { requireGeometry } from '../geometry/plane.js'
import { minimum } from './tracery.js'

export const stoneDefaults = { width: 0.1, stoneDepth: 0.48, bevel: 0.014 }

export const presets = {
  'Radial Arch Window': {
    sectors: 16, depth: 1, opening: 1.05, riseRatio: 1.8,
    width: 0.125, stoneDepth: 0.55, seed: 33,
  },
  'Foil-Based Rose Window': {
    sectors: 8, depth: 3, opening: 1.15, riseRatio: 1.35,
    subdivision: 'Roundels', ornament: 'Quatrefoil', width: 0.12, stoneDepth: 0.34, seed: 19,
  },
  'Hierarchical Mixed Tracery Window': {
    sectors: 12, depth: 3, opening: 1.35, riseRatio: 1.55,
    subdivision: 'Lancets', ornament: 'Mixed', width: 0.085, stoneDepth: 0.39, seed: 42,
  },
}
export const defaultPreset = 'Hierarchical Mixed Tracery Window'
export const ornaments = ['Mixed', 'Trefoil', 'Quatrefoil', 'Circles only']

export function parameters(preset = defaultPreset) {
  requireGeometry(Object.hasOwn(presets, preset), 'Unknown preset.')
  return { ...defaults, ...stoneDefaults, depth: 3, riseRatio, minFeature: minimum,
    subdivision: 'Lancets', ornament: 'Mixed', seed: 0, ...presets[preset], preset }
}

// A seeded integer mixer supplies the same choices to every sector.
// Angular widths fall on collar samples, preserving intentional joints.
export function resolveRules(settings) {
  const { seed, ornament } = settings
  requireGeometry(Number.isInteger(seed) && seed >= 0 && seed <= 999999, 'Seed must be an integer from 0 to 999999.')
  requireGeometry(ornaments.includes(ornament), 'Select a supported ornament.')
  let bits = Math.imul(seed + 1, 0x9e3779b1)
  bits = Math.imul(bits ^ (bits >>> 16), 0x85ebca6b)
  const random = (bits ^ (bits >>> 13)) >>> 0
  const archTicks = [10, 12, 14][random % 3]
  const collarFraction = 0.035 + ((random >>> 8) % 2001) / 100000
  const mixed = (random & 1) ? 3 : 4
  const lobes = { Trefoil: 3, Quatrefoil: 4, 'Circles only': 0 }
  return { ...settings, archTicks, collarFraction,
    archLobes: lobes[ornament] ?? mixed, centerLobes: lobes[ornament] ?? (7 - mixed) }
}
