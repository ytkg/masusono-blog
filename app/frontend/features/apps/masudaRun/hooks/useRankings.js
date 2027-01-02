import useApiSWR from "@/shared/hooks/useApiSWR"
import { postJson } from "@/shared/lib/fetchJson"

const RANKINGS_ENDPOINT = "/api/app/masuda_run/rankings.json"

export default function useRankings(enabled, isPaused) {
  const { data, error, isLoading, mutate } = useApiSWR(RANKINGS_ENDPOINT, enabled, { isPaused })

  const submitRanking = async (score, userId) => {
    await postJson(RANKINGS_ENDPOINT, { score, userId })
    await mutate()
  }

  return {
    rankings: Array.isArray(data) ? data : null,
    rankingsLoading: isLoading,
    error,
    rankingsError: Boolean(error) || (data !== undefined && !Array.isArray(data)),
    refreshRankings: mutate,
    submitRanking,
  }
}
