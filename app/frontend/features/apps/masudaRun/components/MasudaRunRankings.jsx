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
  // Preserve the course height on short desktop windows while making room for a complete row.
  minHeight: 134,
  "& > p, & [role=status] p": { color: "#c0cfe1" },
  overflow: "hidden",
}
const titleSx = {
  mb: 1.5,
  display: "flex",
  alignItems: "center",
  gap: 1,
  fontSize: 18,
  fontWeight: 700,
  lineHeight: 1.4,
  "&::before": {
    content: '""',
    width: 4,
    height: 18,
    mx: 0.75,
    transform: "skewX(-18deg)",
    bgcolor: "var(--run-accent)",
    boxShadow: "6px 0 #caff1677",
  },
  "& em": { ml: "auto", color: "var(--run-accent)", font: "italic 800 13px Arial, sans-serif" },
}
const tableContainerSx = {
  flexGrow: 1,
  minHeight: 0,
  overflow: "auto",
  "&:focus-visible": { outline: "2px solid var(--run-accent)", outlineOffset: -2 },
}
const tableSx = {
  "& .MuiTableCell-root": {
    color: "white",
    borderColor: "#d6eaff1a",
    px: { xs: 0.75, sm: 2 },
  },
  "& .MuiTableCell-head": {
    whiteSpace: "nowrap",
    color: "#bfd1e6",
    bgcolor: "#10294b",
    fontSize: 12,
    lineHeight: "20px",
  },
  "& tr > :first-child": { width: { xs: 44, sm: "12%" } },
  "& tbody th, & tbody td": { height: 48, py: 1 },
  "& tbody td:first-of-type": { overflowWrap: "anywhere" },
  "& tbody td:last-of-type": {
    color: "#a5b8d2",
    fontSize: 12,
    whiteSpace: "nowrap",
    fontVariantNumeric: "tabular-nums",
  },
  "& tbody tr:hover": { bgcolor: "#ffffff0d" },
}
const scoreSx = { font: "italic 700 18px Arial, sans-serif", fontVariantNumeric: "tabular-nums" }
const ERROR_MESSAGES_BY_CODE = Object.freeze({
  upstream_timeout: "ランキング取得がタイムアウトしました。少し待ってから再度お試しください。",
  upstream_rate_limited: "ランキングへのアクセスが集中しています。少し待ってから再度お試しください。",
  upstream_connection_error: "ランキング取得に失敗しました。接続を確認して再度お試しください。",
})

const formatScore = (score) => Math.floor(score).toLocaleString("ja-JP")

export default function MasudaRunRankings({ rankingsRef, rankings, isLoading, hasError, error }) {
  const topRankings = rankings?.slice(0, TOP_RANKINGS_LIMIT) ?? []
  const errorMessage = getApiErrorDisplayMessage(error, "ランキングの取得に失敗しました。", ERROR_MESSAGES_BY_CODE)

  return (
    <Box ref={rankingsRef} sx={containerSx}>
      <Typography variant="subtitle1" sx={titleSx}>
        ランキング
        <em aria-hidden="true">TOP {TOP_RANKINGS_LIMIT}</em>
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
          <Table stickyHeader sx={tableSx} size="small" aria-label="増田RUN 2ランキング">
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
                    <span className="run-rank" data-rank={ranking.rank}>
                      {ranking.rank}
                    </span>
                  </TableCell>
                  <TableCell>{ranking.name}</TableCell>
                  <TableCell align="right" sx={scoreSx}>
                    {formatScore(ranking.score)}
                  </TableCell>
                  <TableCell align="right">{ranking.rankedAt}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      ) : null}
    </Box>
  )
}
