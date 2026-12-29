import {
  BaseDirectory,
  exists,
  readTextFile,
  writeTextFile,
} from "@tauri-apps/plugin-fs"
import { unwrap, useAtomCallback } from "jotai/utils"
import { atomFamily } from "jotai-family"
import deepEqual from "fast-deep-equal/es6"
import {
  Atom,
  atom,
  WritableAtom,
  useSetAtom,
  useStore,
  useAtomValue,
} from "jotai"
import { startTransition, use, useCallback, useEffect, useState } from "react"
import { warn } from "@tauri-apps/plugin-log"

export const atomFamilyDeepEqual: typeof atomFamily = (initAtom, areEqual) =>
  atomFamily(initAtom, areEqual ?? deepEqual)

export const atomWithAppLocalStorage = <T>(
  fileName: string,
  initialValue: T
) => {
  const baseAtom = atom<T | null>(null)

  return atom(
    async (get) => {
      const base = get(baseAtom)
      if (base !== null) return base
      const fileExists = await exists(`${fileName}.json`, {
        baseDir: BaseDirectory.AppLocalData,
      })
      if (!fileExists) return initialValue

      const text = await readTextFile(`${fileName}.json`, {
        baseDir: BaseDirectory.AppLocalData,
      })
      let value = initialValue
      try {
        value = JSON.parse(text) as T
      } catch (err) {
        warn(`Error Reading Config File ${fileName}, ${err} \n "${text}"`)
      }
      return value
    },
    async (get, set, newValue: T) => {
      set(baseAtom, newValue)
      const text = JSON.stringify(get(baseAtom), null, 2)
      await writeTextFile(`${fileName}.json`, text, {
        baseDir: BaseDirectory.AppLocalData,
      })
    }
  )
}

export const useSmoothedAtomValue = <T>(atom: Atom<Promise<T>>) => {
  const store = useStore()
  const [firstProm] = useState(() => store.get(atom))
  const value = use(firstProm)
  const [state, setState] = useState<T>(value)

  useEffect(() => {
    store.sub(atom, async () => {
      const value = await store.get(atom)
      startTransition(() => setState(value))
    })
  }, [store, atom])

  useEffect(() => {
    store.get(atom).then((value) => startTransition(() => setState(value)))
  }, [atom])

  return state
}

export const useSmoothedAtom = <T>(
  atom: WritableAtom<Promise<T>, [T], Promise<void>>
) => {
  const setThing = useSetAtom(atom)
  const value = useSmoothedAtomValue(atom)
  return [value, setThing] as const
}

export const useSetAtomFnSet = <T>(
  atom: WritableAtom<Promise<T>, [T], Promise<void>>
) => {
  const setAtom = useAtomCallback(
    useCallback(
      async (
        get,
        set,
        updater: ((current: T) => T) | ((current: T) => Promise<T>) | T
      ) => {
        switch (typeof updater) {
          case "function": {
            const currentValue = await get(atom)
            // @ts-expect-error have checked it's a function...
            const newValue = await updater(currentValue)
            set(atom, newValue)
            break
          }
          default: {
            set(atom, updater)
          }
        }
      },
      []
    )
  )
  return setAtom
}

export const useAtomFnSet = <T>(
  atom: WritableAtom<Promise<T>, [T], Promise<void>>
) => {
  const value = useAtomValue(atom)
  const setAtom = useSetAtomFnSet(atom)
  return [value, setAtom] as const
}

export type Loadable<Value> =
  | { state: "loading" }
  | { state: "hasData"; data: Value }
  | { state: "hasError"; error: unknown }

export const loadable = <Value>(
  anAtom: Atom<Value>
): Atom<Loadable<Awaited<Value>>> => {
  const LOADING = { state: "loading" } as const
  const unwrappedAtom = unwrap(anAtom, () => LOADING)

  return atom((get) => {
    try {
      const data = get(unwrappedAtom)
      if (data === LOADING) {
        return LOADING
      }
      return { state: "hasData", data: data as Awaited<Value> }
    } catch (error) {
      return { state: "hasError", error }
    }
  })
}

/**
 * The atom's value, but a refresh keeps showing the previous value instead
 * of suspending (only the first load suspends). With `areEqual`, a re-read
 * that gives an equal value returns the previous one itself, so atoms and
 * components built on it don't run (and suspend) again.
 */
export const keepPreviousOrSuspend = <Value>(
  anAtom: Atom<Value>,
  areEqual?: (a: Awaited<Value>, b: Awaited<Value>) => boolean
): Atom<Value | Awaited<Value>> => {
  const PENDING = Symbol("pending")
  const unwrapped = unwrap(anAtom, (previous) => previous ?? PENDING)
  let last: { value: Awaited<Value> } | null = null
  return atom((get) => {
    const value = get(unwrapped)
    if (value === PENDING) return get(anAtom)
    const current = value as Awaited<Value>
    if (areEqual && last && areEqual(last.value, current)) return last.value
    last = { value: current }
    return current
  })
}
