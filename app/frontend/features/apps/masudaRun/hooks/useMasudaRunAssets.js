import { useEffect, useRef } from "react"
import { prepareCoast } from "../lib/render"
import { loadImage } from "../../shared/loadImage"

const noop = () => {}

export const useMasudaRunAssets = (sources, registerLoadingTask = noop) => {
  const imagesRef = useRef({})
  useEffect(() => {
    const controller = new AbortController()
    for (const [key, src] of Object.entries(sources)) {
      const loaded = loadImage(src, { signal: controller.signal }).then((image) => {
        if (!controller.signal.aborted) imagesRef.current[key] = key === "coast" ? prepareCoast(image) : image
      }, noop)
      registerLoadingTask(loaded)
    }
    return () => {
      controller.abort()
      imagesRef.current = {}
    }
  }, [sources, registerLoadingTask])
  return imagesRef
}
