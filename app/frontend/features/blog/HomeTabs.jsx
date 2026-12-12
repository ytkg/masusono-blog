import { Link } from "@inertiajs/react"
import Box from "@mui/material/Box"
import Typography from "@mui/material/Typography"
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
    renderContent: ({ articles }) => <LatestArticlesSection articles={articles} />,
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
    renderContent: ({ calendarArticle }) => <CalendarSection calendarArticle={calendarArticle} />,
  },
])

export const DEFAULT_HOME_TAB_ID = HOME_TABS[0].id

export function isHomeTabId(id) {
  return HOME_TABS.some((tab) => tab.id === id)
}

const sectionHeadingSx = { mb: 1, fontSize: "24px", fontWeight: 700, lineHeight: 1.25, letterSpacing: 0 }

function HomeSection({ title, titleId, headingComponent = "h2", children }) {
  return (
    <Box component="section" aria-labelledby={titleId}>
      <Typography id={titleId} component={headingComponent} variant="h6" sx={sectionHeadingSx}>
        {title}
      </Typography>
      {children}
    </Box>
  )
}

function LatestArticlesSection({ articles }) {
  return (
    <HomeSection title="最新記事" titleId="latest-title" headingComponent="h1">
      {articles.length > 0 && <ArticlesList articles={articles} />}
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
    </HomeSection>
  )
}

function CalendarSection({ calendarArticle }) {
  return (
    <HomeSection title="こよみ" titleId="calendar-title">
      <Typography color="text.secondary">日付をめくって、前に書いた記事へ。</Typography>
      <Box sx={{ mt: 1 }}>
        <CalendarFeed />
      </Box>
      {calendarArticle && (
        <Box component="section" aria-labelledby="last-year-title" sx={{ mt: 3 }}>
          <Typography id="last-year-title" component="h3" variant="h6" sx={{ mb: 1, fontWeight: 700 }}>
            去年の今日
          </Typography>
          <ArticlesList articles={[calendarArticle]} />
        </Box>
      )}
    </HomeSection>
  )
}
