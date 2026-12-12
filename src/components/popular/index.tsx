import { useUpdateConfig } from "../settings/hooks/useUpdateConfig"
import { PocketSyncConfigSelector } from "../../jotai/config/selectors"
import { useSmoothedAtomValue } from "../../utils/jotai"
import { useEffect } from "react"
import { invokeUploadRecentFile } from "../../utils/invokes"
import { confirm } from "@tauri-apps/plugin-dialog"
import { useEffectEvent, useRef } from "react"
import { useTranslation } from "react-i18next"

export const AutoUploadRecent = () => {
  const { t } = useTranslation("popular")
  const uploadedAlready = useRef<boolean>(false)
  const config = useSmoothedAtomValue(PocketSyncConfigSelector)
  const updateConfig = useUpdateConfig()

  const askOrUpload = useEffectEvent(async () => {
    uploadedAlready.current = true
    if (config.upload_recent_file === undefined) {
      // first time run, ask user
      const allow = await confirm(
        t("recent_file_confirm.body"),
        t("recent_file_confirm.title")
      )
      updateConfig("upload_recent_file", allow)
      if (allow) invokeUploadRecentFile()
    } else if (config.upload_recent_file) {
      invokeUploadRecentFile()
    }
  })

  useEffect(() => {
    console.log("running")
    if (!uploadedAlready.current) askOrUpload()
  }, [])

  return null
}
