import { useCallback, useRef, useState } from "react"
import Button from "@mui/material/Button"
import LeaderboardRounded from "@mui/icons-material/LeaderboardRounded"
import ArrowUpwardRounded from "@mui/icons-material/ArrowUpwardRounded"
import DirectionsRunIcon from "@mui/icons-material/DirectionsRun"
import AppsDialogLauncher from "../shared/AppsDialogLauncher"
import { landscape } from "./components/layout"
import MasudaRunGame from "./components/MasudaRunGame"
import useRankings from "./hooks/useRankings"
import { getUserIdFromCookie } from "@/shared/lib/userId"

export default function MasudaRunApp() {
  const containerRef = useRef(null)
  const detailsRef = useRef(null)
  const [scrolled, setScrolled] = useState(false)
  const [enabled, setEnabled] = useState(false)
  const { rankings, rankingsLoading, error, rankingsError, refreshRankings, submitRanking } = useRankings(enabled)

  const loadRankings = async () => {
    setScrolled(false)
    if (!enabled) {
      setEnabled(true)
      return
    }

    await refreshRankings()
  }

  const handleScoreSubmit = useCallback(
    async (score) => {
      if (!enabled) return

      const userId = getUserIdFromCookie()
      if (!userId) return

      await submitRanking(score, userId)
    },
    [enabled, submitRanking],
  )

  return (
    <AppsDialogLauncher
      title="増田RUN 2"
      buttonAriaLabel="増田RUN 2を開く"
      buttonIcon={<DirectionsRunIcon />}
      onOpen={loadRankings}
      titleAccessory={
        <Button
          sx={{ display: "none", [landscape]: { display: "inline-flex", minHeight: 44 } }}
          startIcon={scrolled ? <ArrowUpwardRounded /> : <LeaderboardRounded />}
          onClick={() => {
            containerRef.current.scrollTop = scrolled ? 0 : detailsRef.current.offsetTop
          }}
        >
          {scrolled ? "ゲームに戻る" : "ランキング"}
        </Button>
      }
      titleSx={{ [landscape]: { fontSize: 18 } }}
      layoutSx={{
        [landscape]: {
          pt: "env(safe-area-inset-top)",
          pb: "max(8px, env(safe-area-inset-bottom))",
          gap: 1,
        },
      }}
      contentSx={{ display: "flex", minHeight: 0, overflow: "hidden", [landscape]: { flexBasis: 0 } }}
    >
      <MasudaRunGame
        containerRef={containerRef}
        detailsRef={detailsRef}
        onScroll={(event) => setScrolled(event.currentTarget.scrollTop > 0)}
        rankings={rankings}
        rankingsLoading={rankingsLoading}
        rankingsFetchError={error}
        rankingsError={rankingsError}
        onScoreSubmit={handleScoreSubmit}
      />
    </AppsDialogLauncher>
  )
}
