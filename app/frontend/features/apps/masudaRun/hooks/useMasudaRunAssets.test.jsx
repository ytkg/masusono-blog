import { renderHook } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { useMasudaRunAssets } from "./useMasudaRunAssets"

describe("useMasudaRunAssets", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("画像読み込み完了時に ref を設定し、unmount で解除する", async () => {
    const images = []

    class MockImage {
      constructor() {
        images.push(this)
      }
    }

    vi.stubGlobal("Image", MockImage)

    const { result, unmount } = renderHook(() =>
      useMasudaRunAssets({ player: "p", jump: "j", tuck: "t", short: "s", tall: "l" }),
    )
    const ref = result.current
    images.forEach((image) => image.onload())
    await Promise.resolve()

    expect(ref.current).toEqual({
      player: images[0],
      jump: images[1],
      tuck: images[2],
      short: images[3],
      tall: images[4],
    })
    expect(ref.current.tuck.src).toBe("t")

    unmount()
    expect(ref.current).toEqual({})
  })
})

it("disposes pending image events and settles loading tasks on unmount", async () => {
  const images = []
  vi.stubGlobal(
    "Image",
    class {
      constructor() {
        images.push(this)
      }
    },
  )
  const tasks = []
  const { result, unmount } = renderHook(() =>
    useMasudaRunAssets({ player: "p", short: "s", tall: "t" }, (task) => tasks.push(task)),
  )
  const ref = result.current
  unmount()
  images.forEach((image) => {
    expect(image.onload).toBeNull()
    expect(image.onerror).toBeNull()
  })
  await Promise.all(tasks)
  expect(ref.current).toEqual({})
  vi.unstubAllGlobals()
})

it("差替え前の画像はrefを上書きせず、失敗は他の画像の表示を妨げない", async () => {
  const images = []
  vi.stubGlobal(
    "Image",
    class {
      constructor() {
        images.push(this)
      }
    },
  )
  const tasks = []
  try {
    const { result, rerender, unmount } = renderHook(
      ({ player }) => useMasudaRunAssets({ player, short: "s", tall: "t" }, (task) => tasks.push(task)),
      { initialProps: { player: "old" } },
    )
    const ref = result.current
    const oldLoad = images[0].onload
    rerender({ player: "new" })
    images[3].onload()
    images[4].onerror()
    images[5].onload()
    oldLoad()
    await Promise.all(tasks)
    expect(ref.current.player.src).toBe("new")
    expect(ref.current.short).toBeUndefined()
    expect(ref.current.tall.src).toBe("t")
    unmount()
    expect(ref.current).toEqual({})
  } finally {
    vi.unstubAllGlobals()
  }
})
