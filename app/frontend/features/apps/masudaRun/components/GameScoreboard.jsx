import { landscape, wideLandscape } from "./layout"
import FlagRounded from "@mui/icons-material/FlagRounded"
import EmojiEventsRounded from "@mui/icons-material/EmojiEventsRounded"
import Box from "@mui/material/Box"
import Typography from "@mui/material/Typography"

const headerSx = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  [landscape]: { flexWrap: "wrap", justifyContent: "space-around", columnGap: 1 },
  [wideLandscape]: { flexDirection: "column", gap: 1 },
  px: 0.5,
  pb: 0.25,
}

const scoreTextSx = {
  display: "flex",
  alignItems: "center",
  gap: 0.75,
  fontSize: { xs: 14, sm: 16 },
  [landscape]: { fontSize: 14 },
  fontWeight: 700,
  fontVariantNumeric: "tabular-nums",
  "& svg": { display: "none", "@media (min-width: 370px)": { display: "block" } },
}

const SCORE_PAD = 5

export default function GameScoreboard({ score, high }) {
  return (
    <Box sx={headerSx}>
      <Typography variant="body2" sx={scoreTextSx}>
        <FlagRounded fontSize="small" sx={{ color: "text.primary" }} />
        スコア {score.toString().padStart(SCORE_PAD, "0")}
      </Typography>
      <Typography variant="body2" sx={scoreTextSx}>
        <EmojiEventsRounded fontSize="small" sx={{ color: "text.primary" }} />
        ハイスコア {Math.max(high, score).toString().padStart(SCORE_PAD, "0")}
      </Typography>
    </Box>
  )
}
