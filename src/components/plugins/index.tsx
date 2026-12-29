import { useAtom, useAtomValue } from "jotai"
import { Controls } from "../controls"
import { ControlsButton } from "../controls/inputs/button"
import { pluginListSelector } from "../../jotai/plugins/selectors"
import { Modal } from "../modal"
import {
  startTransition,
  Suspense,
  useCallback,
  useMemo,
  useState,
} from "react"
import "./index.css"
import { useUpdateConfig } from "../settings/hooks/useUpdateConfig"
import { useAtomCallback } from "jotai/utils"
import { GithubReleasesSelectorFamily } from "../../jotai/github/selectors"
import { Link } from "../link"
import { PocketPluginInfo } from "../../types"
import { useBEM } from "../../hooks/useBEM"
import { Trans, useTranslation } from "react-i18next"
import { invokeUninstallPlugin } from "../../utils/invokes"
import { ask, open } from "@tauri-apps/plugin-dialog"
import { usePluginRunner } from "./hooks"
import { allUpdatersFilesSelector } from "../../jotai/cores/selectors"
import { PluginMiniItem } from "./miniItem"
import { pluginSettingsAtom } from "../../jotai/plugins/atoms"

export const Plugins = () => {
  const [addPluginModalOpen, setAddPluginModalOpen] = useState<boolean>(false)
  const { t } = useTranslation("plugins")
  const [plugins, refreshPlugins] = useAtom(pluginListSelector)

  return (
    <div className="plugins">
      {addPluginModalOpen && (
        <AddPluginModal onClose={() => setAddPluginModalOpen(false)} />
      )}
      <Controls>
        <ControlsButton onClick={() => setAddPluginModalOpen(true)}>
          {t("buttons.add")}
        </ControlsButton>
        <ControlsButton onClick={() => refreshPlugins()}>
          {t("buttons.refresh")}
        </ControlsButton>
      </Controls>

      <div className="plugins__list">
        {plugins.map((plugin) => (
          <PluginItem plugin={plugin} key={plugin.id} />
        ))}
      </div>

      <div className="plugins__info">
        <Suspense>
          <SuggestedPlugins />
        </Suspense>
        <Trans
          t={t}
          i18nKey="info"
          values={{ repo: "openfpga-library/pocket-plugin" }}
        >
          {"_"}
          <Link href="https://github.com/openfpga-library/pocket-plugin">
            {"_"}
          </Link>
        </Trans>
      </div>
    </div>
  )
}

