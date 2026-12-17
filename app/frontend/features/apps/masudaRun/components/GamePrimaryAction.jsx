import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded"
import ArrowUpwardRounded from "@mui/icons-material/ArrowUpwardRounded"
import ReplayRounded from "@mui/icons-material/ReplayRounded"
import Box from "@mui/material/Box"
import Button from "@mui/material/Button"

const BUTTON_LABELS = Object.freeze({
  ready: "スタート",
  playing: "ジャンプ",
  gameover: "リスタート",
})

export default function GamePrimaryAction({ state, restartCooling, onAction }) {
  const Icon = state === "playing" ? ArrowUpwardRounded : state === "gameover" ? ReplayRounded : ArrowForwardRounded
  return (
    <Box sx={{ width: "100%", flexShrink: 0 }}>
      <Button
        fullWidth
        variant="contained"
        color="primary"
        size="large"
        endIcon={<Icon />}
        disableElevation
        sx={{
          minHeight: 46,
          borderRadius: 2.5,
          bgcolor: "var(--run-accent)",
          color: "var(--run-ink)",
          fontWeight: 700,
          "&:hover": { bgcolor: "var(--run-accent)", filter: "brightness(.94)" },
        }}
        disableRipple
        disabled={restartCooling}
        onPointerDown={(e) => {
          if (e.button > 0) return
          e.preventDefault()
          onAction()
        }}
        onClick={(e) => {
          e.preventDefault()
          if (e.detail !== 0) return
          onAction()
        }}
      >
        {BUTTON_LABELS[state]}
      </Button>
    </Box>
  )
}
