import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { getUserIdFromCookie } from "@/shared/lib/userId"
import useRankings from "./hooks/useRankings"
import MasudaRunApp from "./MasudaRunApp"

vi.mock("@/shared/lib/userId", () => ({
  getUserIdFromCookie: vi.fn(),
}))

vi.mock("./hooks/useRankings", () => ({
  default: vi.fn(),
}))

vi.mock("../shared/AppsDialogLauncher", () => ({
  default: ({ title, titleAccessory, onOpen, onClose, children }) => (
    <div>
      <button onClick={() => void onOpen()}>{title}</button>
      <button onClick={onClose}>閉じる</button>
      {titleAccessory}
      {children}
    </div>
  ),
}))

vi.mock("./components/MasudaRunGame", () => ({
  default: ({ onScoreSubmit, rankings, onStart, rankingsOpen }) => (
    <div>
      <button onClick={onStart}>スタート</button>
      {rankingsOpen && <div>ランキング表示中</div>}
      <button onClick={() => void onScoreSubmit(1234)}>submit-score</button>
      <div>{`rankings:${rankings?.length ?? 0}`}</div>
    </div>
  ),
}))

describe("MasudaRunApp", () => {
  it("開いた時のみランキング取得を許可し、閉じている間は休止して再開時に更新する", async () => {
    const refreshRankings = vi.fn().mockResolvedValue(undefined)
    vi.mocked(useRankings).mockImplementation((enabled) => ({
      rankings: [],
      rankingsLoading: enabled,
      error: null,
      rankingsError: false,
      refreshRankings,
      submitRanking: vi.fn(),
    }))

    render(<MasudaRunApp />)

    expect(useRankings).toHaveBeenCalledWith(false, expect.any(Function))
    expect(useRankings.mock.lastCall[1]()).toBe(true)
    fireEvent.click(screen.getByRole("button", { name: "増田RUN 2" }))

    await waitFor(() => {
      expect(useRankings).toHaveBeenLastCalledWith(true, expect.any(Function))
      expect(useRankings.mock.lastCall[1]()).toBe(false)
    })

    fireEvent.click(screen.getByRole("button", { name: "閉じる" }))
    expect(useRankings.mock.lastCall[1]()).toBe(true)
    expect(refreshRankings).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole("button", { name: "増田RUN 2" }))

    await waitFor(() => {
      expect(useRankings.mock.lastCall[1]()).toBe(false)
      expect(refreshRankings).toHaveBeenCalledTimes(1)
    })
  })

  it("有効化後のみランキング送信し、cookie がなければ送らない", async () => {
    const submitRanking = vi.fn().mockResolvedValue(undefined)
    vi.mocked(useRankings).mockImplementation((enabled) => ({
      rankings: [{ rank: 1 }],
      rankingsLoading: false,
      error: null,
      rankingsError: false,
      refreshRankings: vi.fn(),
      submitRanking: enabled ? submitRanking : vi.fn(),
    }))
    vi.mocked(getUserIdFromCookie).mockReturnValue("cookie-user")

    const { rerender } = render(<MasudaRunApp />)
    fireEvent.click(screen.getByRole("button", { name: "submit-score" }))
    expect(submitRanking).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole("button", { name: "増田RUN 2" }))
    rerender(<MasudaRunApp />)
    fireEvent.click(screen.getByRole("button", { name: "submit-score" }))

    await waitFor(() => {
      expect(submitRanking).toHaveBeenCalledWith(1234, "cookie-user")
    })

    vi.mocked(getUserIdFromCookie).mockReturnValue(null)
    fireEvent.click(screen.getByRole("button", { name: "submit-score" }))
    expect(submitRanking).toHaveBeenCalledTimes(1)
  })
})

it("開始後はヘッダーからランキングを開き、ゲームに戻れる", () => {
  vi.mocked(useRankings).mockReturnValue({
    rankings: [],
    rankingsLoading: false,
    rankingsError: false,
    refreshRankings: vi.fn(),
    submitRanking: vi.fn(),
  })
  render(<MasudaRunApp />)
  fireEvent.click(screen.getByRole("button", { name: "増田RUN 2" }))
  expect(screen.queryByText("ランキング")).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole("button", { name: "スタート" }))
  fireEvent.click(screen.getByText("ランキング"))
  expect(screen.getByText("ランキング表示中")).toBeInTheDocument()
  fireEvent.click(screen.getByText("ゲームに戻る"))
  expect(screen.queryByText("ランキング表示中")).not.toBeInTheDocument()
})