const SuggestedPlugins = () => {
  const updatersFiles = useAtomValue(allUpdatersFilesSelector)
  const installedPlugins = useAtomValue(pluginListSelector)

  const coresWithUninstalledPlugins = useMemo(() => {
    return Object.entries(updatersFiles)
      .map(([key, { plugins }]) => {
        return [
          key,
          {
            plugins: (plugins ?? []).filter(
              (url) =>
                !installedPlugins.find(({ github_url }) => github_url === url)
            ),
          },
        ] as const
      })
      .filter(([_, { plugins }]) => (plugins ?? []).length > 0)
  }, [installedPlugins, updatersFiles])

  if (coresWithUninstalledPlugins.length === 0) return

  return (
    <div className="plugins__suggested-list">
      {coresWithUninstalledPlugins.map(([coreName, { plugins }]) => (
        <div className="plugins__suggested-list-item">
          <div>{coreName}</div>
          <div className="plugins__suggested-list-item-plugins">
            {(plugins ?? []).map((url) => (
              <PluginMiniItem key={url} url={url} />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

type PluginItemProps = {
  plugin: PocketPluginInfo
}

const PluginItem = ({ plugin }: PluginItemProps) => {
  const { t } = useTranslation("plugins")
  const updateConfig = useUpdateConfig()
  const [isRunning, openPluginWindow] = usePluginRunner()
  const [settingsIsOpen, setSettingsIsOpen] = useState<boolean>(false)
  const [storedSettings, setStoredSettings] = useAtom(pluginSettingsAtom)

  const removePlugin = useCallback(async () => {
    const confirmation = await ask(t("confirm_remove"), {
      title: "Warning",
      kind: "warning",
    })

    if (!confirmation) return

    await invokeUninstallPlugin(plugin.id)
    updateConfig(
      "plugins",
      (p) => p?.filter((url) => url !== plugin.github_url) || []
    )
  }, [])

  const playButtonClass = useBEM({
    block: "plugins",
    element: "item-play",
    modifiers: { "is-running": isRunning },
  })

  const setPath = useCallback(
    async (pathName: string) => {
      const path = await open({
        directory: true,
      })

      if (path)
        startTransition(() =>
          // @ts-expect-error (works fine)
          setStoredSettings((current: typeof storedSettings) => {
            return {
              ...current,
              [plugin.id]: {
                ...(current?.[plugin.id] || {}),
                paths: {
                  ...(current?.[plugin.id]?.paths || {}),
                  [pathName]: path,
                },
              },
            }
          })
        )
    },
    [plugin.id, setStoredSettings]
  )

  const shouldShowSettings =
    plugin.paths && Object.keys(plugin.paths).length > 0

  return (
    <>
      {settingsIsOpen && (
        <Modal className="plugins__settings-modal">
          <h2>{t("settings_modal.title", { name: plugin.name })}</h2>
          <div className="plugins__settings-paths">
            {Object.entries(plugin.paths).map(
              ([name, { description, required, access }]) => {
                return (
                  <div className="plugins__settings-paths-item">
                    <div style={{ fontSize: "1.25rem", gridArea: "n" }}>
                      {name}
                    </div>
                    <div style={{ gridArea: "d" }}>{description}</div>
                    <div style={{ gridArea: "r" }}>
                      {required ? t("settings_modal.required") : ""}
                    </div>
                    <div style={{ gridArea: "a" }}>
                      {t(`settings_modal.${access}`)}
                    </div>
                    <button
                      className="plugins__settings-paths-input"
                      onClick={() => setPath(name)}
                    >
                      {storedSettings[plugin.id]?.paths?.[name] ??
                        t("settings_modal.path_unset")}
                    </button>
                  </div>
                )
              }
            )}
          </div>
          <button onClick={() => setSettingsIsOpen(false)}>
            {t("settings_modal.close")}
          </button>
        </Modal>
      )}
      <div className="plugins__item" key={plugin.id}>
        <img src={plugin.logo_url} className="plugins__item-logo" />
        <div className="plugins__item-name">{plugin.name}</div>
        <Link className="plugins__item-link" href={plugin.github_url}>
          {plugin.github_url}
        </Link>
        <p className="plugins__item-description">{plugin.description}</p>
        <div className="plugins__item-version">{plugin.version}</div>

        <div
          className={playButtonClass}
          onClick={() => openPluginWindow(plugin)}
        />

        {shouldShowSettings && (
          <button
            className="plugins__item-settings-button"
            onClick={() => setSettingsIsOpen(true)}
            title={t("settings")}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="24"
              height="24"
              fill="currentColor"
              viewBox="0 0 24 24"
            >
              <path d="m9.25 22-.4-3.2q-.32-.13-.61-.3t-.56-.37L4.7 19.38l-2.75-4.75 2.58-1.95q-.03-.18-.03-.34v-.68q0-.16.03-.34L1.95 9.38 4.7 4.63l2.98 1.25q.27-.2.57-.38t.6-.3l.4-3.2h5.5l.4 3.2q.33.13.61.3t.56.38l2.98-1.25 2.75 4.75-2.57 1.95q.02.18.02.34t0 .34 0 .34-.05.34l2.57 1.95-2.75 4.75-2.95-1.25q-.27.2-.57.38t-.6.3l-.4 3.18zM11 20h1.98l.35-2.65q.78-.2 1.44-.59t1.21-.94l2.47 1.03.98-1.7-2.15-1.63q.13-.35.17-.74t.05-.78-.05-.79q-.05-.39-.17-.74l2.15-1.63-.98-1.7-2.47 1.06q-.55-.57-1.21-.96t-1.44-.59L13 4h-1.97l-.35 2.65q-.78.2-1.44.59t-1.21.93L5.55 7.15l-.97 1.7 2.15 1.6q-.13.38-.18.75t-.05.8q0 .4.05.77t.17.75l-2.14 1.63.98 1.7 2.47-1.05q.55.58 1.21.96t1.44.59zm1.05-4.5q1.45 0 2.47-1.03T15.55 12t-1.02-2.48-2.48-1.02q-1.47 0-2.49 1.02T8.55 12t1.01 2.47 2.49 1.03M12 12" />
            </svg>
          </button>
        )}

        <button className="plugins__item-remove" onClick={removePlugin}>
          {t("remove")}
        </button>
      </div>
    </>
  )
}

type AddPluginModalProps = {
  onClose: () => void
}

const AddPluginModal = ({ onClose }: AddPluginModalProps) => {
  const updateConfig = useUpdateConfig()
  const [urlText, setUrlText] = useState<string>("")
  const [urlIsInvalid, setUrlIsUnvalid] = useState<boolean>(false)
  const { t } = useTranslation("plugins")

  const addPlugin = useAtomCallback(
    useCallback(
      async (get) => {
        const info = getGitHubInfo(urlText)
        if (!info) {
          setUrlIsUnvalid(true)
          return
        }
        const { owner, repo } = info
        const releases = await get(
          GithubReleasesSelectorFamily({ owner, repo })
        )

        if (releases.length === 0) {
          setUrlIsUnvalid(true)
          return
        }

        const assets = releases[0].assets.map(({ name }) => name)
        if (
          !assets.includes("plugin.wasm") ||
          !assets.includes("plugin.json")
        ) {
          setUrlIsUnvalid(true)
          return
        }

        updateConfig("plugins", (current) => [...(current || []), urlText])
        onClose()
      },
      [urlText, setUrlIsUnvalid]
    )
  )

  return (
    <Modal className="modal--fit-content">
      <h2>{t("add_modal.title")}</h2>
      <input
        type="text"
        className="plugins__add-input"
        onChange={({ target }) => setUrlText(target.value)}
      />
      {urlIsInvalid && <div>{t("add_modal.invalid")}</div>}
      <button onClick={addPlugin}>{t("add_modal.add")}</button>
      <button onClick={onClose}>{t("add_modal.cancel")}</button>
    </Modal>
  )
}

const getGitHubInfo = (url: string) => {
  const regex =
    /^(?:https?:\/\/)?(?:www\.)?github\.com\/([a-z0-9-]+)\/([\w.-]+)\/?$/i
  const match = url.match(regex)

  if (match) {
    return {
      owner: match[1],
      repo: match[2],
    }
  }

  return null
}
