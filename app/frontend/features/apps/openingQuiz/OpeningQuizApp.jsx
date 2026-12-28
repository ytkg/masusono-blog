import { useEffect, useReducer, useRef, useState } from "react"
import ArticleOutlinedIcon from "@mui/icons-material/ArticleOutlined"
import Alert from "@mui/material/Alert"
import Box from "@mui/material/Box"
import Button from "@mui/material/Button"
import Stack from "@mui/material/Stack"
import Typography from "@mui/material/Typography"
import editorialDesk from "./editorial-desk.jpg"
import AppsDialogLauncher from "../shared/AppsDialogLauncher"
import { CHOICE_COUNT, drawQuestions, fetchOpeningQuiz, QUESTION_COUNT } from "./openingQuizData"

const title = "これって誰の書き出し？"
const ink = "#171d32"
const paper = "#f9efd8"
const gold = "#f1cd86"
const rule = "#707b94"
const muted = "#d2cad0"
const actionSx = {
  minHeight: 44,
  borderRadius: 2,
  px: 2,
  "&.Mui-focusVisible": { outline: `2px solid ${gold}`, outlineOffset: "2px" },
}
const primarySx = {
  ...actionSx,
  bgcolor: gold,
  color: ink,
  fontWeight: 700,
  "&:hover": { bgcolor: "#ffe0a3" },
}
const manuscriptSx = {
  bgcolor: paper,
  color: ink,
  border: "1px solid #debd83",
  borderRadius: 2,
  boxShadow: "0 8px 24px #0a10234d",
}
const serif = '"Yu Mincho", "Hiragino Mincho ProN", "Noto Serif CJK JP", serif'
const inspirationArticleId = "fo_tkdv5ujt"
const headingProps = { component: "h2", variant: "h6", tabIndex: -1, sx: { outline: "none" } }
const focusHeading = (element) => element?.focus()

function playReducer(state, action) {
  if (action.type === "start") return { questions: action.questions, index: 0, answers: [] }
  if (action.type === "reset") return null
  if (!state || action.index !== state.index || state.index === QUESTION_COUNT) return state

  const answered = state.answers.length > state.index
  if (action.type === "answer" && !answered) return { ...state, answers: [...state.answers, action.authorId] }
  if (action.type === "advance" && answered) return { ...state, index: state.index + 1 }
  return state
}

function ArticleLink({ articleId, label = "記事を読む ↗" }) {
  return (
    <Button
      href={`/articles/${encodeURIComponent(articleId)}`}
      sx={{
        ...actionSx,
        color: "inherit",
        maxWidth: "100%",
        overflowWrap: "anywhere",
        textDecoration: "underline",
        textUnderlineOffset: "0.2em",
        "&:hover": { textDecoration: "underline" },
        "&.Mui-focusVisible": { outline: "2px solid currentColor", outlineOffset: "2px" },
      }}
    >
      {label}
    </Button>
  )
}

function QuizRound({ question, index, answer, dispatch, names }) {
  const { article, choices } = question
  const answered = answer !== undefined
  const correct = answer === article.authorId

  return (
    <Stack spacing={2}>
      <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
        <Typography {...headingProps} ref={focusHeading} color={gold}>
          第 {index + 1} 問 / {QUESTION_COUNT}
        </Typography>
        <Stack direction="row" aria-hidden="true" useFlexGap spacing={0.75} sx={{ flex: 1, maxWidth: 156, ml: "auto" }}>
          {Array.from({ length: QUESTION_COUNT }, (_, step) => (
            <Box key={step} sx={{ height: 3, flex: 1, borderRadius: 1, bgcolor: step <= index ? gold : rule }} />
          ))}
        </Stack>
      </Stack>
      <Box
        component="blockquote"
        sx={{
          ...manuscriptSx,
          m: 0,
          px: { xs: 3, sm: 5 },
          py: { xs: 2.5, sm: 4 },
          borderTop: "4px solid #a85946",
          backgroundImage: "linear-gradient(105deg, #efd5a84d, transparent 55%)",
        }}
      >
        <Typography
          sx={{
            fontFamily: serif,
            fontSize: { xs: "1.2rem", sm: "1.45rem" },
            lineHeight: 1.85,
            overflowWrap: "anywhere",
          }}
        >
          {article.opening}
        </Typography>
      </Box>
      <Typography id="opening-quiz-prompt" color={muted}>
        誰が書いたと思う？
      </Typography>
      <Stack role="group" aria-labelledby="opening-quiz-prompt" spacing={1}>
        {choices.map(({ id, name }) => (
          <Button
            key={id}
            disableRipple
            variant={answer === id ? "contained" : "outlined"}
            aria-disabled={answered || undefined}
            tabIndex={answered && answer !== id ? -1 : undefined}
            onClick={() => dispatch({ type: "answer", index, authorId: id })}
            sx={{
              ...actionSx,
              overflowWrap: "anywhere",
              bgcolor: answer === id ? gold : "#252d47",
              color: answer === id ? ink : paper,
              borderColor: rule,
              "&:hover": { bgcolor: answer === id ? gold : "#303a56", borderColor: gold },
            }}
          >
            {name}
          </Button>
        ))}
      </Stack>
      <Box role="status" aria-atomic="true" sx={{ textAlign: "center" }}>
        {answered && (
          <Stack spacing={0.5} sx={{ ...manuscriptSx, alignItems: "center", p: 1.5, overflowWrap: "anywhere" }}>
            <Typography sx={{ fontWeight: 700 }}>
              <Box
                component="span"
                sx={{
                  mr: 0.75,
                  px: 0.75,
                  border: "1px solid currentColor",
                  borderRadius: 0.75,
                  color: correct ? "#38644e" : "#9c493b",
                }}
              >
                {correct ? "正解" : "不正解"}
              </Box>{" "}
              {correct ? names.get(article.authorId) : `正解は ${names.get(article.authorId)}`}
            </Typography>
            {!correct && <Typography variant="body2">選んだ答えは {names.get(answer)}</Typography>}
            <Typography variant="body2">記事「{article.title}」</Typography>
          </Stack>
        )}
      </Box>
      {answered && (
        <Stack direction="row" useFlexGap sx={{ justifyContent: "center", flexWrap: "wrap", gap: 1 }}>
          <ArticleLink articleId={article.id} />
          <Button variant="contained" sx={primarySx} onClick={() => dispatch({ type: "advance", index })}>
            {index + 1 === QUESTION_COUNT ? "結果を見る" : "次の問題 →"}
          </Button>
        </Stack>
      )}
    </Stack>
  )
}

