import { WebviewWindow } from "@tauri-apps/api/webviewWindow"
import { useCallback, useState } from "react"
import { pluginSettingsAtom } from "../../jotai/plugins/atoms"
import { useAtomValue } from "jotai"
import { PocketPluginInfo } from "../../types"
import { useTranslation } from "react-i18next"
import { confirm } from "@tauri-apps/plugin-dialog"
import { useAtomCallback } from "jotai/utils"
import { GithubReleasesSelectorFamily } from "../../jotai/github/selectors"
import { useUpdateConfig } from "../settings/hooks/useUpdateConfig"

const HOST_RUNTIME_VERSION = 2

const encodePluginSettings = (settings: Record<string, unknown>) => {
  const json = JSON.stringify(settings)
  // btoa only accepts Latin-1; JSON unicode escapes stay ASCII and JSON.parse
  // restores the original strings in the plugin window.
  const ascii = json.replace(/[^\x00-\x7f]/g, (char) =>
    `\\u${char.charCodeAt(0).toString(16).padStart(4, "0")}`
  )
  return btoa(ascii)
}

export const usePluginRunner = () => {
  const { t } = useTranslation("plugins")
  const [isRunning, setIsRunning] = useState<boolean>(false)
  const pluginSettings = useAtomValue(pluginSettingsAtom)

  const openPluginWindow = useCallback(
    async (plugin: PocketPluginInfo) => {
      const allRequiredPathsSet = Object.entries(plugin.paths ?? {})
        .filter(([_, { required }]) => required)
        .map(([pathName]) => pluginSettings?.[plugin.id]?.paths?.[pathName])
        .every((p) => p !== undefined)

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

      const settingsBlob = encodePluginSettings(
        pluginSettings?.[plugin.id] || {}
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

export const useAddPlugin = () => {
  const updateConfig = useUpdateConfig()

  return useAtomCallback(
    useCallback(
      async (
        get,
        _set,
        urlText: string,
        onInvalid: () => void,
        onFinish: () => void
      ) => {
        const info = getGitHubInfo(urlText)
        if (!info) {
          onInvalid()
          return
        }
        const { owner, repo } = info
        const releases = await get(
          GithubReleasesSelectorFamily({ owner, repo })
        )

        if (releases.length === 0) {
          onInvalid()
          return
        }

        const assets = releases[0].assets.map(({ name }) => name)
        if (
          !assets.includes("plugin.wasm") ||
          !assets.includes("plugin.json")
        ) {
          onInvalid()
          return
        }

        updateConfig("plugins", (current) => [...(current || []), urlText])
        onFinish()
      },
      [updateConfig]
    )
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
