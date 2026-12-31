// @vitest-environment happy-dom

import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const { addPlugin } = vi.hoisted(() => ({ addPlugin: vi.fn() }))

vi.mock("./hooks", () => ({
  useAddPlugin: () => addPlugin,
  usePluginRunner: () => [false, vi.fn()],
}))

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
  Trans: ({ children }: { children: React.ReactNode }) => children,
}))

vi.mock("../modal", () => ({
  Modal: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}))

import { AddPluginModal } from "./index"

const setInputValue = (input: HTMLInputElement, value: string) => {
  const setter = Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    "value"
  )?.set
  setter?.call(input, value)
  input.dispatchEvent(new Event("input", { bubbles: true }))
}

describe("AddPluginModal", () => {
  let container: HTMLDivElement
  let root: Root

  beforeEach(() => {
    ;(
      globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
    ).IS_REACT_ACT_ENVIRONMENT = true
    addPlugin.mockReset()
    container = document.createElement("div")
    document.body.appendChild(container)
  })

  afterEach(async () => {
    await act(async () => {
      root?.unmount()
    })
    container.remove()
  })

  it("passes the address that was typed to useAddPlugin", async () => {
    const onClose = vi.fn()
    await act(async () => {
      root = createRoot(container)
      root.render(<AddPluginModal onClose={onClose} />)
    })

    const input = container.querySelector("input") as HTMLInputElement
    const addButton = Array.from(container.querySelectorAll("button")).find(
      (button) => button.textContent === "add_modal.add"
    ) as HTMLButtonElement

    await act(async () => {
      setInputValue(input, "https://github.com/openfpga-library/pocket-plugin")
    })
    await act(async () => {
      addButton.click()
    })

    expect(addPlugin).toHaveBeenCalledWith(
      "https://github.com/openfpga-library/pocket-plugin",
      expect.any(Function),
      expect.any(Function)
    )
  })
})
