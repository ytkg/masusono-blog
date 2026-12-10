import { useEffect, useState } from "react"
import { getWebPushState, subscribeToWebPush, unsubscribeFromWebPush } from "./webPush"

export default function useWebPushSettings({ loadOnMount, registerLoadingTask }) {
  const [webPushState, setWebPushState] = useState({ supported: true, subscribed: false, permission: "default" })
  const [isUpdatingWebPush, setIsUpdatingWebPush] = useState(false)
  const [isLoadingWebPush, setIsLoadingWebPush] = useState(loadOnMount)
  const [webPushError, setWebPushError] = useState("")

  useEffect(() => {
    if (!loadOnMount) return

    let active = true
    const task = getWebPushState()
      .then((state) => {
        if (active) setWebPushState(state)
      })
      .catch(() => {
        if (active) setWebPushError("通知設定の取得に失敗しました")
      })
      .finally(() => {
        if (active) setIsLoadingWebPush(false)
      })
    registerLoadingTask(task)
    return () => {
      active = false
    }
  }, [loadOnMount, registerLoadingTask])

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
    errorMessage: webPushError,
    subscribe: () => updateWebPush(subscribeToWebPush),
    unsubscribe: () => updateWebPush(unsubscribeFromWebPush),
  }
}
