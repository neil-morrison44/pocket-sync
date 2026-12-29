import { atomWithAppLocalStorage } from "../../utils/jotai"

export const pluginSettingsAtom = atomWithAppLocalStorage<
  Record<string, { paths: Record<string, string> }>
>("plugin_settings", {})
