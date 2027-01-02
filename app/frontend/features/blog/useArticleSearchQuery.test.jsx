import { act, renderHook } from "@testing-library/react"
import { renderToString } from "react-dom/server"
import { afterEach, describe, expect, it, vi } from "vitest"
import useArticleSearchQuery from "./useArticleSearchQuery"

describe("useArticleSearchQuery", () => {
  afterEach(() => {
    window.history.replaceState({}, "", "/")
  })

  it("URLのqパラメータを初期値にする", () => {
    window.history.replaceState({}, "", "/search?q=Ruby%20on%20Rails")

    const { result } = renderHook(() => useArticleSearchQuery())

    expect(result.current[0]).toBe("Ruby on Rails")
  })

  it("置換・追加の両方でクエリとURLを同期する", () => {
    window.history.replaceState({}, "", "/search?page=2#results")
    const { result } = renderHook(() => useArticleSearchQuery())

    act(() => {
      result.current[1]("Ruby")
    })

    expect(result.current[0]).toBe("Ruby")
    expect(window.location.pathname + window.location.search + window.location.hash).toBe(
      "/search?page=2&q=Ruby#results",
    )

    act(() => {
      result.current[2]("")
    })

    expect(result.current[0]).toBe("")
    expect(window.location.pathname + window.location.search + window.location.hash).toBe("/search?page=2#results")
  })

  it("ブラウザの戻る・進む操作でクエリを読み直す", () => {
    window.history.replaceState({}, "", "/search?q=before")
    const { result } = renderHook(() => useArticleSearchQuery())

    act(() => {
      window.history.replaceState({}, "", "/search?q=after")
      window.dispatchEvent(new PopStateEvent("popstate"))
    })

    expect(result.current[0]).toBe("after")
  })
  it("ブラウザでは古いInertia URLより現在の検索語を優先する", () => {
    window.history.replaceState({}, "", "/search?q=current")
    const { result } = renderHook(() => useArticleSearchQuery("/search?q=stale"))
    expect(result.current[0]).toBe("current")
  })
})

it("サーバー側ではURLを読み取り、検索条件の設定でブラウザーのない環境を処理する", () => {
  function Search() {
    const [query, replaceQuery] = useArticleSearchQuery("/search?q=old")
    if (query === "old") replaceQuery("new")
    return <p>{query}</p>
  }
  vi.stubGlobal("window", undefined)
  try {
    expect(renderToString(<Search />)).toContain("new")
  } finally {
    vi.unstubAllGlobals()
  }
})
