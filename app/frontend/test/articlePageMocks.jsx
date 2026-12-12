import { afterEach, vi } from "vitest"
import { requestJson } from "@/shared/lib/fetchJson"

vi.mock("@/shared/lib/fetchJson", () => ({ requestJson: vi.fn() }))

const rememberedStates = vi.hoisted(() => new Map())

export { rememberedStates }

vi.mock("@inertiajs/react", async (importOriginal) => {
  const React = await import("react")

  return {
    ...(await importOriginal()),
    router: { remember: vi.fn(), on: vi.fn(() => () => {}) },
    useRemember: (initialState, key) => {
      const [state, setState] = React.useState(() => rememberedStates.get(key) ?? initialState)
      const setRememberedState = React.useCallback(
        (nextState) => {
          setState((currentState) => {
            const resolvedState = typeof nextState === "function" ? nextState(currentState) : nextState
            rememberedStates.set(key, resolvedState)
            return resolvedState
          })
        },
        [key],
      )

      return [state, setRememberedState]
    },
  }
})

vi.mock("../shared/components/SeoHead", () => ({
  default: () => <div>seo</div>,
}))

vi.mock("../features/blog/ArticlesList", () => ({
  default: ({ articles, emptyMessage }) => (
    <div data-testid="articles-list">
      <a href="/articles/article-1" onClick={(event) => event.preventDefault()}>
        記事へ
      </a>
      <a href="/authors/author-1" onClick={(event) => event.preventDefault()}>
        著者へ
      </a>
      {articles.map(
        ({ id, title }) =>
          title && (
            <a key={id} href={`/articles/${id}`}>
              {title}
            </a>
          ),
      )}
      articles:{articles.length}
      {emptyMessage ? ` empty:${emptyMessage}` : null}
    </div>
  ),
}))

afterEach(() => {
  rememberedStates.clear()
  window.sessionStorage.clear()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  requestJson.mockReset()
})
