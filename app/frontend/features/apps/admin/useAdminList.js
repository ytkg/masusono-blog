import { useCallback, useEffect, useReducer, useRef } from "react"
import { adminListReducer, initialAdminListState } from "./adminListReducer"
import { requestJson } from "../../../shared/lib/fetchJson"

export default function useAdminList({
  urlForPage,
  itemsKey,
  loadError,
  refreshKey,
  onUnauthorized,
  resetTotalCount = false,
}) {
  const [state, dispatch] = useReducer(adminListReducer, initialAdminListState)
  const { items, page, hasMore, nextToken, totalCount, loading, loadingMore, error } = state
  const controllerRef = useRef(null)
  const loadingMoreRef = useRef(false)

  const loadPage = useCallback(
    async (url, signal, append = false) => {
      try {
        const result = await requestJson(url, { signal })
        if (signal.aborted) return
        dispatch({ type: "loaded", items: result[itemsKey], result, append })
      } catch (failure) {
        if (signal.aborted) return
        if (failure.status === 401) onUnauthorized()
        else dispatch({ type: "failed", message: loadError })
      } finally {
        if (!signal.aborted) {
          if (append) loadingMoreRef.current = false
          dispatch({ type: append ? "moreFinished" : "initialFinished" })
        }
      }
    },
    [itemsKey, loadError, onUnauthorized],
  )

  useEffect(() => {
    const controller = new AbortController()
    controllerRef.current = controller
    loadingMoreRef.current = false
    dispatch({ type: "reset", resetTotalCount })
    void loadPage(urlForPage(1), controller.signal)
    return () => controller.abort()
  }, [loadPage, urlForPage, refreshKey, resetTotalCount])

  async function loadMore() {
    const controller = controllerRef.current
    if (loading || loadingMoreRef.current || !hasMore || !controller || controller.signal.aborted) return
    loadingMoreRef.current = true
    dispatch({ type: "moreStarted" })
    await loadPage(urlForPage(page + 1, nextToken), controller.signal, true)
  }

  return { items, totalCount, hasMore, loading, loadingMore, error, loadMore }
}
