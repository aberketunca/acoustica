import styles from './App.module.css'
import { Toolbar } from './components/Toolbar'
import { CatalogSidebar } from './components/CatalogSidebar'
import { InspectorSidebar } from './components/InspectorSidebar'
import { Viewport } from './components/Viewport'
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts'

export default function App() {
  useKeyboardShortcuts()

  return (
    <div className={styles.app}>
      <Toolbar />
      <main className={styles.stage}>
        <Viewport />
        <div className={styles.panelLeft}>
          <CatalogSidebar />
        </div>
        <div className={styles.panelRight}>
          <InspectorSidebar />
        </div>
      </main>
    </div>
  )
}
