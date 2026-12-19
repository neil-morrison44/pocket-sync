import {
  CoreAuthorImageSelectorFamily,
  CoreInfoSelectorFamily,
  CoreMainPlatformIdSelectorFamily,
} from "../../jotai/selectors"

import { PlatformInfoSelectorFamily } from "../../jotai/platforms/selectors"

import "./index.css"
import { Version } from "./version"
import { SearchContextSelfHidingConsumer } from "../search/context"
import { InventoryItem } from "../../types"
import { useUpdateAvailable } from "../../hooks/useUpdateAvailable"
import { KeyIcon } from "./icons/keyIcon"
import { useTranslation } from "react-i18next"
import { useInventoryItem } from "../../hooks/useInventoryItem"
import {
  CorePlatformSelectorFamily,
  inventoryCoreCountAtom,
  PlatformInventoryImageSelectorFamily,
} from "../../jotai/inventory/selectors"
import { PlatformImage } from "./platformImage"
import { AnalogizerIcon } from "./icons/AnalogizerIcon"
import { PocketSyncConfigSelector } from "../../jotai/config/selectors"
import { useAtomValue } from "jotai"
import { aiCheckAtom } from "../../jotai/cores/atoms"
import { useMemo } from "react"
import { RankForCoreSelectorFamily } from "../../jotai/popular/selectors"
import { useBEM } from "../../hooks/useBEM"

type CoreItemProps = {
  coreName: string
  onClick: () => void
}

export const CoreItem = ({ coreName, onClick }: CoreItemProps) => {
  const { core } = useAtomValue(CoreInfoSelectorFamily(coreName))
  const imageSrc = useAtomValue(CoreAuthorImageSelectorFamily(coreName))
  const mainPlatformId = useAtomValue(
    CoreMainPlatformIdSelectorFamily(coreName)
  )
  const { platform } = useAtomValue(PlatformInfoSelectorFamily(mainPlatformId))
  const canUpdate = useUpdateAvailable(coreName)
  const inventoryItem = useInventoryItem(coreName)
  const config = useAtomValue(PocketSyncConfigSelector)

  const aiCheck = useAtomValue(aiCheckAtom)
  const coreAIScore = useMemo(
    () => aiCheck[coreName]?.overall_score ?? 0,
    [coreName, aiCheck]
  )

  const showAIScore = config.hide_ai_score !== true

  return (
    <SearchContextSelfHidingConsumer
      fields={[
        core.metadata.shortname,
        core.metadata.author,
        platform.manufacturer,
        platform.name,
        platform.category || "",
        `${platform.year}`,
      ]}
      otherFn={({ onlyUpdates, category }) => {
        if (category !== "All") {
          if (platform.category !== category) return false
        }

        if (!onlyUpdates) return true
        return canUpdate !== null
      }}
    >
      <div className="cores__item" role="button" onClick={onClick}>
        <PlatformImage
          className="cores__platform-image"
          platformId={mainPlatformId}
        />

        <div className="cores__info-blurb">
          <div className="cores__info-blurb-name">
            {core.metadata.shortname}
          </div>

          <Version coreName={coreName} />

          <Rank coreName={coreName} />

          <div className="cores__author-tag">
            <img className="cores__author-tag-image" src={imageSrc} />
            {core.metadata.author}
          </div>
        </div>
        {inventoryItem && inventoryItem.releases[0].updaters?.license && (
          <SponsorBanner />
        )}
        {coreName.endsWith("_Analogizer") && (
          <div className="cores__item-analogizer">
            <AnalogizerIcon />
          </div>
        )}
        {showAIScore && coreAIScore > 0 && (
          <div
            className="cores__item-ai-score"
            style={{ opacity: coreAIScore }}
          >
            {"AI"}
          </div>
        )}
      </div>
    </SearchContextSelfHidingConsumer>
  )
}

type NotInstalledCoreItemProps = {
  inventoryItem: InventoryItem
  onClick: () => void
}

