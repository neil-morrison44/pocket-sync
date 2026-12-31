import { afterEach, describe, expect, it, vi } from "vitest"
import { atom, createStore } from "jotai"
import { GithubReleasesSelectorFamily } from "./selectors"

vi.mock("../settings/selectors", () => ({
  githubHeadersSelector: atom({ Authorization: "Bearer bad" }),
}))
vi.mock("../inventory/atoms", () => ({ coreInventoryAtom: atom(null) }))

afterEach(() => vi.unstubAllGlobals())

describe("GithubReleasesSelectorFamily", () => {
  it("retries without the token when GitHub rejects it", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init: RequestInit & { headers?: object }) =>
        init.headers
          ? new Response('{"message":"Bad credentials"}', { status: 401 })
          : new Response('[{"published_at":"2026-01-01"}]')
      )
    )
    const releases = await createStore().get(
      GithubReleasesSelectorFamily({ owner: "a", repo: "b" })
    )
    expect(releases).toHaveLength(1)
  })
})
