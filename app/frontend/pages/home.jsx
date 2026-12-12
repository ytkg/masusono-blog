import { Link } from "@inertiajs/react"
import { useEffect } from "react"
import ArrowForwardIcon from "@mui/icons-material/ArrowForward"
import Box from "@mui/material/Box"
import Button from "@mui/material/Button"
import Typography from "@mui/material/Typography"
import AllSentenceFeed from "../features/blog/AllSentenceFeed"
import ArticlesList from "../features/blog/ArticlesList"
import CalendarFeed from "../features/blog/CalendarFeed"
import EditorialPicks from "../features/blog/EditorialPicks"
import useArticleFeedScrollRestoration from "../features/blog/useArticleFeedScrollRestoration"
import useImmediateRemember from "@/shared/hooks/useImmediateRemember"
import { ensureUserIdCookie } from "@/shared/lib/userId"
import { PAGE_MAX_WIDTH } from "../layouts/pageLayout"
import PageContainer from "../shared/components/PageContainer"
import SeoHead from "../shared/components/SeoHead"

export default function Home({ articles = [], editorial }) {
  const { state, stateRef, commit } = useImmediateRemember({}, "home-articles")
  useArticleFeedScrollRestoration({ scrollY: state.scrollY, stateRef, commit })

  useEffect(() => {
    ensureUserIdCookie()
  }, [])

  return (
    <>
      <SeoHead
        title="ホーム"
        description="増田とその仲間たちが、日々の出来事や思ったことを気ままに綴る「増田とその他！」。日常のブログから、気軽に遊べるミニゲームまで。"
        canonicalPath="/"
      />
      <Box
        id="home"
        sx={{
          overflowWrap: "anywhere",
          "& > section + section": { borderTop: "1px solid", borderColor: "divider" },
          "& > section:first-of-type > div": { pt: 2 },
        }}
      >
        <HomeSection id="home-editorial" title="よりぬき" headingComponent="h1">
          <EditorialPicks editorial={editorial} />
        </HomeSection>
        <HomeSection id="home-latest" title="新着">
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
        </HomeSection>
        <HomeSection id="home-calendar" title="こよみ">
          <CalendarFeed />
        </HomeSection>
        <HomeSection id="home-beginnings" title="書き出し">
          <AllSentenceFeed />
        </HomeSection>
      </Box>
    </>
  )
}

function HomeSection({ id, title, headingComponent = "h2", children }) {
  return (
    <Box component="section" aria-labelledby={id}>
      <PageContainer component="div" sx={{ maxWidth: PAGE_MAX_WIDTH, mx: "auto", py: { xs: 2.5, sm: 3 } }}>
        <Typography id={id} component={headingComponent} variant="h5" sx={{ mb: 1.5, fontWeight: 700 }}>
          {title}
        </Typography>
        {children}
      </PageContainer>
    </Box>
  )
}
