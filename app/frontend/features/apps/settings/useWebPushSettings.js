import { useEffect, useState } from "react"
import { getWebPushState, subscribeToWebPush, unsubscribeFromWebPush } from "./webPush"

export default function useWebPushSettings({ loadOnMount }) {
  const [webPushState, setWebPushState] = useState({ supported: true, subscribed: false, permission: "default" })
  const [isUpdatingWebPush, setIsUpdatingWebPush] = useState(false)
  const [isLoadingWebPush, setIsLoadingWebPush] = useState(loadOnMount)
  const [webPushError, setWebPushError] = useState("")
  const [loadError, setLoadError] = useState("")
  const [loadAttempt, setLoadAttempt] = useState(0)

  useEffect(() => {
    if (!loadOnMount) return

    let active = true
    setIsLoadingWebPush(true)
    setLoadError("")
    const timeout = setTimeout(() => {
      active = false
      setLoadError("通知設定の取得に時間がかかっています。再試行してください。")
      setIsLoadingWebPush(false)
    }, 5000)
    getWebPushState()
      .then((state) => {
        if (active) setWebPushState(state)
      })
      .catch(() => {
        if (active) setLoadError("通知設定の取得に失敗しました")
      })
      .finally(() => {
        clearTimeout(timeout)
        if (active) setIsLoadingWebPush(false)
      })
    return () => {
      active = false
      clearTimeout(timeout)
    }
  }, [loadOnMount, loadAttempt])

  const updateWebPush = async (operation) => {
    setIsUpdatingWebPush(true)
    setWebPushError("")
    try {
      setWebPushState(await operation())
    } catch (_error) {
      setWebPushError("通知設定の更新に失敗しました")
    } finally {
      setIsUpdatingWebPush(false)
    }
  }

  return {
    state: webPushState,
    isSaving: isUpdatingWebPush || isLoadingWebPush,
    isLoading: isLoadingWebPush,
    canRetry: Boolean(loadError),
    errorMessage: loadError || webPushError,
    retry: () => setLoadAttempt((attempt) => attempt + 1),
    subscribe: () => updateWebPush(subscribeToWebPush),
    unsubscribe: () => updateWebPush(unsubscribeFromWebPush),
  }
}
