import styles from './App.module.css'
import { Toolbar } from './components/Toolbar'
import { CatalogSidebar } from './components/CatalogSidebar'
import { RoomPanel } from './components/RoomPanel'
import { ReportPanel } from './components/ReportPanel'
import { Viewport } from './components/Viewport'
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts'
import { useUiStore } from './store/useUiStore'

export default function App() {
  useKeyboardShortcuts()
  const open = useUiStore((s) => s.open)

  return (
    <div className={styles.app}>
      <Toolbar />
      <main className={styles.stage}>
        <Viewport />
        {open.catalog && (
          <div className={styles.panelLeft}>
            <CatalogSidebar />
          </div>
        )}
        {(open.room || open.report) && (
          <div className={styles.panelRight}>
            {open.room && <RoomPanel />}
            {open.report && <ReportPanel />}
          </div>
        )}
      </main>
    </div>
  )
}
