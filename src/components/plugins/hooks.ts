import { WebviewWindow } from "@tauri-apps/api/webviewWindow"
import { useCallback, useState } from "react"
import { pluginSettingsAtom } from "../../jotai/plugins/atoms"
import { useAtomValue } from "jotai"
import { PocketPluginInfo } from "../../types"
import { useTranslation } from "react-i18next"
import { confirm } from "@tauri-apps/plugin-dialog"

const HOST_RUNTIME_VERSION = 2

export const usePluginRunner = () => {
  const { t } = useTranslation("plugins")
  const [isRunning, setIsRunning] = useState<boolean>(false)
  const pluginSettings = useAtomValue(pluginSettingsAtom)

  const openPluginWindow = useCallback(
    async (plugin: PocketPluginInfo) => {
      console.log({ pluginSettings })
      const allRequiredPathsSet = Object.entries(plugin.paths ?? {})
        .filter(([_, { required }]) => !required)
        .map(([pathName]) => pluginSettings?.[plugin.id]?.paths?.[pathName])
        .every((p) => p !== undefined)
      console.log({ allRequiredPathsSet })

      if (!allRequiredPathsSet) {
        const confirmPaths = await confirm(
          t("warnings.missing_required_paths"),
          {
            kind: "warning",
          }
        )

        if (!confirmPaths) return
      }

      if (plugin.runtime_version > HOST_RUNTIME_VERSION) {
        const confirmRuntime = await confirm(
          t("warnings.host_runtime_too_low"),
          {
            kind: "warning",
          }
        )

        if (!confirmRuntime) return
      }

      const settingsBlob = btoa(
        JSON.stringify(pluginSettings?.[plugin.id] || {})
      )

      setIsRunning(true)
      const webview = new WebviewWindow(`plugin-${plugin.id}`, {
        url: `/plugin/${plugin.id}?settings=${settingsBlob}`,
        title: `${plugin.name}`,
        width: 600,
        height: 900,
        resizable: true,
        alwaysOnTop: true,
      })

      webview.once("tauri://destroyed", () => setIsRunning(false))
    },
    [setIsRunning, pluginSettings]
  )

  return [isRunning, openPluginWindow] as const
}
