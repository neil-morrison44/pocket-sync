// @vitest-environment happy-dom

import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { PocketPluginInfo } from "../../types"

const { mocks } = vi.hoisted(() => ({
  mocks: {
    pluginSettings: {} as Record<string, { paths: Record<string, string> }>,
    confirm: vi.fn(),
    webview: vi.fn(),
    once: vi.fn(),
  },
}))

vi.mock("@tauri-apps/api/webviewWindow", () => ({
  WebviewWindow: class {
    constructor(...args: unknown[]) {
      mocks.webview(...args)
    }
    once(...args: unknown[]) {
      mocks.once(...args)
    }
  },
}))
vi.mock("@tauri-apps/plugin-dialog", () => ({ confirm: mocks.confirm }))
vi.mock("jotai", () => ({ useAtomValue: () => mocks.pluginSettings }))
vi.mock("jotai/utils", () => ({ useAtomCallback: () => vi.fn() }))
vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))
vi.mock("../../jotai/plugins/atoms", () => ({ pluginSettingsAtom: {} }))
vi.mock("../../jotai/github/selectors", () => ({
  GithubReleasesSelectorFamily: vi.fn(),
}))
vi.mock("../settings/hooks/useUpdateConfig", () => ({
  useUpdateConfig: () => vi.fn(),
}))

import { usePluginRunner } from "./hooks"

const plugin = (
  paths: PocketPluginInfo["paths"] = {}
): PocketPluginInfo => ({
  id: "demo",
  runtime_version: 1,
  version: "1.0.0",
  name: "Demo",
  github_url: "https://github.com/example/demo",
  paths,
})

let runner: ReturnType<typeof usePluginRunner>
let container: HTMLDivElement | undefined
let root: Root | undefined

function Harness() {
  runner = usePluginRunner()
  return null
}

function mountRunner() {
  container = document.createElement("div")
  document.body.appendChild(container)
  root = createRoot(container)
  act(() => {
    root?.render(<Harness />)
  })
}

beforeEach(() => {
  ;(
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true
  mocks.pluginSettings = {}
  mocks.confirm.mockReset()
  mocks.confirm.mockResolvedValue(true)
  mocks.webview.mockReset()
  mocks.once.mockReset()
})

afterEach(async () => {
  await act(async () => {
    root?.unmount()
  })
  container?.remove()
  root = undefined
  container = undefined
})

describe("usePluginRunner", () => {
  it("warns when a required folder is missing", async () => {
    mocks.pluginSettings = { demo: { paths: { optional: "/optional" } } }
    mocks.confirm.mockResolvedValue(false)
    mountRunner()

    await act(async () => {
      await runner[1](
        plugin({
          required: { required: true, access: "read" },
          optional: { required: false, access: "read" },
        })
      )
    })

    expect(mocks.confirm).toHaveBeenCalledWith(
      "warnings.missing_required_paths",
      { kind: "warning" }
    )
    expect(mocks.webview).not.toHaveBeenCalled()
  })

  it("does not warn when the required folders are set and only optional ones are missing", async () => {
    mocks.pluginSettings = { demo: { paths: { required: "/required" } } }
    mountRunner()

    await act(async () => {
      await runner[1](
        plugin({
          required: { required: true, access: "read" },
          optional: { required: false, access: "read" },
        })
      )
    })

    expect(mocks.confirm).not.toHaveBeenCalled()
    expect(mocks.webview).toHaveBeenCalledTimes(1)
  })

  it("encodes non-ASCII folder paths into settings the plugin window can parse", async () => {
    mocks.pluginSettings = {
      demo: {
        paths: {
          japanese: "/Users/me/資料/フォルダ",
          decomposed: "/tmp/Cafe\u0301",
        },
      },
    }
    mountRunner()

    await act(async () => {
      await runner[1](plugin())
    })

    expect(mocks.webview).toHaveBeenCalledTimes(1)
    const [, options] = mocks.webview.mock.calls[0] as [
      string,
      { url: string },
    ]
    const params = new URL(options.url, "http://localhost").searchParams
    const decoded = JSON.parse(atob(params.get("settings") ?? ""))
    expect(decoded).toEqual(mocks.pluginSettings.demo)
  })
})
