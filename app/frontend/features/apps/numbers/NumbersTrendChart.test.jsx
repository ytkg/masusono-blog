import { act, fireEvent, render as testingLibraryRender, screen, within } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import NumbersTrendChart from "./NumbersTrendChart"
import { ThemeProvider } from "@mui/material/styles"
import theme from "../../../theme"

const render = (ui) => testingLibraryRender(<ThemeProvider theme={theme}>{ui}</ThemeProvider>)

const trend = {
  title: "推移",
  description: "累積値の7日間移動平均。",
  series: [
    { key: "totalArticles", label: "総記事数", unit: "本", finalValue: "4 本" },
    { key: "totalChars", label: "総文字数", unit: "字", finalValue: "12 字" },
  ],
  points: [
    { date: "2025-10-05", label: "2025/10/05", totalArticles: 1, totalChars: 3 },
    { date: "2025-10-06", label: "2025/10/06", totalArticles: 2, totalChars: 5 },
    { date: "2025-10-07", label: "2025/10/07", totalArticles: 3, totalChars: 8 },
    { date: "2025-10-08", label: "2025/10/08", totalArticles: 4, totalChars: 12 },
  ],
}

describe("NumbersTrendChart", () => {
  it("推移グラフと系列の最終値を表示する", () => {
    render(<NumbersTrendChart trend={trend} />)

    expect(screen.getByRole("heading", { name: "推移" })).toBeInTheDocument()
    expect(screen.getByRole("img", { name: "総記事数、総文字数の7日間移動平均" })).toBeInTheDocument()
    expect(screen.getByText("総記事数")).toBeInTheDocument()
    expect(screen.getByText("4 本")).toBeInTheDocument()
    expect(screen.getByText("総文字数")).toBeInTheDocument()
    expect(screen.getByText("12 字")).toBeInTheDocument()
    expect(screen.queryByText("増田RUN総プレイ回数")).not.toBeInTheDocument()
    expect(screen.queryByText(trend.description)).not.toBeInTheDocument()
    expect(screen.getByText("総文字数は1/300")).toBeInTheDocument()
    expect(screen.getByText("'25/10/05")).toBeInTheDocument()
    expect(screen.getByText("'25/10/06")).toBeInTheDocument()
    expect(screen.getByText("'25/10/07")).toBeInTheDocument()
    expect(screen.getByText("'25/10/08")).toBeInTheDocument()
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
    expect(screen.queryByText("本", { exact: true })).not.toBeInTheDocument()
    expect(screen.getAllByTestId("trend-date-grid-line")).toHaveLength(4)
  })

  it("総記事数と総文字数を描画する", () => {
    render(<NumbersTrendChart trend={trend} />)

    expect(screen.getByTestId("trend-line-totalArticles")).toHaveAttribute("d", expect.stringMatching(/^M 2 /))
    expect(screen.getByTestId("trend-line-totalChars")).toHaveAttribute("d", expect.stringMatching(/182\.34$/))
    expect(screen.queryByTestId("trend-line-masudaRunTotalPlays")).not.toBeInTheDocument()
  })

  it("表示幅に応じたカーソル位置の日付と実数を表示し、離すと閉じる", () => {
    render(<NumbersTrendChart trend={trend} />)
    const chart = screen.getByRole("img")
    chart.getBoundingClientRect = () => ({ left: 100, width: 720 })

    fireEvent(chart, new MouseEvent("pointermove", { bubbles: true, clientX: 580 }))
    expect(screen.getByRole("status")).toHaveTextContent("2025/10/07")
    expect(screen.getByRole("status")).toHaveTextContent("総記事数3 本")
    expect(screen.getByRole("status")).toHaveTextContent("総文字数8 字")
    expect(screen.getByTestId("trend-selected-date")).toBeInTheDocument()

    fireEvent(chart, Object.assign(new MouseEvent("pointerout", { bubbles: true }), { pointerType: "mouse" }))
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
  })

  it("線と丸印は移動平均を保ち、カーソルとキーボードでは累積実数を表示する", () => {
    render(
      <NumbersTrendChart
        trend={{
          ...trend,
          points: trend.points.map((point) => ({
            ...point,
            actualValues: { totalArticles: point.totalArticles * 7, totalChars: point.totalChars * 7 },
          })),
        }}
      />,
    )
    const chart = screen.getByRole("img")
    chart.getBoundingClientRect = () => ({ left: 0, width: 360 })
    const line = screen.getByTestId("trend-line-totalArticles").getAttribute("d")
    fireEvent(chart, new MouseEvent("pointermove", { bubbles: true, clientX: 360 }))
    expect(screen.getByRole("status")).toHaveTextContent("総記事数28 本")
    expect(screen.getByRole("status")).toHaveTextContent("総文字数84 字")
    expect(screen.getByTestId("trend-line-totalArticles")).toHaveAttribute("d", line)
    expect(chart.querySelector("circle")).toHaveAttribute("cy", "18")
    fireEvent.keyDown(chart, { key: "Home" })
    expect(screen.getByRole("status")).toHaveTextContent("総記事数7 本")
    expect(screen.getByRole("status")).toHaveTextContent("総文字数21 字")
  })

  it("タッチで選択してなぞり、離した後も値を読める", () => {
    render(<NumbersTrendChart trend={trend} />)
    const chart = screen.getByRole("img")
    chart.getBoundingClientRect = () => ({ left: 0, width: 360 })
    chart.setPointerCapture = vi.fn()
    const touch = (type, clientX) =>
      Object.assign(new MouseEvent(type, { bubbles: true, clientX }), { pointerType: "touch", pointerId: 7 })

    fireEvent(chart, touch("pointerdown", 0))
    expect(screen.getByRole("status")).toHaveTextContent("2025/10/05")
    expect(chart.setPointerCapture).toHaveBeenCalledWith(7)
    fireEvent(chart, touch("pointermove", 360))
    fireEvent(chart, touch("pointerup", 360))
    fireEvent(chart, touch("pointerout", 360))
    expect(screen.getByRole("status")).toHaveTextContent("2025/10/08")
    fireEvent(chart, touch("pointercancel", 360))
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
  })

  it("キーボードで日付を選択でき、文字数は縮尺を戻した実数で表示する", () => {
    render(
      <NumbersTrendChart
        trend={{
          ...trend,
          points: [{ date: "2025-10-05", totalArticles: 1000 / 7, totalChars: 600000 / 7 }, trend.points[3]],
        }}
      />,
    )
    const chart = screen.getByRole("img")
    fireEvent.keyDown(chart, { key: "Home" })
    expect(within(screen.getByRole("status")).getByText("85,714.29 字")).toBeInTheDocument()
    expect(within(screen.getByRole("status")).getByText("142.86 本")).toBeInTheDocument()
    fireEvent.keyDown(chart, { key: "ArrowRight" })
    expect(screen.getByRole("status")).toHaveTextContent("2025/10/08")
    fireEvent.keyDown(chart, { key: "ArrowLeft" })
    expect(screen.getByRole("status")).toHaveTextContent("2025-10-05")
    fireEvent.keyDown(chart, { key: "End" })
    expect(screen.getByRole("status")).toHaveTextContent("2025/10/08")
    fireEvent.keyDown(chart, { key: "Escape" })
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
  })

  it("選択した日付で値がない系列は線の丸印を描かず、ツールチップに欠損を表示する", () => {
    render(
      <NumbersTrendChart
        trend={{
          ...trend,
          points: [{ ...trend.points[0], totalChars: null }, ...trend.points.slice(1)],
        }}
      />,
    )
    const chart = screen.getByRole("img")
    fireEvent.keyDown(chart, { key: "Home" })

    expect(chart.querySelectorAll("circle")).toHaveLength(1)
    expect(screen.getByRole("status")).toHaveTextContent("総記事数1 本")
    expect(screen.getByRole("status")).toHaveTextContent("総文字数— 字")
  })

  it("推移データがなければ何も表示しない", () => {
    const { container } = render(<NumbersTrendChart trend={{ series: [], points: [] }} />)

    expect(container).toBeEmptyDOMElement()
  })
  it("1点だけの推移を日付ラベル1つで表示する", () => {
    render(<NumbersTrendChart trend={{ ...trend, points: [trend.points[0]] }} />)
    expect(screen.getByText("'25/10/05")).toBeInTheDocument()
    expect(screen.getAllByTestId("trend-date-grid-line")).toHaveLength(1)
    expect(screen.getByTestId("trend-line-totalArticles")).toHaveAttribute("d", "M 2 18")
    fireEvent.keyDown(screen.getByRole("img"), { key: "Home" })
    expect(screen.getByRole("status")).toHaveTextContent("1 本")
    expect(screen.getByRole("status")).toHaveTextContent("3 字")
  })

  it("無効値とゼロだけの系列に壊れたSVGパスを生成しない", () => {
    render(
      <NumbersTrendChart
        trend={{
          ...trend,
          points: [
            { date: "2025-10-05", totalArticles: NaN, totalChars: Infinity },
            { date: "2025-10-06", totalArticles: 0, totalChars: 0 },
          ],
        }}
      />,
    )
    expect(screen.queryByTestId("trend-line-totalArticles")).not.toBeInTheDocument()
    expect(screen.queryByTestId("trend-line-totalChars")).not.toBeInTheDocument()
    expect(screen.getByText("総記事数")).toBeInTheDocument()
  })
})

