import { useReducer, useRef, useState } from "react"
import ArticleOutlinedIcon from "@mui/icons-material/ArticleOutlined"
import Box from "@mui/material/Box"
import Button from "@mui/material/Button"
import Stack from "@mui/material/Stack"
import Typography from "@mui/material/Typography"
import AppsDialogLauncher from "../shared/AppsDialogLauncher"
import { CHOICE_COUNT, drawQuestions, fetchOpeningQuiz, QUESTION_COUNT } from "./openingQuizData"

const title = "これって誰の書き出し？"
const actionSx = { minHeight: 44 }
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

function ArticleLink({ article, label = "記事を読む ↗" }) {
  return (
    <Button
      href={`/articles/${encodeURIComponent(article.id)}`}
      sx={{
        ...actionSx,
        maxWidth: "100%",
        overflowWrap: "anywhere",
        textDecoration: "underline",
        textUnderlineOffset: "0.2em",
        "&:hover": { textDecoration: "underline" },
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
      <Typography {...headingProps} ref={focusHeading}>
        第 {index + 1} 問 / {QUESTION_COUNT}
      </Typography>
      <Box
        component="blockquote"
        sx={{ m: 0, p: { xs: 3, sm: 5 }, bgcolor: "action.hover", border: 1, borderColor: "divider", borderRadius: 2 }}
      >
        <Typography sx={{ fontSize: "1.25rem", lineHeight: 1.9, overflowWrap: "anywhere" }}>
          {article.opening}
        </Typography>
      </Box>
      <Typography id="opening-quiz-prompt">誰が書いたと思う？</Typography>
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
              "&.Mui-focusVisible": { outline: "2px solid", outlineOffset: "2px" },
            }}
          >
            {name}
          </Button>
        ))}
      </Stack>
      <Box role="status" aria-atomic="true" sx={{ textAlign: "center" }}>
        {answered && (
          <>
            <Typography sx={{ fontWeight: 700 }}>
              {correct ? "正解" : "不正解"}。正解は {names.get(article.authorId)}
            </Typography>
            {!correct && <Typography>選んだ答えは {names.get(answer)}</Typography>}
            <Typography>記事「{article.title}」</Typography>
          </>
        )}
      </Box>
      {answered && (
        <Stack direction="row" useFlexGap sx={{ justifyContent: "center", flexWrap: "wrap", gap: 1 }}>
          <ArticleLink article={article} />
          <Button variant="contained" sx={actionSx} onClick={() => dispatch({ type: "advance", index })}>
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
      <Typography {...headingProps} variant="h5" ref={focusHeading}>
        {QUESTION_COUNT}問中 {correctCount}問正解
      </Typography>
      <Stack component="ol" spacing={1} sx={{ my: 0, pl: 3, width: "100%", maxWidth: 400 }}>
        {play.questions.map(({ article }) => (
          <Box component="li" key={article.id}>
            <Typography component="span" color="text.secondary">
              {names.get(article.authorId)}
            </Typography>
            <ArticleLink article={article} label={`${article.title} ↗`} />
          </Box>
        ))}
      </Stack>
      <Button variant="contained" sx={actionSx} onClick={onReplay}>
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

  return (
    <AppsDialogLauncher
      title={title}
      titleSx={{ "@media (max-width: 360px)": { fontSize: "1.25rem" } }}
      launcherLabel="書き出し"
      buttonAriaLabel={`${title}を開く`}
      buttonIcon={<ArticleOutlinedIcon />}
      onOpen={load}
      onClose={close}
    >
      <Box sx={{ maxWidth: 640, mx: "auto", pb: 2 }}>
        {failed ? (
          <Stack spacing={2} sx={{ alignItems: "flex-start" }}>
            <Typography role="alert">問題を読み込めませんでした。</Typography>
            <Button variant="outlined" sx={actionSx} onClick={load}>
              再試行
            </Button>
          </Stack>
        ) : !data ? (
          <Typography role="status">問題を読み込んでいます…</Typography>
        ) : data.articles.length < QUESTION_COUNT || data.authors.length < CHOICE_COUNT ? (
          <Typography role="status">公開中の出題対象が足りないため、クイズを開始できません。</Typography>
        ) : !play ? (
          <Stack spacing={2} sx={{ alignItems: "center", textAlign: "center" }}>
            <Typography>
              記事の書き出しから著者を当てよう。
              <br />全{QUESTION_COUNT}問です。
            </Typography>
            <Button variant="contained" sx={actionSx} onClick={start}>
              はじめる
            </Button>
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
