import { atomWithRefresh } from "jotai/utils"
import { PluginCatalogueItem } from "../../types"
import { atomWithAppLocalStorage } from "../../utils/jotai"

const PLUGIN_CATALOGUE_URL =
  "https://raw.githubusercontent.com/openfpga-library/pocket-plugin-inventory/refs/heads/main/plugins.json"

export const pluginSettingsAtom = atomWithAppLocalStorage<
  Record<string, { paths: Record<string, string> }>
>("plugin_settings", {})

const getPluginCatalogue = async () => {
  const aiCheckResponse = await fetch(
    PLUGIN_CATALOGUE_URL + `?cache_bust=${Date.now()}`
  )

  return (await aiCheckResponse.json()) as { plugins: PluginCatalogueItem[] }
}

export const pluginCatalogueAtom = atomWithRefresh<
  Promise<PluginCatalogueItem[]>
>(async (_get) => (await getPluginCatalogue()).plugins)
