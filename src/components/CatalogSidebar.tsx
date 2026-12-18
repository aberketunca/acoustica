import { useMemo, useState } from 'react'
import styles from './CatalogSidebar.module.css'
import { CATALOG } from '../data/catalog'
import type { CatalogCategory, FurnitureDefinition } from '../types'
import { useEditorStore } from '../store/useEditorStore'
import { isCompactScreen, useUiStore } from '../store/useUiStore'
import { PanelHeader } from './PanelHeader'
import { FurnitureIcon } from './FurnitureIcon'

const CATEGORY_ORDER: CatalogCategory[] = ['Bedroom', 'Living', 'Studio', 'Acoustic Treatment']

export function CatalogSidebar() {
  const [query, setQuery] = useState('')
  const placingDefinitionId = useEditorStore((s) => s.placingDefinitionId)
  const armPlacement = useEditorStore((s) => s.armPlacement)
  const cancelPlacement = useEditorStore((s) => s.cancelPlacement)
  const placingWindow = useEditorStore((s) => s.placingWindow)
  const armWindow = useEditorStore((s) => s.armWindow)
  const setOpen = useUiStore((s) => s.setOpen)

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase()
    const match = (d: FurnitureDefinition) =>
      !q || d.label.toLowerCase().includes(q) || d.description.toLowerCase().includes(q)

    const map = new Map<CatalogCategory, FurnitureDefinition[]>()
    for (const cat of CATEGORY_ORDER) map.set(cat, [])
    for (const def of CATALOG) if (match(def)) map.get(def.category)?.push(def)
    return map
  }, [query])

  const handleClick = (def: FurnitureDefinition) => {
    if (placingDefinitionId === def.id) {
      cancelPlacement()
      return
    }
    armPlacement(def.id)
    // On a small screen the panel would cover the room, so get out of the way.
    if (isCompactScreen()) setOpen('catalog', false)
  }

  const showWindow = !query.trim() || 'window'.includes(query.trim().toLowerCase())
  const totalResults =
    Array.from(grouped.values()).reduce((n, items) => n + items.length, 0) + (showWindow ? 1 : 0)

  return (
    <aside className={styles.sidebar} aria-label="Catalog">
      <PanelHeader title="Catalog" onClose={() => setOpen('catalog', false)} />
      <div className={styles.header}>
        <input
          className={styles.search}
          type="search"
          placeholder="Search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search catalog"
        />
      </div>

      <div className={styles.scroll}>
        {totalResults === 0 && <p className={styles.empty}>Nothing matches your search.</p>}
        {CATEGORY_ORDER.map((cat) => {
          const items = grouped.get(cat) ?? []
          if (items.length === 0) return null
          return (
            <section key={cat} className={styles.category}>
              <h3 className={styles.categoryTitle}>{cat}</h3>
              <ul className={styles.grid}>
                {items.map((def) => {
                  const active = placingDefinitionId === def.id
                  return (
                    <li key={def.id}>
                      <button
                        className={`${styles.card} ${active ? styles.cardActive : ''}`}
                        onClick={() => handleClick(def)}
                        aria-pressed={active}
                        title={def.description}
                      >
                        <span className={styles.icon}>
                          <FurnitureIcon kind={def.kind} />
                        </span>
                        <span className={styles.label}>{def.label}</span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        })}
        {showWindow && (
          <section className={styles.category}>
            <h3 className={styles.categoryTitle}>Room</h3>
            <ul className={styles.grid}>
              <li>
                <button
                  className={`${styles.card} ${placingWindow ? styles.cardActive : ''}`}
                  onClick={() => {
                    if (placingWindow) {
                      cancelPlacement()
                      return
                    }
                    armWindow()
                    if (isCompactScreen()) setOpen('catalog', false)
                  }}
                  aria-pressed={placingWindow}
                  title="Place a window on a wall"
                >
                  <span className={styles.icon}>
                    <FurnitureIcon kind="window" />
                  </span>
                  <span className={styles.label}>Window</span>
                </button>
              </li>
            </ul>
          </section>
        )}
      </div>
    </aside>
  )
}
