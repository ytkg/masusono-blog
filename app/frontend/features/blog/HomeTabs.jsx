import { Link } from "@inertiajs/react"
import Box from "@mui/material/Box"
import Typography from "@mui/material/Typography"
import Button from "@mui/material/Button"
import ArrowForwardIcon from "@mui/icons-material/ArrowForward"
import ArticlesList from "./ArticlesList"
import CalendarFeed from "./CalendarFeed"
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
    renderContent: ({ editorial }) => <EditorialSection editorial={editorial} />,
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

function EditorialSection({ editorial }) {
  if (!editorial?.articles?.length) {
    return <Typography color="text.secondary">よりぬきの記事はありません。</Typography>
  }

  return (
    <Box component="section" aria-labelledby="editorial-title" sx={{ overflowWrap: "anywhere" }}>
      <Typography
        id="editorial-title"
        component="h1"
        variant="h6"
        sx={{ mb: 1, fontSize: "24px", fontWeight: 700, lineHeight: 1.25 }}
      >
        今週のよりぬき
      </Typography>
      <Box sx={{ bgcolor: "#f3f0e9", borderRadius: 2, p: { xs: 2, sm: 2.5 } }}>
        <Typography variant="body2" color="text.secondary">
          テーマ
        </Typography>
        <Typography component="h2" variant="h6" sx={{ mt: 0.5, fontWeight: 700, lineHeight: 1.25 }}>
          {editorial.theme}
        </Typography>
        <Typography sx={{ mt: 1 }}>{editorial.introduction}</Typography>
      </Box>
      <Box sx={{ mt: 2 }}>
        <ArticlesList articles={editorial.articles} />
      </Box>
    </Box>
  )
}
