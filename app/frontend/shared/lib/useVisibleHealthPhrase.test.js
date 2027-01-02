import { act, renderHook } from "@testing-library/react"
import { expect, it, vi } from "vitest"
import useVisibleHealthPhrase, { findHealthPhraseRanges } from "./useVisibleHealthPhrase"

function matches(html) {
  const root = document.createElement("main")
  root.innerHTML = html
  return findHealthPhraseRanges(root).map(({ range }) => range.toString())
}

it("引用符・インライン装飾を含む本文から文言の正確な範囲を取得する", () => {
  expect(matches("<p>前文「増田と<strong>その他</strong>と、私の体調」後文</p>")).toEqual(["増田とその他と、私の体調"])
})

it("複数の出現箇所を取得する", () => {
  expect(matches("<p>増田とその他と、私の体調。増田とその他と、私の体調。</p>")).toHaveLength(2)
})

it("段落をまたいで結合したり、ヘッダーやスクリプトを本文として扱わない", () => {
  expect(
    matches(
      "<p>増田とその他</p><p>と、私の体調</p><header>増田とその他と、私の体調</header><script>増田とその他と、私の体調</script>",
    ),
  ).toEqual([])
})

it("別の意味ブロックを跨いで対象文言を組み立てない", () => {
  expect(matches("<div><section>増田とその他</section><section>と、私の体調</section></div>")).toEqual([])
})
it.each(["hidden", 'hidden="false"', 'hidden="until-found"'])(
  "%sのインライン文字は可視文言の一致を妨げない",
  (attribute) => {
    const root = document.createElement("main")
    root.innerHTML = `<p>増田と<span ${attribute}>非表示</span>その他と、私の体調</p>`
    expect(findHealthPhraseRanges(root)).toHaveLength(1)
    root.querySelector("span").removeAttribute("hidden")
    expect(findHealthPhraseRanges(root)).toHaveLength(0)
  },
)

it.each(["<br>", "<hr>", "<span><br></span>", "<div></div>", "<section></section>"])(
  "%sの明示境界を越えて文言を連結しない",
  (boundary) => {
    expect(matches(`<div>増田とその他${boundary}と、私の体調</div>`)).toEqual([])
  },
)
it.each(["<br hidden>", "<div hidden></div>", "<span hidden><br></span>"])(
  "非表示の境界%sは可視の文言を分割しない",
  (boundary) => {
    expect(matches(`<div>増田とその他${boundary}と、私の体調</div>`)).toEqual(["増田とその他と、私の体調"])
  },
)

it("実際に見える本文だけで限定ロゴを有効にし、オーバーレイやフッターの背後では無効にする", async () => {
  const main = document.createElement("main")
  main.innerHTML = "<p>増田と<strong>その他</strong>と、私の体調</p>"
  const navigation = document.createElement("nav")
  navigation.setAttribute("aria-label", "メインナビゲーション")
  document.body.append(main, navigation)
  const paragraph = main.querySelector("p")
  let frame
  const originalRangeRects = Object.getOwnPropertyDescriptor(Range.prototype, "getClientRects")
  const originalElementFromPoint = Object.getOwnPropertyDescriptor(document, "elementFromPoint")
  const restore = (object, key, descriptor) => {
    if (descriptor) Object.defineProperty(object, key, descriptor)
    else delete object[key]
  }
  const rect = { left: 10, right: 90, top: 20, bottom: 40 }
  Object.defineProperty(Range.prototype, "getClientRects", { configurable: true, value: () => [rect] })
  const hit = vi.fn(() => paragraph)
  Object.defineProperty(document, "elementFromPoint", { configurable: true, value: hit })
  vi.spyOn(navigation, "getBoundingClientRect").mockReturnValue({ top: 100 })
  vi.stubGlobal("requestAnimationFrame", (callback) => {
    frame = callback
    return 1
  })
  vi.stubGlobal("cancelAnimationFrame", vi.fn())
  const { result, unmount } = renderHook(() => useVisibleHealthPhrase())
  const refresh = async () => {
    await act(async () => {
      window.dispatchEvent(new Event("resize"))
      frame()
    })
  }
  try {
    await refresh()
    expect(result.current).toBe(true)
    hit.mockReturnValue(navigation)
    await refresh()
    expect(result.current).toBe(false)
    hit.mockReturnValue(paragraph)
    rect.top = 120
    rect.bottom = 140
    await refresh()
    expect(result.current).toBe(false)
    rect.top = 20
    rect.bottom = 40
    main.style.opacity = "0"
    await refresh()
    expect(result.current).toBe(false)
    main.style.opacity = "1"
    await refresh()
    expect(result.current).toBe(true)
  } finally {
    unmount()
    main.remove()
    navigation.remove()
    restore(Range.prototype, "getClientRects", originalRangeRects)
    restore(document, "elementFromPoint", originalElementFromPoint)
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  }
})
