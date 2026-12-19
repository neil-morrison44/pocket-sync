import { withAtomEffect } from "jotai-effect"
import { atomWithRefresh } from "jotai/utils"
import { startTransition } from "react"

const INTERVAL_MINS = 30

// https://openfpga-cores.mattpannella.workers.dev/usage/cores

const getPopularCores = async () => {
  try {
    const response = await fetch(
      `https://openfpga-cores.mattpannella.workers.dev/usage/cores`
    )
    const { data } = (await response.json()) as {
      data: Record<
        string,
        { platform_id: string; players: number; share: number }
      >
    }
    return data
  } catch (err) {
    return {}
  }
}

const basePopularCoresAtom = atomWithRefresh(
  async (_get) => await getPopularCores()
)

export const popularCoresAtom = withAtomEffect(
  basePopularCoresAtom,
  (_get, set) => {
    const interval = setInterval(
      async () => {
        startTransition(() => set(basePopularCoresAtom))
      },
      INTERVAL_MINS * 60 * 1000
    )

    return () => clearInterval(interval)
  }
)
