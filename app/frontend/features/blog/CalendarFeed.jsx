import Box from "@mui/material/Box"
import Button from "@mui/material/Button"
import MenuItem from "@mui/material/MenuItem"
import Select from "@mui/material/Select"
import Typography from "@mui/material/Typography"
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft"
import ChevronRightIcon from "@mui/icons-material/ChevronRight"
import useCalendarFeed from "./useCalendarFeed"
import EmptyStatus from "../../shared/components/EmptyStatus"
import ArticlesList from "./ArticlesList"

const articleDayDot = "#765ba3"

const monthLengths = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]

export default function CalendarFeed() {
  const { groups, selection, todayMonth, todayDay, failed, retry, changeMonth, selectDay } = useCalendarFeed()

  if (groups === null) {
    return (
      <Box sx={{ py: 2, textAlign: "center" }}>
        <Typography role="status" color="text.secondary">
          {failed ? "記事を読み込めませんでした。" : "記事を読み込んでいます…"}
        </Typography>
        {failed ? <Button onClick={retry}>再試行</Button> : null}
      </Box>
    )
  }
  if (!groups.length) return <EmptyStatus>記事がありません。</EmptyStatus>

  const { month, day: selectedDay } = selection
  const articlesByDay = new Map()
  for (const { monthDay, articles } of groups) {
    const [articleMonth, day] = monthDay.split("/").map(Number)
    if (articleMonth === month) articlesByDay.set(day, articles)
  }
  const selectedLabel = `${month}月${selectedDay}日`

  return (
    <Box>
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2 }}>
        <Button
          aria-label="前月"
          onClick={() => changeMonth(month === 1 ? 12 : month - 1)}
          sx={{ minWidth: 44, minHeight: 44 }}
        >
          <ChevronLeftIcon />
        </Button>
        <Select
          variant="standard"
          disableUnderline
          inputProps={{ "aria-label": "月" }}
          value={month}
          onChange={(event) => changeMonth(Number(event.target.value))}
          sx={{
            fontSize: "1.125rem",
            fontWeight: 700,
            "& .MuiSelect-select": { minHeight: 44, display: "flex", alignItems: "center", boxSizing: "border-box" },
          }}
        >
          {monthLengths.map((_, index) => (
            <MenuItem key={index + 1} value={index + 1}>
              {index + 1}月
            </MenuItem>
          ))}
        </Select>
        <Button
          aria-label="翌月"
          onClick={() => changeMonth(month === 12 ? 1 : month + 1)}
          sx={{ minWidth: 44, minHeight: 44 }}
        >
          <ChevronRightIcon />
        </Button>
      </Box>
      <Box
        aria-label={`${month}月の日付`}
        sx={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: { xs: 0.5, sm: 1 } }}
      >
        {Array.from({ length: monthLengths[month - 1] }, (_, index) => {
          const day = index + 1
          const count = articlesByDay.get(day)?.length ?? 0
          const selected = selectedDay === day
          const today = todayMonth === month && todayDay === day
          return (
            <CalendarDayButton
              key={day}
              month={month}
              day={day}
              count={count}
              selected={selected}
              today={today}
              onClick={() => selectDay(day)}
            />
          )
        })}
      </Box>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, mt: 2 }}>
        <Box
          component="span"
          aria-hidden="true"
          sx={{ width: 6, height: 6, borderRadius: "50%", bgcolor: articleDayDot }}
        />
        <Typography variant="body2" color="text.secondary">
          記事のある日
        </Typography>
      </Box>
      {selectedDay !== null ? (
        <Box component="section" aria-label={selectedLabel} sx={{ mt: 3 }}>
          <Typography component="h2" variant="h6" sx={{ mb: 2, fontWeight: 700 }}>
            {selectedLabel}
          </Typography>
          <ArticlesList articles={articlesByDay.get(selectedDay) ?? []} />
        </Box>
      ) : null}
    </Box>
  )
}

function CalendarDayButton({ month, day, count, selected, today, onClick }) {
  return (
    <Button
      disabled={!count}
      aria-label={`${month}月${day}日、記事${count}件`}
      aria-pressed={selected}
      aria-current={today ? "date" : undefined}
      onClick={onClick}
      sx={{
        minWidth: 0,
        minHeight: { xs: 44, sm: 48 },
        position: "relative",
        px: 0,
        borderRadius: 2,
        bgcolor: selected ? "#5c447d" : today ? "action.selected" : count ? "#f2eef8" : "transparent",
        color: selected ? "common.white" : "text.primary",
        "&.Mui-focusVisible": { outline: "2px solid", outlineColor: articleDayDot, outlineOffset: 2 },
        "&:hover": { bgcolor: selected ? "#4c386a" : "#ebe5f4" },
        "&.Mui-disabled": { color: "text.secondary" },
      }}
    >
      <Typography component="span" sx={{ fontWeight: count || today ? 700 : 400, transform: "translateY(-3px)" }}>
        {day}
      </Typography>
      {count > 0 && (
        <Box
          component="span"
          aria-hidden="true"
          sx={{
            position: "absolute",
            bottom: 3,
            display: "inline-flex",
            alignItems: "center",
            gap: 0.5,
            fontSize: "10px",
            lineHeight: "12px",
            color: selected ? "common.white" : articleDayDot,
          }}
        >
          <Box component="span" sx={{ width: 4, height: 4, borderRadius: "50%", bgcolor: "currentColor" }} />
          {count}件
        </Box>
      )}
    </Button>
  )
}
