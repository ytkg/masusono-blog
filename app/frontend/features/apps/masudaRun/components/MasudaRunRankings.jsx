import { landscape } from "./layout"
import EmptyStatus from "@/shared/components/EmptyStatus"
import StatusAlert from "@/shared/components/StatusAlert"
import LoadingStatus from "@/shared/components/LoadingStatus"
import Box from "@mui/material/Box"
import Typography from "@mui/material/Typography"
import Table from "@mui/material/Table"
import TableBody from "@mui/material/TableBody"
import TableCell from "@mui/material/TableCell"
import TableContainer from "@mui/material/TableContainer"
import TableHead from "@mui/material/TableHead"
import TableRow from "@mui/material/TableRow"
import { getApiErrorDisplayMessage } from "@/shared/lib/fetchJson"

const TOP_RANKINGS_LIMIT = 10
const containerSx = {
  [landscape]: { flex: "none" },
  pt: 1,
  display: "flex",
  flexDirection: "column",
  flex: "1 1 0",
  minHeight: 120,
  overflow: "hidden",
}
const titleSx = { mb: 1, fontWeight: 700, fontSize: 17 }
const tableContainerSx = { flexGrow: 1, minHeight: 0, overflow: "auto" }
const tableSx = {
  "& .MuiTableCell-root": { px: { xs: 1, sm: 2 } },
  "& .MuiTableCell-head": {
    whiteSpace: "nowrap",
    color: "text.secondary",
    bgcolor: "action.hover",
    fontSize: 12,
    fontWeight: 700,
  },
  "& tbody th, & tbody td:nth-of-type(2)": { fontWeight: 700, fontVariantNumeric: "tabular-nums" },
  "& tbody td:last-of-type": { color: "text.secondary", fontSize: 12 },
  "& tbody td, & tbody th": { py: 1.25 },
}
const monoSx = { fontVariantNumeric: "tabular-nums" }
const ERROR_MESSAGES_BY_CODE = Object.freeze({
  upstream_timeout: "ランキング取得がタイムアウトしました。少し待ってから再度お試しください。",
  upstream_rate_limited: "ランキングへのアクセスが集中しています。少し待ってから再度お試しください。",
  upstream_connection_error: "ランキング取得に失敗しました。接続を確認して再度お試しください。",
})

const formatScore = (score) => Math.floor(score).toLocaleString("ja-JP")

export default function MasudaRunRankings({ rankings, isLoading, hasError, error }) {
  const topRankings = rankings?.slice(0, TOP_RANKINGS_LIMIT) ?? []
  const errorMessage = getApiErrorDisplayMessage(error, "ランキングの取得に失敗しました。", ERROR_MESSAGES_BY_CODE)

  return (
    <Box sx={containerSx}>
      <Typography variant="subtitle1" sx={titleSx}>
        ランキング
      </Typography>
      {isLoading && topRankings.length === 0 ? <LoadingStatus>読み込み中...</LoadingStatus> : null}
      {hasError ? <StatusAlert>{errorMessage}</StatusAlert> : null}
      {!isLoading && !hasError && topRankings.length === 0 ? (
        <EmptyStatus>まだランキングがありません。</EmptyStatus>
      ) : null}
      {topRankings.length > 0 ? (
        <TableContainer
          tabIndex={0}
          role="region"
          aria-label="増田RUN 2ランキング（スクロールできます）"
          sx={tableContainerSx}
        >
          <Table sx={tableSx} size="small" aria-label="増田RUN 2ランキング">
            <TableHead>
              <TableRow>
                <TableCell scope="col" align="center">
                  順位
                </TableCell>
                <TableCell scope="col">ユーザー</TableCell>
                <TableCell scope="col" align="right">
                  スコア
                </TableCell>
                <TableCell scope="col" align="right">
                  日付
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {topRankings.map((ranking) => (
                <TableRow key={`${ranking.rank}-${ranking.userId}-${ranking.score}`} hover>
                  <TableCell component="th" scope="row" align="center">
                    {ranking.rank}
                  </TableCell>
                  <TableCell>{ranking.name}</TableCell>
                  <TableCell align="right" sx={monoSx}>
                    {formatScore(ranking.score)}
                  </TableCell>
                  <TableCell align="right" sx={monoSx}>
                    {ranking.rankedAt}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      ) : null}
    </Box>
  )
}
