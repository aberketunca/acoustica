import type { FurnitureDefinition } from '../types'

/**
 * The furniture and equipment catalog, static template data.
 *
 * Dimensions are real world sizes in meters. Items backed by a glTF model use
 * that model's measured bounding box.
 */
export const CATALOG: FurnitureDefinition[] = [
  // Bedroom
  {
    id: 'single-bed',
    label: 'Single Bed',
    description: 'Single bed.',
    category: 'Bedroom',
    kind: 'bed',
    dimensions: { width: 0.9, depth: 2.0, height: 0.6 },
    color: '#8a6a48',
  },
  {
    id: 'bed',
    label: 'Double Bed',
    description: 'Double bed.',
    category: 'Bedroom',
    kind: 'bed',
    dimensions: { width: 1.4, depth: 2.0, height: 0.6 },
    color: '#8a6a48',
  },
  {
    id: 'wardrobe',
    label: 'Wardrobe',
    description: 'Two door wardrobe.',
    category: 'Bedroom',
    kind: 'wardrobe',
    dimensions: { width: 1.0, depth: 0.6, height: 2.0 },
    color: '#93704a',
    resize: { width: { min: 0.6, max: 2.4 } },
  },
  {
    id: 'bookshelf',
    label: 'Bookshelf',
    description: 'Open shelving unit.',
    category: 'Bedroom',
    kind: 'bookshelf',
    dimensions: { width: 0.9, depth: 0.3, height: 1.8 },
    color: '#86633f',
    resize: { width: { min: 0.5, max: 1.8 }, height: { min: 0.8, max: 2.2 } },
  },
  {
    id: 'nightstand',
    label: 'Nightstand',
    description: 'Small bedside cabinet.',
    category: 'Bedroom',
    kind: 'nightstand',
    dimensions: { width: 0.45, depth: 0.56, height: 0.58 },
    color: '#8a6a48',
  },

  // Living
  {
    id: 'coffee-table',
    label: 'Coffee Table',
    description: 'Low wooden table.',
    category: 'Living',
    kind: 'coffeeTable',
    dimensions: { width: 1.1, depth: 0.6, height: 0.42 },
    color: '#8a6a48',
  },
  {
    id: 'side-table',
    label: 'Side Table',
    description: 'Small round table.',
    category: 'Living',
    kind: 'sideTable',
    dimensions: { width: 0.45, depth: 0.45, height: 0.55 },
    color: '#8a6a48',
  },
  {
    id: 'floor-lamp',
    label: 'Floor Lamp',
    description: 'Standing lamp.',
    category: 'Living',
    kind: 'floorLamp',
    dimensions: { width: 0.45, depth: 0.45, height: 1.62 },
    color: '#c9b78a',
  },
  {
    id: 'plant',
    label: 'Plant',
    description: 'Small potted plant.',
    category: 'Living',
    kind: 'plant',
    dimensions: { width: 0.3, depth: 0.32, height: 0.22 },
    color: '#4a7c59',
  },

  // Studio
  {
    id: 'desk',
    label: 'Desk',
    description: 'Studio desk.',
    category: 'Studio',
    kind: 'desk',
    dimensions: { width: 1.4, depth: 0.7, height: 0.74 },
    color: '#7d5c3c',
    resize: { width: { min: 0.8, max: 2.4 }, depth: { min: 0.5, max: 1.0 } },
  },
  {
    id: 'chair',
    label: 'Chair',
    description: 'Listening position seat.',
    category: 'Studio',
    kind: 'chair',
    dimensions: { width: 0.46, depth: 0.57, height: 0.84 },
    color: '#2f2f35',
  },
  {
    id: 'studio-monitor',
    label: 'Studio Monitor',
    description: 'Near field monitor speaker.',
    category: 'Studio',
    kind: 'studioMonitor',
    dimensions: { width: 0.25, depth: 0.3, height: 0.4 },
    color: '#26262c',
  },
  {
    id: 'subwoofer',
    label: 'Subwoofer',
    description: 'Low frequency speaker.',
    category: 'Studio',
    kind: 'subwoofer',
    dimensions: { width: 0.4, depth: 0.45, height: 0.45 },
    color: '#1d1d22',
  },

  // Acoustic treatment
  {
    id: 'acoustic-panel',
    label: 'Acoustic Panel',
    description: 'Absorptive panel mounted on a wall.',
    category: 'Acoustic Treatment',
    kind: 'acousticPanel',
    mount: 'wall',
    dimensions: { width: 0.6, depth: 0.08, height: 1.2 },
    color: '#5b7a8c',
    resize: { width: { min: 0.3, max: 1.2 }, height: { min: 0.6, max: 2.4 } },
  },
  {
    id: 'bass-trap',
    label: 'Bass Trap',
    description: 'Corner absorber.',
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
    color: '#8c4a3a',
    resize: { width: { min: 0.6, max: 6 }, depth: { min: 0.6, max: 6 } },
  },
]

/** Quick lookup from catalog id to definition. */
export const CATALOG_BY_ID: Record<string, FurnitureDefinition> = Object.fromEntries(
  CATALOG.map((d) => [d.id, d]),
)

export function getDefinition(id: string): FurnitureDefinition | undefined {
  return CATALOG_BY_ID[id]
}