it("データが短くなった後も有効な日付を表示し、矢印キーで選択できる", () => {
  const { rerender } = render(<NumbersTrendChart trend={trend} />)
  fireEvent.keyDown(screen.getByRole("img"), { key: "End" })
  rerender(
    <ThemeProvider theme={theme}>
      <NumbersTrendChart trend={{ ...trend, points: trend.points.slice(0, 2) }} />
    </ThemeProvider>,
  )
  expect(screen.getByRole("status")).toHaveTextContent("2025/10/06")
  fireEvent.keyDown(screen.getByRole("img"), { key: "ArrowLeft" })
  expect(screen.getByRole("status")).toHaveTextContent("2025/10/05")
  fireEvent.keyDown(screen.getByRole("img"), { key: "Escape" })
  expect(screen.queryByRole("status")).not.toBeInTheDocument()
})

it("フォーカスで最新日を案内し、フォーカスを離すと選択を閉じる", () => {
  render(<NumbersTrendChart trend={trend} />)
  const chart = screen.getByRole("img")
  const originalMatches = chart.matches.bind(chart)
  const focusVisible = vi
    .spyOn(chart, "matches")
    .mockImplementation((selector) => (selector === ":focus-visible" ? true : originalMatches(selector)))
  try {
    act(() => chart.focus())
    expect(document.activeElement).toBe(chart)
    expect(screen.getByRole("status")).toHaveTextContent("2025/10/08")
    act(() => chart.blur())
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
  } finally {
    focusVisible.mockRestore()
  }
})

it("幅を測れない間のポインター移動は既存のキーボード選択を変更しない", () => {
  render(<NumbersTrendChart trend={trend} />)
  const chart = screen.getByRole("img")
  chart.getBoundingClientRect = () => ({ left: 0, width: 0 })
  fireEvent.keyDown(chart, { key: "Home" })
  fireEvent(chart, new MouseEvent("pointermove", { bubbles: true, clientX: 500 }))
  expect(screen.getByRole("status")).toHaveTextContent("2025/10/05")
})

it("操作対象外のキーを妨げず、選択した日付を保つ", () => {
  render(<NumbersTrendChart trend={trend} />)
  const chart = screen.getByRole("img")
  fireEvent.keyDown(chart, { key: "Home" })
  const event = new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true })
  fireEvent(chart, event)
  expect(event.defaultPrevented).toBe(false)
  expect(screen.getByRole("status")).toHaveTextContent("2025/10/05")
})
