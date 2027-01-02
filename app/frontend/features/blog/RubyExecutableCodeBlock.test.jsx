import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import RubyExecutableCodeBlock from "./RubyExecutableCodeBlock"
import { runRubyCode } from "./runRubyCode"

vi.mock("./runRubyCode", () => ({
  runRubyCode: vi.fn(),
}))

function rubyBlock(code) {
  return { code, languageKey: "ruby", languageLabel: "Ruby", prismLanguage: "ruby" }
}

describe("RubyExecutableCodeBlock", () => {
  it("通常コードブロック表示を保ったままRubyを実行する", async () => {
    vi.mocked(runRubyCode).mockResolvedValue({ stdout: "hello\nworld\n", stderr: "" })

    render(<RubyExecutableCodeBlock block={rubyBlock("puts :hello\nputs :world")} />)

    const pre = document.querySelector('[data-testid="ruby-code-runner"] pre')
    const shell = pre?.closest("[data-code-block-shell]")
    expect(pre?.querySelector('[data-code-language="Ruby"]')).toBeInTheDocument()
    expect(shell?.querySelectorAll(".react-syntax-highlighter-line-number")).toHaveLength(2)

    fireEvent.click(screen.getByRole("button", { name: "▶ 実行" }))

    await waitFor(() => {
      expect(runRubyCode).toHaveBeenCalledWith("puts :hello\nputs :world", { signal: expect.any(AbortSignal) })
    })
    expect(await screen.findByTestId("ruby-code-runner-output")).toHaveTextContent("hello world")
  })

  it("実行結果が長い場合に出力欄をスクロールできる", async () => {
    vi.mocked(runRubyCode).mockResolvedValue({ stdout: `${Array(100).fill("h").join("\n")}\n`, stderr: "" })

    render(<RubyExecutableCodeBlock block={rubyBlock("100.times { p :h }")} />)

    fireEvent.click(screen.getByRole("button", { name: "▶ 実行" }))

    const output = await screen.findByTestId("ruby-code-runner-output")
    const style = window.getComputedStyle(output)
    expect(style.maxHeight).toBe(`${8.5 * Number.parseFloat(style.fontSize)}px`)
    expect(output).toHaveStyle({ overflow: "auto" })
    expect(screen.getByRole("region", { name: "Ruby実行結果" })).toBe(output)
    expect(output).toHaveAttribute("tabindex", "0")
  })

  it("実行エラーを表示する", async () => {
    vi.mocked(runRubyCode).mockResolvedValue({ error: "boom", stdout: "", stderr: "" })

    render(<RubyExecutableCodeBlock block={rubyBlock("raise 'boom'")} />)

    fireEvent.click(screen.getByRole("button", { name: "▶ 実行" }))

    expect(await screen.findByRole("alert")).toBeInTheDocument()
    expect(screen.getByText("boom")).toBeInTheDocument()
  })

  it("省略された出力と案内を表示し、再実行で前の案内を消す", async () => {
    runRubyCode
      .mockResolvedValueOnce({ stdout: "retained", stderr: "warning", outputTruncated: true })
      .mockResolvedValueOnce({ stdout: "next", stderr: "" })
    render(<RubyExecutableCodeBlock block={rubyBlock("puts :a")} />)
    fireEvent.click(screen.getByRole("button", { name: "▶ 実行" }))
    expect(await screen.findByTestId("ruby-code-runner-output")).toHaveTextContent("retainedwarning")
    expect(screen.getByRole("alert")).toHaveTextContent("出力が64KiBを超えたため、続きは省略しました。")
    fireEvent.click(screen.getByRole("button", { name: "▶ 実行" }))
    expect(await screen.findByTestId("ruby-code-runner-output")).toHaveTextContent("next")
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
  })

  it("実行エラーと出力の省略を両方表示する", async () => {
    runRubyCode.mockResolvedValueOnce({ error: "failed", stdout: "", stderr: "trace", outputTruncated: true })
    render(<RubyExecutableCodeBlock block={rubyBlock("raise")} />)
    fireEvent.click(screen.getByRole("button", { name: "▶ 実行" }))
    expect(await screen.findByText("failed")).toBeInTheDocument()
    expect(screen.getByText("出力が64KiBを超えたため、続きは省略しました。")).toBeInTheDocument()
    expect(screen.queryByTestId("ruby-code-runner-output")).not.toBeInTheDocument()
  })

  it("表示を閉じたら実行を中止する", () => {
    vi.mocked(runRubyCode).mockReturnValue(new Promise(() => {}))
    const { unmount } = render(<RubyExecutableCodeBlock block={rubyBlock("loop {}")} />)
    fireEvent.click(screen.getByRole("button", { name: "▶ 実行" }))
    const options = vi.mocked(runRubyCode).mock.calls.at(-1)[1]
    unmount()
    expect(options?.signal.aborted).toBe(true)
  })

  it("実行済みコードが変わったら以前の出力を消す", async () => {
    vi.mocked(runRubyCode).mockResolvedValueOnce({ stdout: "old", stderr: "" })
    const { rerender } = render(<RubyExecutableCodeBlock block={rubyBlock("puts :old")} />)
    fireEvent.click(screen.getByRole("button", { name: "▶ 実行" }))
    expect(await screen.findByTestId("ruby-code-runner-output")).toHaveTextContent("old")
    rerender(<RubyExecutableCodeBlock block={rubyBlock("puts :new")} />)
    expect(screen.queryByTestId("ruby-code-runner-output")).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "▶ 実行" })).toBeEnabled()
  })

  it("コード変更で古い実行を中止し、遅い結果に上書きされず新しいコードを実行できる", async () => {
    let finishOldRun
    vi.mocked(runRubyCode).mockReturnValueOnce(
      new Promise((resolve) => {
        finishOldRun = resolve
      }),
    )
    const { rerender } = render(<RubyExecutableCodeBlock block={rubyBlock("loop {}")} />)
    fireEvent.click(screen.getByRole("button", { name: "▶ 実行" }))
    const oldOptions = vi.mocked(runRubyCode).mock.calls.at(-1)[1]
    rerender(<RubyExecutableCodeBlock block={rubyBlock("puts :new")} />)
    expect(oldOptions?.signal.aborted).toBe(true)
    expect(screen.getByRole("button", { name: "▶ 実行" })).toBeEnabled()

    vi.mocked(runRubyCode).mockResolvedValueOnce({ stdout: "new", stderr: "" })
    fireEvent.click(screen.getByRole("button", { name: "▶ 実行" }))
    expect(await screen.findByTestId("ruby-code-runner-output")).toHaveTextContent("new")
    await act(async () => {
      finishOldRun({ stdout: "old", stderr: "" })
    })
    expect(screen.getByTestId("ruby-code-runner-output")).toHaveTextContent("new")
  })
})

