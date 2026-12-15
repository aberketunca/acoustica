import type { FurnitureKind } from '../types'

/**
 * Furniture kinds that render from a glTF model instead of procedural
 * geometry. Models come from the "Free Apartment Props" pack by Vuena (CC0,
 * see public/models/LICENSE-CC0.txt). Scale is 1 unit = 1 meter.
 */
export const MODEL_URLS: Partial<Record<FurnitureKind, string>> = {
  chair: '/models/ap_dining_chair.glb',
  plant: '/models/ap_plant_small.glb',
  nightstand: '/models/ap_nightstand.glb',
  floorLamp: '/models/ap_floor_lamp.glb',
  coffeeTable: '/models/ap_coffee_table.glb',
  sideTable: '/models/ap_side_table.glb',
}
