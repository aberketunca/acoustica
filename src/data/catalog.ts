import type { FurnitureDefinition } from '../types'

/**
 * The furniture and equipment catalog, static template data.
 *
 * Dimensions are realistic approximate real world sizes in meters. Colors are
 * chosen to read clearly against warm wood flooring and neutral walls while
 * keeping the geometry simple.
 */
export const CATALOG: FurnitureDefinition[] = [
  // Bedroom
  {
    id: 'bed',
    label: 'Bed',
    description: 'Double bed with frame, mattress and pillows.',
    category: 'Bedroom',
    kind: 'bed',
    dimensions: { width: 1.4, depth: 2.0, height: 0.6 },
    color: '#9c7b56',
  },
  {
    id: 'wardrobe',
    label: 'Wardrobe',
    description: 'Tall two door wardrobe.',
    category: 'Bedroom',
    kind: 'wardrobe',
    dimensions: { width: 1.0, depth: 0.6, height: 2.0 },
    color: '#a07d56',
  },
  {
    id: 'bookshelf',
    label: 'Bookshelf',
    description: 'Open shelving unit.',
    category: 'Bedroom',
    kind: 'bookshelf',
    dimensions: { width: 0.9, depth: 0.3, height: 1.8 },
    color: '#95724d',
  },

  // Studio
  {
    id: 'desk',
    label: 'Desk',
    description: 'Studio desk with top and legs.',
    category: 'Studio',
    kind: 'desk',
    dimensions: { width: 1.4, depth: 0.7, height: 0.74 },
    color: '#8a6b49',
  },
  {
    id: 'chair',
    label: 'Chair',
    description: 'Studio chair.',
    category: 'Studio',
    kind: 'chair',
    dimensions: { width: 0.6, depth: 0.6, height: 1.1 },
    color: '#2f2f35',
  },
  {
    id: 'studio-monitor',
    label: 'Studio Monitor',
    description: 'Near field monitor speaker with driver and tweeter.',
    category: 'Studio',
    kind: 'studioMonitor',
    dimensions: { width: 0.25, depth: 0.3, height: 0.4 },
    color: '#1f1f24',
  },
  {
    id: 'subwoofer',
    label: 'Subwoofer',
    description: 'Low frequency enclosure with front driver.',
    category: 'Studio',
    kind: 'subwoofer',
    dimensions: { width: 0.4, depth: 0.45, height: 0.45 },
    color: '#17171b',
  },

  // Acoustic treatment
  {
    id: 'acoustic-panel',
    label: 'Acoustic Panel',
    description: 'Thin absorptive wall panel.',
    category: 'Acoustic Treatment',
    kind: 'acousticPanel',
    dimensions: { width: 0.6, depth: 0.08, height: 1.2 },
    color: '#5b7a8c',
  },
  {
    id: 'bass-trap',
    label: 'Bass Trap',
    description: 'Corner low frequency absorber.',
    category: 'Acoustic Treatment',
    kind: 'bassTrap',
    dimensions: { width: 0.4, depth: 0.4, height: 1.2 },
    color: '#6a7f94',
  },
  {
    id: 'rug',
    label: 'Rug',
    description: 'Floor rug.',
    category: 'Acoustic Treatment',
    kind: 'rug',
    dimensions: { width: 1.6, depth: 1.1, height: 0.02 },
    color: '#8c5a4a',
  },
  {
    id: 'plant',
    label: 'Plant',
    description: 'Potted floor plant.',
    category: 'Acoustic Treatment',
    kind: 'plant',
    dimensions: { width: 0.5, depth: 0.5, height: 1.1 },
    color: '#4a7c59',
  },
]

/** Quick lookup from catalog id to definition. */
export const CATALOG_BY_ID: Record<string, FurnitureDefinition> = Object.fromEntries(
  CATALOG.map((d) => [d.id, d]),
)

export function getDefinition(id: string): FurnitureDefinition | undefined {
  return CATALOG_BY_ID[id]
}
