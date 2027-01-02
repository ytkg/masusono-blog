import { useEffect, useRef, useState } from "react"

async function getJson(url, signal) {
  const response = await fetch(url, { signal: AbortSignal.any([signal, AbortSignal.timeout(60000)]) })
  if (!response.ok) {
    const error = new Error("読み込めませんでした")
    error.status = response.status
    throw error
  }
  return response.json()
}

const emptyState = { books: [], loading: false, error: false }

export default function useBookshelf() {
  const [state, setState] = useState(emptyState)
  const [selected, setSelected] = useState(null)
  const [cover, setCover] = useState(null)
  const session = useRef(null)
  const selectedIsbn = useRef(null)

  useEffect(() => () => session.current?.controller.abort(), [])

  const load = async (controller) => {
    setState({ books: [], loading: true, error: false })
    try {
      const data = await getJson("/api/app/bookshelf", controller.signal)
      if (!controller.signal.aborted)
        setState({
          ...data,
          books: data.books.map((book) => ({
            ...book,
            author: book.author
              .replace(/[,，]\s*\d{4}\s*[-–－](?:\s*\d{4})?(?=$|[\s/／・,，])/g, "")
              .replace(/([\p{L}\p{M}])\s*[,，/／]\s*(?=[\p{L}\p{M}])/gu, "$1 ")
              .trim(),
          })),
          loading: false,
          error: false,
        })
    } catch {
      if (!controller.signal.aborted) setState({ books: [], loading: false, error: true })
    }
  }

  const open = () => {
    session.current?.controller.abort()
    session.current = {
      controller: new AbortController(),
      covers: new Map(),
      coverRateLimited: false,
      coverQueue: Promise.resolve(),
    }
    setSelected(null)
    selectedIsbn.current = null
    setCover(null)
    return load(session.current.controller)
  }

  const close = () => {
    session.current?.controller.abort()
    session.current?.covers.clear()
    selectedIsbn.current = null
    setSelected(null)
    setCover(null)
    setState(emptyState)
  }

  const select = async (book) => {
    setSelected(book)
    selectedIsbn.current = book.isbn
    setCover(null)
    const current = session.current
    const { controller, covers } = current
    if (current.coverRateLimited && !covers.has(book.isbn)) return
    if (!covers.has(book.isbn)) {
      const pendingCover = current.coverQueue
        .then(() => {
          if (controller.signal.aborted || current.coverRateLimited) return { cover: null }
          return getJson(`/api/app/bookshelf/${book.isbn}/cover`, controller.signal)
        })
        .then((data) => data.cover)
        .catch((error) => {
          if (!controller.signal.aborted && [429, 503].includes(error.status)) current.coverRateLimited = true
          return null
        })
      covers.set(book.isbn, pendingCover)
      current.coverQueue = pendingCover
    }
    const result = await covers.get(book.isbn)
    if (!controller.signal.aborted && selectedIsbn.current === book.isbn) setCover(result)
  }

  const dismiss = () => {
    selectedIsbn.current = null
    setSelected(null)
  }

  const retry = () => load(session.current.controller)

  const discardCover = () => {
    session.current.covers.set(selected.isbn, Promise.resolve(null))
    setCover(null)
  }

  return { state, selected, cover, open, close, select, dismiss, retry, discardCover }
}
