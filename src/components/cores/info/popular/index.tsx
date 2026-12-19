import { useAtomValue } from "jotai"
import { useTranslation } from "react-i18next"
import {
  PlayerCountForCoreSelectorFamily,
  RankForCoreInPlatformSelectorFamily,
  RankForCoreSelectorFamily,
} from "../../../../jotai/popular/selectors"
import { inventoryCoreCountAtom } from "../../../../jotai/inventory/selectors"
import {
  CoresForPlatformSelectorFamily,
  MainPlatformForCoreSelectorFamily,
  MainPlatformIdForCoreSelectorFamily,
} from "../../../../jotai/platforms/selectors"

export const Popular = ({ coreName }: { coreName: string }) => {
  const { t } = useTranslation("popular")
  const rank = useAtomValue(RankForCoreSelectorFamily(coreName))
  const totalCores = useAtomValue(inventoryCoreCountAtom)
  const playerCount = useAtomValue(PlayerCountForCoreSelectorFamily(coreName))
  const rankInPlatform = useAtomValue(
    RankForCoreInPlatformSelectorFamily(coreName)
  )
  const platformInfo = useAtomValue(MainPlatformForCoreSelectorFamily(coreName))

  const platformId = useAtomValue(MainPlatformIdForCoreSelectorFamily(coreName))
  const coresForPlatform = useAtomValue(
    CoresForPlatformSelectorFamily(platformId)
  )

  if (!rank) return null

  return (
    <div className="core-info__info-row">
      <strong>
        {t("title")}
        {":"}
      </strong>
      <div>
        {`${t("player_count", { count: playerCount })}, ${t("overall_rank", { rank: rank, total: totalCores })}, ${t("platform_rank", { rank: rankInPlatform, count: coresForPlatform.length, platform: platformInfo.platform.name })}`}
      </div>
    </div>
  )
}
