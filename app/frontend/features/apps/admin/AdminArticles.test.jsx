import { fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import AdminArticles from "./AdminArticles"
import { jsonResponse } from "@/test/jsonResponse"

afterEach(() => vi.unstubAllGlobals())

describe("AdminArticles", () => {
  it("タイトルと公開状態を組み合わせて検索し、続きを読み込む", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ articles: [], total_count: 0, has_more: false, page: 1 }))
      .mockResolvedValueOnce(
        jsonResponse({
          articles: [
            { id: "draft", title: "下書きタイトル", status: "PUBLISH_AND_DRAFT", updated_at: "2026-01-01T15:00:00Z" },
          ],
          total_count: 2,
          has_more: true,
          page: 1,
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          articles: [{ id: "other", title: "下書きの続き", status: "DRAFT", updated_at: "2026-01-01T00:00:00Z" }],
          total_count: 2,
          has_more: false,
          page: 2,
        }),
      )
    vi.stubGlobal("fetch", fetch)

    render(<AdminArticles onBack={vi.fn()} onUnauthorized={vi.fn()} onDirtyChange={vi.fn()} canLeave={() => true} />)
    await screen.findByText("記事が見つかりませんでした。")
    fireEvent.change(screen.getByRole("textbox", { name: "タイトルで検索" }), { target: { value: "下書き" } })
    fireEvent.mouseDown(screen.getByRole("combobox", { name: "公開状態" }))
    fireEvent.click(await screen.findByRole("option", { name: "公開中・下書きあり" }))
    fireEvent.click(screen.getByRole("button", { name: "検索" }))

    expect(await screen.findByText("下書きタイトル")).toBeInTheDocument()
    expect(screen.getByText("更新: 2026/1/2 0:00:00")).toBeInTheDocument()
    expect(screen.getByRole("combobox", { name: "公開状態" })).toHaveTextContent("公開中・下書きあり")
    expect(within(screen.getByRole("listitem")).getByText("公開中・下書きあり")).toBeInTheDocument()
    expect(fetch).toHaveBeenCalledWith(
      "/api/app/management/articles?page=1&status=published_and_draft&q=%E4%B8%8B%E6%9B%B8%E3%81%8D",
      expect.any(Object),
    )

    fireEvent.click(screen.getByRole("button", { name: "もっと見る" }))
    await waitFor(() => expect(screen.getByText("下書きの続き")).toBeInTheDocument())
    expect(fetch).toHaveBeenCalledWith(
      "/api/app/management/articles?page=2&status=published_and_draft&q=%E4%B8%8B%E6%9B%B8%E3%81%8D",
      { cache: "no-store", signal: expect.any(AbortSignal) },
    )
    fetch.mockResolvedValueOnce(
      jsonResponse({ article: { id: "draft", status: "PUBLISH_AND_DRAFT", editable: false }, authors: [] }),
    )
    fireEvent.click(screen.getByRole("button", { name: "下書きタイトル", exact: true }))
    await screen.findByText("この記事は編集対象外です。microCMS で確認してください。")
    fireEvent.click(screen.getByRole("button", { name: "記事一覧へ戻る" }))
    expect(screen.getByRole("textbox", { name: "タイトルで検索" })).toHaveValue("下書き")
    expect(screen.getByRole("combobox", { name: "公開状態" })).toHaveTextContent("公開中・下書きあり")
  })
  it("取得エラーを空の一覧と区別し、再試行で回復する", async () => {
    const fetch = vi
      .fn()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce(
        jsonResponse({
          articles: [{ id: "one", title: "復旧した記事", status: "PUBLISH", updated_at: "2026-01-01T00:00:00Z" }],
          total_count: 1,
          has_more: false,
          page: 1,
        }),
      )
    vi.stubGlobal("fetch", fetch)
    render(<AdminArticles onBack={vi.fn()} onUnauthorized={vi.fn()} />)
    expect(await screen.findByRole("alert")).toHaveTextContent("記事を取得できませんでした")
    expect(screen.queryByText("記事が見つかりませんでした。")).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "再試行" }))
    expect(await screen.findByText("復旧した記事")).toBeInTheDocument()
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
  })

  it("タイトルや日時がない記事を表示でき、同じ条件の再検索で新しい一覧に更新する", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({
          articles: [{ id: "empty", title: "", status: "DRAFT", updated_at: "" }],
          total_count: 1,
          has_more: false,
          page: 1,
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          articles: [{ id: "new", title: "更新した記事", status: "DRAFT", updated_at: "" }],
          total_count: 1,
          has_more: false,
          page: 1,
        }),
      )
    vi.stubGlobal("fetch", fetch)
    render(<AdminArticles onBack={vi.fn()} onUnauthorized={vi.fn()} />)
    expect(await screen.findByText("（タイトルなし）")).toBeInTheDocument()
    expect(screen.getByText("更新: -")).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "検索" }))
    expect(await screen.findByText("更新した記事")).toBeInTheDocument()
    expect(screen.queryByText("（タイトルなし）")).not.toBeInTheDocument()
    expect(fetch.mock.calls[1][0]).toBe(fetch.mock.calls[0][0])
  })
})