it("実行を停止して再実行でき、古い実行結果が混入しない", async () => {
  let finishOld
  runRubyCode.mockReturnValueOnce(
    new Promise((resolve) => {
      finishOld = resolve
    }),
  )
  render(<RubyExecutableCodeBlock block={rubyBlock("loop {}")} />)
  fireEvent.click(screen.getByRole("button", { name: "▶ 実行" }))
  const signal = runRubyCode.mock.calls.at(-1)[1].signal
  fireEvent.click(screen.getByRole("button", { name: "■ 停止" }))
  expect(signal.aborted).toBe(true)
  expect(screen.queryByRole("status")).not.toBeInTheDocument()
  runRubyCode.mockResolvedValueOnce({ stdout: "new", stderr: "" })
  fireEvent.click(screen.getByRole("button", { name: "▶ 実行" }))
  expect(await screen.findByTestId("ruby-code-runner-output")).toHaveTextContent("new")
  await act(async () => finishOld({ stdout: "old", stderr: "" }))
  expect(screen.getByTestId("ruby-code-runner-output")).toHaveTextContent("new")
})

it("実行が長引く場合に停止の案内が出て、停止すると消える", () => {
  vi.useFakeTimers()
  try {
    runRubyCode.mockReturnValueOnce(new Promise(() => {}))
    render(<RubyExecutableCodeBlock block={rubyBlock("loop {}")} />)
    fireEvent.click(screen.getByRole("button", { name: "▶ 実行" }))
    act(() => vi.advanceTimersByTime(2999))
    expect(screen.queryByText(/実行が長引いています/)).not.toBeInTheDocument()
    act(() => vi.advanceTimersByTime(1))
    expect(screen.getByRole("alert")).toHaveTextContent("実行が長引いています")
    fireEvent.click(screen.getByRole("button", { name: "■ 停止" }))
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
  } finally {
    vi.useRealTimers()
  }
})
