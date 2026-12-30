import { useAtomValue } from "jotai"
import { Modal } from "../../modal"
import { pluginCatalogueAtom } from "../../../jotai/plugins/atoms"

import "./index.css"
import { useAddPlugin } from "../hooks"
import { pluginListSelector } from "../../../jotai/plugins/selectors"
import { useTranslation } from "react-i18next"
import { useState } from "react"

export const PluginCatalogueModal = ({ onClose }: { onClose: () => void }) => {
  const plugins = useAtomValue(pluginCatalogueAtom)
  const installedPlugins = useAtomValue(pluginListSelector)
  const addPlugin = useAddPlugin()
  const { t } = useTranslation("plugins")

  const [installingPlugins, setInstallingPlugins] = useState<string[]>([])

  return (
    <Modal>
      <div className="plugin-catalogue-modal__list">
        {plugins.map((plugin) => (
          <div className="plugin-catalogue-modal__list-item">
            <div className="plugin-catalogue-modal__list-item-name">
              {plugin.name}
            </div>
            <div className="plugin-catalogue-modal__list-item-author">
              {plugin.author}
            </div>

            <div className="plugin-catalogue-modal__list-item-tags">
              {plugin.tags.map((tag) => (
                <div className="plugin-catalogue-modal__list-item-tag">
                  {tag}
                </div>
              ))}
            </div>
            <div className="plugin-catalogue-modal__list-item-desc">
              {plugin.description}
            </div>
            {!installedPlugins
              .map(({ id }) => id)
              .includes(plugin.repo.replace("/", "-")) &&
              !installingPlugins.includes(plugin.id) && (
                <button
                  className="plugin-catalogue-modal__add-button"
                  onClick={() => {
                    setInstallingPlugins((c) => [...c, plugin.id])
                    addPlugin(
                      `https://github.com/${plugin.repo}`,
                      () =>
                        setInstallingPlugins((c) =>
                          c.filter((p) => p !== plugin.id)
                        ),
                      () =>
                        setInstallingPlugins((c) =>
                          c.filter((p) => p !== plugin.id)
                        )
                    )
                  }}
                >
                  {t("catalogue.add")}
                </button>
              )}

            {installingPlugins.includes(plugin.id) && (
              <div className="plugin-catalogue-modal__add-button">
                {t("catalogue.adding")}
              </div>
            )}
          </div>
        ))}
      </div>
      <button onClick={onClose}>{"Close"}</button>
    </Modal>
  )
}
