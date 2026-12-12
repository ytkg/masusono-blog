import { Link } from "@inertiajs/react"
import Button from "@mui/material/Button"
import ArrowForwardIcon from "@mui/icons-material/ArrowForward"
import ArticlesList from "./ArticlesList"
import CalendarFeed from "./CalendarFeed"
import EditorialFeed from "./EditorialFeed"
import AllSentenceFeed from "./AllSentenceFeed"

// Home-only features are registered here. Removing a tab is intentionally a
// one-entry change; Home itself only handles generic tab selection and history.
export const HOME_TABS = Object.freeze([
  {
    id: "feed",
    label: "新着",
    renderContent: ({ articles }) => <LatestArticles articles={articles} />,
  },
  {
    id: "editorial",
    label: "よりぬき",
    renderContent: () => <EditorialFeed />,
  },
  {
    id: "beginnings",
    label: "書き出し",
    renderContent: () => <AllSentenceFeed />,
  },
  {
    id: "calendar",
    label: "こよみ",
    renderContent: () => <CalendarFeed />,
  },
])

export const DEFAULT_HOME_TAB_ID = HOME_TABS[0].id

export function isHomeTabId(id) {
  return HOME_TABS.some((tab) => tab.id === id)
}

function LatestArticles({ articles }) {
  return (
    <>
      <ArticlesList articles={articles} />
      <Button
        component={Link}
        href="/articles"
        variant="outlined"
        fullWidth
        endIcon={<ArrowForwardIcon />}
        sx={{ mt: 2, minHeight: 44, borderColor: "divider", borderRadius: 2, fontWeight: 700 }}
      >
        すべての記事を見る
      </Button>
    </>
  )
}
