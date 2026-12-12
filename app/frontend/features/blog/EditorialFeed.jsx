import Box from "@mui/material/Box"
import Button from "@mui/material/Button"
import Typography from "@mui/material/Typography"
import ArticlesList from "./ArticlesList"
import { fetchEditorialArticles } from "./feedRequests"
import useRememberedFeed from "./useRememberedFeed"

export default function EditorialFeed() {
  const { data: editorial, failed, retry } = useRememberedFeed("home-editorial-articles", fetchEditorialArticles)

  if (editorial === null) {
    return (
      <Box sx={{ py: 2, textAlign: "center" }}>
        <Typography role="status" color="text.secondary">
          {failed ? "記事を読み込めませんでした。" : "記事を読み込んでいます…"}
        </Typography>
        {failed && <Button onClick={retry}>再試行</Button>}
      </Box>
    )
  }
  if (editorial.articles.length === 0) {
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
