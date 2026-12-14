import Box from "@mui/material/Box"
import Typography from "@mui/material/Typography"
import ArticlesList from "./ArticlesList"

export default function EditorialPicks({ editorial }) {
  if (!editorial?.articles?.length) {
    return <Typography color="text.secondary">よりぬきの記事はありません。</Typography>
  }

  const { theme, introduction, articles } = editorial

  return (
    <>
      <Box sx={{ bgcolor: "#f7f5f0", borderRadius: 2, p: { xs: 2, sm: 2.5 } }}>
        <Typography variant="body2" color="text.secondary">
          テーマ
        </Typography>
        <Typography component="h2" variant="body1" sx={{ mt: 0.5, fontWeight: 700, lineHeight: 1.25 }}>
          {theme}
        </Typography>
        <Typography variant="body2" sx={{ mt: 1, lineHeight: 1.5 }}>
          {introduction}
        </Typography>
      </Box>
      <Box sx={{ mt: 2 }}>
        <ArticlesList articles={articles} />
      </Box>
    </>
  )
}
