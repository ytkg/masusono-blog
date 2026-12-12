import { render, screen } from "@testing-library/react"
import { usePage } from "@inertiajs/react"
import { describe, expect, it, vi } from "vitest"
import FloatingBottomNavigation from "./FloatingBottomNavigation"

vi.mock("@inertiajs/react", async () => {
  const React = await import("react")
  return {
    Link: React.forwardRef(function MockLink({ href, prefetch, cacheFor, children, ...props }, ref) {
      return (
        <a
          ref={ref}
          href={href}
          data-cache-for={JSON.stringify(cacheFor)}
          data-prefetch={prefetch ? JSON.stringify(prefetch) : undefined}
          {...props}
        >
          {children}
        </a>
      )
    }),
    usePage: vi.fn(),
  }
})

describe("FloatingBottomNavigation", () => {
  it("タブを表示し、現在パスに応じてタブを選択する", () => {
    vi.mocked(usePage).mockReturnValue({ url: "/?page=1" })

    render(<FloatingBottomNavigation />)

    expect(screen.getByText("ホーム").closest("a")).toHaveAttribute("href", "/")
    expect(screen.getByRole("link", { name: "記事" })).toHaveAttribute("href", "/articles")
    expect(screen.getByText("検索").closest("a")).toHaveAttribute("href", "/search")
    expect(screen.getByText("著者").closest("a")).toHaveAttribute("href", "/authors")
    expect(screen.getByText("数字").closest("a")).toHaveAttribute("href", "/numbers")
    expect(screen.getByText("その他！").closest("a")).toHaveAttribute("href", "/others")
    expect(screen.queryByText("ブログ")).not.toBeInTheDocument()
    expect(screen.getByText("ホーム").closest(".Mui-selected")).not.toBeNull()
    expect(screen.getByRole("link", { name: "ホーム" })).toHaveAttribute("aria-current", "page")
    expect(screen.getByRole("link", { name: "検索" })).not.toHaveAttribute("aria-current")
    expect(screen.queryByText(/©/)).not.toBeInTheDocument()
    expect(screen.queryByText("増田とその他！")).not.toBeInTheDocument()
  })

  it("現在のページ以外を表示時とホバー時に先読みする", () => {
    vi.mocked(usePage).mockReturnValue({ url: "/search" })

    render(<FloatingBottomNavigation />)

    expect(screen.getByText("検索").closest("a")).not.toHaveAttribute("data-prefetch")

    const prefetchedLabels = ["ホーム", "記事", "著者", "数字", "その他！"]

    prefetchedLabels.forEach((label) => {
      expect(screen.getByText(label).closest("a")).toHaveAttribute("data-prefetch", '["hover","mount"]')
    })
  })

  it("別ページへの移動でホームのリンクを再マウントして先読みを再実行する", () => {
    vi.mocked(usePage).mockReturnValue({ url: "/authors" })
    const { rerender } = render(<FloatingBottomNavigation />)
    const previousLink = screen.getByText("ホーム").closest("a")
    expect(previousLink).toHaveAttribute("data-cache-for", '["30s","5m"]')

    vi.mocked(usePage).mockReturnValue({ url: "/numbers" })
    rerender(<FloatingBottomNavigation />)
    expect(screen.getByText("ホーム").closest("a")).not.toBe(previousLink)
    expect(screen.getByText("ホーム").closest("a")).toHaveAttribute("data-prefetch", '["hover","mount"]')
  })

  it("画面下部に固定された pill 型ナビゲーションとして表示する", () => {
    vi.mocked(usePage).mockReturnValue({ url: "/" })

    render(<FloatingBottomNavigation />)

    const navigation = screen.getByRole("navigation", { name: "メインナビゲーション" })

    expect(navigation).toHaveStyle({
      position: "fixed",
      overflow: "hidden",
    })
  })

  it("ホームの直後に検索タブを表示する", () => {
    vi.mocked(usePage).mockReturnValue({ url: "/" })

    render(<FloatingBottomNavigation />)

    const home = screen.getByRole("link", { name: "ホーム", exact: true })
    expect(home.nextElementSibling).toBe(screen.getByRole("link", { name: "検索", exact: true }))
  })

  it("検索ページでは検索タブを選択する", () => {
    vi.mocked(usePage).mockReturnValue({ url: "/search?q=増田" })

    render(<FloatingBottomNavigation />)

    expect(screen.getByText("検索").closest(".Mui-selected")).not.toBeNull()
  })

  it("著者ページでは著者タブを選択する", () => {
    vi.mocked(usePage).mockReturnValue({ url: "/authors" })

    render(<FloatingBottomNavigation />)

    expect(screen.getByText("著者").closest(".Mui-selected")).not.toBeNull()
  })

  it("著者配下以外の前方一致パスでは著者タブを選択しない", () => {
    vi.mocked(usePage).mockReturnValue({ url: "/authors-extra" })

    render(<FloatingBottomNavigation />)

    expect(screen.getByText("著者").closest(".Mui-selected")).toBeNull()
  })

  it.each(["/articles", "/articles/post-1"])("記事一覧・詳細で記事タブを選ぶ: %s", (url) => {
    vi.mocked(usePage).mockReturnValue({ url })
    render(<FloatingBottomNavigation />)
    expect(screen.getByRole("link", { name: "記事" })).toHaveAttribute("aria-current", "page")
  })

  it("未定義パスではどのタブも選択しない", () => {
    vi.mocked(usePage).mockReturnValue({ url: "/not-a-page" })

    render(<FloatingBottomNavigation />)

    expect(document.querySelector(".Mui-selected")).toBeNull()
  })

  it("数字ページでは数字タブを選択する", () => {
    vi.mocked(usePage).mockReturnValue({ url: "/numbers" })

    render(<FloatingBottomNavigation />)

    expect(screen.getByText("数字").closest(".Mui-selected")).not.toBeNull()
  })

  it("その他ページではその他タブを選択する", () => {
    vi.mocked(usePage).mockReturnValue({ url: "/others" })

    render(<FloatingBottomNavigation />)

    expect(screen.getByText("その他！").closest(".Mui-selected")).not.toBeNull()
  })
})

it.each(["/search#results", "/search?q=ruby#results"])("ハッシュ付きURLでも現在のナビを選択する: %s", (url) => {
  vi.mocked(usePage).mockReturnValue({ url })
  render(<FloatingBottomNavigation />)
  expect(screen.getByText("検索").closest(".Mui-selected")).not.toBeNull()
})
