import { createRef } from "react"
import { render, screen } from "@testing-library/react"
import { expect, it } from "vitest"
import LauncherZoomTransition from "./LauncherZoomTransition"

it("アニメーションの対象要素をオブジェクトrefに渡し、アンマウント時に解除する", () => {
  const outer = createRef()
  const inner = createRef()
  const { unmount } = render(
    <LauncherZoomTransition
      ref={outer}
      in={false}
      origin={{ top: 10, left: 5, width: 30, height: 30, borderRadius: 8 }}
    >
      <div ref={inner} data-testid="target">
        <div>内容</div>
      </div>
    </LauncherZoomTransition>,
  )
  expect(outer.current).toBe(screen.getByTestId("target"))
  expect(inner.current).toBe(outer.current)
  unmount()
  expect(outer.current).toBeNull()
  expect(inner.current).toBeNull()
})
