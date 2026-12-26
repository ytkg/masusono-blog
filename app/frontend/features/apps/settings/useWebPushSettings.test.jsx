import { act, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { StrictMode } from "react"
import useWebPushSettings from "./useWebPushSettings"
import { getWebPushState } from "./webPush"

vi.mock("./webPush", () => ({
  getWebPushState: vi.fn(),
  subscribeToWebPush: vi.fn(),
  unsubscribeFromWebPush: vi.fn(),
}))

const registerLoadingTask = vi.fn()
const subscribed = { supported: true, subscribed: true, permission: "granted" }
const unsubscribed = { supported: true, subscribed: false, permission: "default" }

beforeEach(() => {
  vi.useFakeTimers()
  getWebPushState.mockReset()
})
afterEach(() => vi.useRealTimers())

describe("notification lookup lifetime", () => {
  it("does not block the dialog and stops waiting at five seconds", async () => {
    getWebPushState.mockReturnValue(new Promise(() => {}))
    const registerLoadingTask = vi.fn()
    const { result, unmount } = renderHook(() => useWebPushSettings({ loadOnMount: true, registerLoadingTask }))
    expect(registerLoadingTask).not.toHaveBeenCalled()
    expect(result.current.isLoading).toBe(true)
    await act(() => vi.advanceTimersByTimeAsync(4999))
    expect(result.current.canRetry).toBe(false)
    await act(() => vi.advanceTimersByTimeAsync(1))
    expect(result.current.isLoading).toBe(false)
    expect(result.current.errorMessage).toBe("通知設定の取得に時間がかかっています。再試行してください。")
    expect(result.current.canRetry).toBe(true)
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it.each(["success", "failure"])("ignores a timed-out lookup's late %s during retry", async (outcome) => {
    const old = Promise.withResolvers()
    const current = Promise.withResolvers()
    getWebPushState.mockReturnValueOnce(old.promise).mockReturnValueOnce(current.promise)
    const { result, unmount } = renderHook(() => useWebPushSettings({ loadOnMount: true, registerLoadingTask }))
    await act(() => vi.advanceTimersByTimeAsync(5000))
    act(() => result.current.retry())
    expect(result.current.isLoading).toBe(true)
    expect(result.current.errorMessage).toBe("")
    await act(async () => {
      if (outcome === "success") old.resolve(subscribed)
      else old.reject(new Error("old lookup failed"))
    })
    expect(result.current.state).toEqual(unsubscribed)
    expect(result.current.isLoading).toBe(true)
    await act(async () => current.resolve(unsubscribed))
    expect(result.current.canRetry).toBe(false)
    expect(result.current.isSaving).toBe(false)
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it("keeps the successful retry when the original lookup completes later", async () => {
    const old = Promise.withResolvers()
    getWebPushState.mockReturnValueOnce(old.promise).mockResolvedValueOnce(subscribed)
    const { result, unmount } = renderHook(() => useWebPushSettings({ loadOnMount: true, registerLoadingTask }))
    await act(() => vi.advanceTimersByTimeAsync(5000))
    await act(async () => result.current.retry())
    await act(async () => old.resolve(unsubscribed))
    expect(result.current.state).toEqual(subscribed)
    expect(result.current.errorMessage).toBe("")
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it.each([
    unsubscribed,
    { supported: false, subscribed: false, permission: "unsupported" },
    { supported: true, subscribed: false, permission: "denied" },
  ])("clears the timeout when lookup resolves: %j", async (state) => {
    getWebPushState.mockResolvedValue(state)
    const { result, unmount } = renderHook(() => useWebPushSettings({ loadOnMount: true, registerLoadingTask }))
    await act(async () => {})
    expect(vi.getTimerCount()).toBe(0)
    await act(() => vi.advanceTimersByTimeAsync(5000))
    expect(result.current.state).toEqual(state)
    expect(result.current.errorMessage).toBe("")
    unmount()
  })

  it("allows retry after failure and bounds that new attempt too", async () => {
    getWebPushState.mockRejectedValueOnce(new Error("offline")).mockReturnValueOnce(new Promise(() => {}))
    const { result, unmount } = renderHook(() => useWebPushSettings({ loadOnMount: true, registerLoadingTask }))
    await act(async () => {})
    expect(result.current.errorMessage).toBe("通知設定の取得に失敗しました")
    expect(result.current.canRetry).toBe(true)
    expect(vi.getTimerCount()).toBe(0)
    act(() => result.current.retry())
    await act(() => vi.advanceTimersByTimeAsync(5000))
    expect(result.current.canRetry).toBe(true)
    expect(result.current.isLoading).toBe(false)
    unmount()
  })

  it("cleans up the StrictMode attempt and invalidates pending work on unmount", async () => {
    const old = Promise.withResolvers()
    const current = Promise.withResolvers()
    getWebPushState.mockReturnValueOnce(old.promise).mockReturnValueOnce(current.promise)
    const { result, unmount } = renderHook(() => useWebPushSettings({ loadOnMount: true, registerLoadingTask }), {
      wrapper: StrictMode,
    })
    expect(vi.getTimerCount()).toBe(1)
    await act(async () => old.resolve(subscribed))
    expect(result.current.state).toEqual(unsubscribed)
    unmount()
    expect(vi.getTimerCount()).toBe(0)
    await act(async () => current.reject(new Error("after unmount")))
    expect(vi.getTimerCount()).toBe(0)
  })
})
