import { renderHook, waitFor } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import { SWRConfig } from "swr"
import useApiSWR from "./useApiSWR"

afterEach(() => vi.unstubAllGlobals())

function wrapper({ children }) {
  return <SWRConfig value={{ provider: () => new Map() }}>{children}</SWRConfig>
}

it("有効になるまで取得せず、有効になったらJSONデータを返す", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => ({ count: 42 }) }))
  const { result, rerender } = renderHook(({ enabled }) => useApiSWR("/api/example.json", enabled), {
    initialProps: { enabled: false },
    wrapper,
  })

  expect(result.current.data).toBeUndefined()
  expect(result.current.isLoading).toBe(false)
  expect(fetch).not.toHaveBeenCalled()

  rerender({ enabled: true })

  await waitFor(() => expect(result.current.data).toEqual({ count: 42 }))
  expect(fetch).toHaveBeenCalledExactlyOnceWith("/api/example.json", { cache: "no-store" })
})

it("渡されたSWRオプションで取得の開始を制御できる", () => {
  vi.stubGlobal("fetch", vi.fn())
  const { result } = renderHook(() => useApiSWR("/api/example.json", true, { revalidateOnMount: false }), { wrapper })

  expect(result.current.isLoading).toBe(false)
  expect(fetch).not.toHaveBeenCalled()
})
