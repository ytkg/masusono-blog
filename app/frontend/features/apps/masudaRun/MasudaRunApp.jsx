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
  const [started, setStarted] = useState(false)
  const [rankingsOpen, setRankingsOpen] = useState(false)
  const [enabled, setEnabled] = useState(false)
  // Pause during closing and resume before the explicit refresh when reopening.
  const openRef = useRef(false)
  const { rankings, rankingsLoading, error, rankingsError, refreshRankings, submitRanking } = useRankings(
    enabled,
    () => !openRef.current,
  )

  const loadRankings = async () => {
    openRef.current = true
    setStarted(false)
    setRankingsOpen(false)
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
      edgeToEdge
      title="増田RUN 2"
      buttonAriaLabel="増田RUN 2を開く"
      buttonIcon={<DirectionsRunIcon />}
      onOpen={loadRankings}
      onClose={() => {
        openRef.current = false
      }}
      titleAccessory={
        started && (
          <Button
            sx={{ display: "none", [landscape]: { display: "inline-flex", minHeight: 44 } }}
            startIcon={rankingsOpen ? <ArrowUpwardRounded /> : <LeaderboardRounded />}
            onClick={() => setRankingsOpen((open) => !open)}
          >
            {rankingsOpen ? "ゲームに戻る" : "ランキング"}
          </Button>
        )
      }
      titleSx={{ [landscape]: { fontSize: 18 } }}
      layoutSx={{ [landscape]: { pt: "env(safe-area-inset-top)" } }}
      contentSx={{ display: "flex", minHeight: 0, overflow: "hidden", [landscape]: { flexBasis: 0 } }}
    >
      <MasudaRunGame
        onStart={() => setStarted(true)}
        rankingsOpen={rankingsOpen}
        onRankingsChange={setRankingsOpen}
        rankings={rankings}
        rankingsLoading={rankingsLoading}
        rankingsFetchError={error}
        rankingsError={rankingsError}
        onScoreSubmit={handleScoreSubmit}
      />
    </AppsDialogLauncher>
  )
}
