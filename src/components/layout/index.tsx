import React, {
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useTransition,
} from "react"

import { currentViewAtom, VIEWS_LIST } from "../../jotai/view/atoms"
import { About } from "../about"
import { ErrorBoundary } from "../errorBoundary"
import { Loader } from "../loader"
import { AutoBackup } from "../saves/autobackup"
import { ZipInstall } from "../zipInstall"
import "./index.css"
import { useTranslation } from "react-i18next"
import { enableGlobalZipInstallAtom } from "../../jotai/atoms"
import { useAtom, useAtomValue } from "jotai"
import { AutoUploadRecent } from "../popular"

const Saves = React.lazy(() =>
  import("../saves").then((i) => ({ default: i.Saves }))
)
const Cores = React.lazy(() =>
  import("../cores").then((i) => ({ default: i.Cores }))
)

const Update = React.lazy(() =>
  import("../update").then((i) => ({ default: i.Update }))
)
const Palettes = React.lazy(() =>
  import("../palettes").then((i) => ({ default: i.Palettes }))
)
const Fetch = React.lazy(() =>
  import("../fetch").then((i) => ({ default: i.Fetch }))
)
const Screenshots = React.lazy(() =>
  import("../screenshots").then((i) => ({ default: i.Screenshots }))
)
const Settings = React.lazy(() =>
  import("../settings").then((i) => ({ default: i.Settings }))
)
const Games = React.lazy(() =>
  import("../games").then((i) => ({ default: i.Games }))
)
const SaveStates = React.lazy(() =>
  import("../saveStates").then((i) => ({ default: i.SaveStates }))
)
const Platforms = React.lazy(() =>
  import("../platforms").then((i) => ({ default: i.Platforms }))
)

const Firmware = React.lazy(() =>
  import("../firmware").then((i) => ({ default: i.Firmware }))
)

const Plugins = React.lazy(() =>
  import("../plugins").then((i) => ({ default: i.Plugins }))
)

export const Layout = () => {
  const [viewAndSubview, setViewAndSubview] = useAtom(currentViewAtom)
  const enableGlobalZipInstall = useAtomValue(enableGlobalZipInstallAtom)
  const { t } = useTranslation("layout")
  const [isPending, startTransition] = useTransition()

  const changeView = useCallback(
    (viewName: (typeof VIEWS_LIST)[number]) => {
      startTransition(() => {
        window.scrollTo({ top: 0 })
        setViewAndSubview({ view: viewName, selected: null })
      })
    },
    [setViewAndSubview]
  )

  const sidebarRef = useRef<HTMLDivElement>(null)
  const layoutRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const sidebar = sidebarRef.current
    if (!sidebar) return

    const { width } = sidebar.getBoundingClientRect()

    const layout = layoutRef.current
    if (!layout) return

    layout.style.setProperty("--sidebar-width", `${width}px`)
  }, [])

  const { view } = viewAndSubview

  return (
    <div className="layout" ref={layoutRef}>
      {enableGlobalZipInstall && <ZipInstall />}
      <Suspense>
        <AutoBackup />
      </Suspense>
      <Suspense>
        <AutoUploadRecent />
      </Suspense>
      <div className="layout__sidebar-menu" ref={sidebarRef}>
        {VIEWS_LIST.map((v) => (
          <div
            className={`layout__sidebar-menu-item ${
              view === v ? "layout__sidebar-menu-item--active" : ""
            }`}
            key={v}
            onClick={() => changeView(v)}
          >
            {t(v.toLowerCase().replace(/\s/g, "_"))}
          </div>
        ))}
        {isPending && <Loader />}
      </div>
      <div className="layout__content">
        <ErrorBoundary key={JSON.stringify(view)}>
          <Suspense fallback={<Loader fullHeight />}>
            <div>
              {view === "Screenshots" && <Screenshots />}
              {view === "Cores" && <Cores />}
              {view === "Pocket Sync" && <About />}
              {view === "Settings" && <Settings />}
              {view === "Games" && <Games />}
              {view === "Update" && <Update />}
              {view === "Saves" && <Saves />}
              {view === "Save States" && <SaveStates />}
              {view === "Firmware" && <Firmware />}
              {view === "Platforms" && <Platforms />}
              {view === "Palettes" && <Palettes />}
              {view === "Fetch" && <Fetch />}
              {view === "Plugins" && <Plugins />}
            </div>
          </Suspense>
        </ErrorBoundary>
      </div>
    </div>
  )
}
