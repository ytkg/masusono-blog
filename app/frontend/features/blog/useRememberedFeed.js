import { useCallback, useEffect, useRef, useState } from "react"
import useImmediateRemember from "@/shared/hooks/useImmediateRemember"

export default function useRememberedFeed(key, load) {
  const { state: data, commit } = useImmediateRemember(null, key)
  const loadRef = useRef(null)
  const [requested, setRequested] = useState(false)
  const canObserve = typeof window !== "undefined" && Boolean(window.IntersectionObserver)
  const [attempt, setAttempt] = useState(0)
  const [failed, setFailed] = useState(false)
  const retry = useCallback(() => {
    setFailed(false)
    setAttempt((value) => value + 1)
  }, [])

  useEffect(() => {
    if (data !== null || requested || !canObserve) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect()
          setRequested(true)
        }
      },
      { rootMargin: "160px 0px" },
    )
    observer.observe(loadRef.current)
    return () => observer.disconnect()
  }, [data, requested, canObserve])

  useEffect(() => {
    if (data !== null || (canObserve && !requested)) return
    const controller = new AbortController()
    load({ signal: controller.signal })
      .then((result) => {
        if (!controller.signal.aborted) commit(result)
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true)
      })
    return () => controller.abort()
  }, [data, commit, attempt, load, canObserve, requested])

  return { data, failed, retry, loadRef }
}
