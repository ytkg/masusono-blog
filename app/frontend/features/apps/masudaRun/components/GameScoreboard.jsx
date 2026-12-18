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
  minHeight: { xs: 26, sm: 29 },
}

const scoreTextSx = {
  display: "flex",
  alignItems: "center",
  gap: 0.75,
  fontSize: { xs: 12, sm: 14 },
  [landscape]: { fontSize: 13 },
  fontWeight: 700,
  fontVariantNumeric: "tabular-nums",
  whiteSpace: "nowrap",
  "& strong": {
    font: "italic 900 clamp(18px, 5.9vw, 24px)/1 Arial, sans-serif",
    [landscape]: { fontSize: 21 },
  },
  "&:last-child strong": { color: "var(--run-accent)" },
  "& svg": {
    color: "var(--run-accent)",
    fontSize: 18,
    display: "none",
    "@media (min-width: 370px)": { display: "block" },
  },
}

const SCORE_PAD = 5

export default function GameScoreboard({ score, high }) {
  return (
    <Box sx={headerSx}>
      <Typography variant="body2" sx={scoreTextSx}>
        <FlagRounded />
        スコア <strong>{score.toString().padStart(SCORE_PAD, "0")}</strong>
      </Typography>
      <Typography variant="body2" sx={scoreTextSx}>
        <EmojiEventsRounded />
        ハイスコア <strong>{Math.max(high, score).toString().padStart(SCORE_PAD, "0")}</strong>
      </Typography>
    </Box>
  )
}