export const NotInstalledCoreItem = ({
  inventoryItem,
  onClick,
}: NotInstalledCoreItemProps) => {
  const { id: identifier } = inventoryItem
  const version = inventoryItem.releases[0].core.metadata.version
  const platform_id = inventoryItem.releases[0].core.metadata.platform_ids[0]
  const requires_license = inventoryItem.releases[0].updaters?.license

  const imageUrl = useAtomValue(
    PlatformInventoryImageSelectorFamily(platform_id)
  )

  const platform = useAtomValue(CorePlatformSelectorFamily(platform_id))

  const config = useAtomValue(PocketSyncConfigSelector)
  const authorImageUrl = `https://openfpga-library.github.io/analogue-pocket/assets/images/authors/${identifier}.png`
  const [author] = identifier.split(".")

  const aiCheck = useAtomValue(aiCheckAtom)
  const coreAIScore = useMemo(
    () => aiCheck[identifier]?.overall_score ?? 0,
    [identifier, aiCheck]
  )

  const showAIScore = config.hide_ai_score !== true

  if (config.hidden_cores && config.hidden_cores.includes(identifier))
    return null

  return (
    <SearchContextSelfHidingConsumer
      fields={[platform_id, identifier, inventoryItem.repository?.owner || ""]}
      otherFn={({ category }) => {
        if (category === "All") return true
        return category === platform?.category
      }}
    >
      <div className="cores__item cores__item--not-installed" onClick={onClick}>
        <img
          className="cores__platform-image"
          src={imageUrl}
          height="165"
          width="521"
        ></img>
        {identifier.endsWith("_Analogizer") && (
          <div className="cores__item-analogizer">
            <AnalogizerIcon />
          </div>
        )}
        {showAIScore && coreAIScore > 0 && (
          <div
            className="cores__item-ai-score"
            style={{ opacity: coreAIScore }}
          >
            {"AI"}
          </div>
        )}
        <div className="cores__info-blurb">
          <div className="cores__info-blurb-name">{platform_id}</div>
          <div className="version">{version}</div>
          <Rank coreName={identifier} />
          <div className="cores__author-tag">
            <img className="cores__author-tag-image" src={authorImageUrl} />

            {author}
          </div>
          {requires_license && <SponsorBanner />}
        </div>
      </div>
    </SearchContextSelfHidingConsumer>
  )
}

const Rank = ({ coreName }: { coreName: string }) => {
  const { t } = useTranslation("popular")
  const rank = useAtomValue(RankForCoreSelectorFamily(coreName))
  const totalCores = useAtomValue(inventoryCoreCountAtom)

  const className = useBEM({
    block: "cores",
    element: "item-rank",
    modifiers: {
      gold: rank === 1,
      silver: rank === 2,
      bronze: rank === 3,
    },
  })

  if (!rank) return null
  return (
    <div className={className}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        height="1.4em"
        width="1.4em"
        fill="currentColor"
      >
        <path d="M5,20V18H19v2H5Zm0-3.5L3.73,8.48q-0.05,0-0.11,0.01T3.5,8.5q-0.63,0-1.06-0.44T2,7T2.44,5.94T3.5,5.5T4.56,5.94T5,7Q5,7.18 4.96,7.32T4.88,7.6L8,9l3.13-4.28q-0.27-0.2-0.45-0.52T10.5,3.5q0-0.63 0.44-1.06T12,2t1.06,0.44T13.5,3.5q0,0.38-0.17,0.7T12.88,4.72L16,9l3.13-1.4q-0.05-0.13-0.09-0.27T19,7q0-0.63 0.44-1.06T20.5,5.5t1.06,0.44T22,7T21.56,8.06T20.5,8.5q-0.05,0-0.11-0.01q-0.06-0.01-0.11-0.01L19,16.5H5Zm1.7-2H17.3l0.65-4.18l-2.62,1.15L12,6.9L8.68,11.48L6.05,10.33L6.7,14.5Zm5.3,0Z" />
      </svg>
      {t("overall_rank_short", { rank: rank, total: totalCores })}
    </div>
  )
}

const SponsorBanner = () => {
  const { t } = useTranslation("core_info")
  return (
    <div
      className="cores__item-sponsor-banner"
      title={t("requires_license.all")}
    >
      <KeyIcon />
    </div>
  )
}