function QuizResult({ play, names, onReplay }) {
  const correctCount = play.questions.filter(({ article }, index) => article.authorId === play.answers[index]).length
  return (
    <Stack spacing={2} sx={{ alignItems: "center" }}>
      <Typography {...headingProps} variant="h5" ref={focusHeading} color={gold}>
        {QUESTION_COUNT}問中 {correctCount}問正解
      </Typography>
      <Stack
        component="ol"
        spacing={1}
        sx={{ ...manuscriptSx, my: 0, pl: 5, pr: 2, py: 1.5, width: "100%", maxWidth: 480 }}
      >
        {play.questions.map(({ article }) => (
          <Box component="li" key={article.id}>
            <Typography component="span" color="inherit">
              {names.get(article.authorId)}
            </Typography>
            <ArticleLink articleId={article.id} label={`${article.title} ↗`} />
          </Box>
        ))}
      </Stack>
      <Button variant="contained" sx={primarySx} onClick={onReplay}>
        もう一度
      </Button>
    </Stack>
  )
}

export default function OpeningQuizApp() {
  const [data, setData] = useState(null)
  const [failed, setFailed] = useState(false)
  const [play, dispatch] = useReducer(playReducer, null)
  const request = useRef(null)

  useEffect(() => () => request.current?.abort(), [])

  const load = async () => {
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    setData(null)
    setFailed(false)
    try {
      const result = await fetchOpeningQuiz(controller.signal)
      if (!controller.signal.aborted) setData(result)
    } catch {
      if (!controller.signal.aborted) setFailed(true)
    }
  }

  const close = () => {
    request.current?.abort()
    dispatch({ type: "reset" })
  }

  const start = () => dispatch({ type: "start", questions: drawQuestions(data.articles, data.authors) })
  const names = new Map(data?.authors.map(({ id, name }) => [id, name]))
  const canPlay = data && data.articles.length >= QUESTION_COUNT && data.authors.length >= CHOICE_COUNT

  return (
    <AppsDialogLauncher
      edgeToEdge
      title={title}
      titleSx={{ "@media (max-width: 360px)": { fontSize: "1.25rem" } }}
      contentSx={
        canPlay
          ? {
              bgcolor: ink,
              color: paper,
              backgroundImage: "radial-gradient(ellipse at 50% 30%, #2a3651 0%, transparent 68%)",
            }
          : undefined
      }
      launcherLabel="書き出し"
      buttonAriaLabel={`${title}を開く`}
      buttonIcon={<ArticleOutlinedIcon />}
      onOpen={load}
      onClose={close}
    >
      <Box
        sx={{
          maxWidth: 672,
          mx: "auto",
          pt: 3,
          pl: "max(16px, env(safe-area-inset-left))",
          pr: "max(16px, env(safe-area-inset-right))",
          pb: "max(16px, env(safe-area-inset-bottom))",
        }}
      >
        {failed ? (
          <Alert severity="error" action={<Button onClick={load}>再試行</Button>}>
            問題を読み込めませんでした。
          </Alert>
        ) : !data ? (
          <Typography role="status">問題を読み込んでいます…</Typography>
        ) : !canPlay ? (
          <Typography role="status">公開中の出題対象が足りないため、クイズを開始できません。</Typography>
        ) : !play ? (
          <Stack spacing={2} sx={{ alignItems: "center", textAlign: "center" }}>
            <Box
              component="img"
              src={editorialDesk}
              alt=""
              sx={{
                display: "block",
                width: "100%",
                maxWidth: 500,
                aspectRatio: { xs: "16 / 10", sm: "2 / 1" },
                objectFit: "cover",
                borderRadius: 2,
                border: "1px solid #76654f",
                boxShadow: "0 12px 32px #070b1c55",
              }}
            />
            <Typography>
              記事の書き出しから著者を当てよう。
              <br />全{QUESTION_COUNT}問です。
            </Typography>
            <Button variant="contained" sx={primarySx} onClick={start}>
              はじめる
            </Button>
            <Box>
              <Typography variant="body2" color={muted}>
                このゲームのきっかけ
              </Typography>
              <ArticleLink articleId={inspirationArticleId} label="「書き出し」を読む ↗" />
            </Box>
          </Stack>
        ) : play.index === QUESTION_COUNT ? (
          <QuizResult play={play} names={names} onReplay={start} />
        ) : (
          <QuizRound
            key={play.index}
            question={play.questions[play.index]}
            index={play.index}
            answer={play.answers[play.index]}
            dispatch={dispatch}
            names={names}
          />
        )}
      </Box>
    </AppsDialogLauncher>
  )
}
