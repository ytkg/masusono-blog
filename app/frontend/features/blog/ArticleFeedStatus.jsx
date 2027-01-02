import Box from "@mui/material/Box"
import Button from "@mui/material/Button"
import Typography from "@mui/material/Typography"

export default function ArticleFeedStatus({ loadRef, failed, retry }) {
  return (
    <Box ref={loadRef} sx={{ py: 2, textAlign: "center" }}>
      <Typography role="status" color="text.secondary">
        {failed ? "記事を読み込めませんでした。" : "記事を読み込んでいます…"}
      </Typography>
      {failed ? <Button onClick={retry}>再試行</Button> : null}
    </Box>
  )
}
