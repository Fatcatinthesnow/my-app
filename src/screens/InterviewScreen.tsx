import { useCallback, useEffect, useState } from 'react'
import {
  averageScore,
  buildClaudePrompt,
  CLAUDE_NEW_CHAT_URL,
  describeAnswerTime,
  describeInterviewTime,
  formatDuration,
  MAX_SCORE,
  parseVerdict,
  type Interview,
  type InterviewAnswer,
  type Verdict,
} from '../interview/interviews'
import { describeDelivery, PAUSE_SECONDS } from '../interview/pauses'
import {
  INTERVIEW_TYPE_LABELS,
  INTERVIEW_TYPES,
  pickQuestions,
  QUESTIONS_PER_INTERVIEW,
  type InterviewQuestion,
  type InterviewType,
} from '../interview/questions'
import { usePauseMeter } from '../interview/usePauseMeter'
import { dictationSupported, speak, stopSpeaking, useDictation } from '../interview/useSpeech'
import { loadInterviews, saveInterviews } from '../storage'

/** The time between two moments in milliseconds, as "45 s" or "1 min 5 s". */
function elapsed(from: number, to: number): string {
  return formatDuration(Math.max(0, Math.floor((to - from) / 1000)))
}

const TYPE_DESCRIPTIONS: Record<InterviewType, string> = {
  behavioral: 'Three “tell me about a time…” questions.',
  technical: 'Three probability, expected value, and market-making questions to solve out loud.',
  mixed: 'One behavioral question, then two technical ones, like a first round.',
}

interface InterviewInProgressProps {
  questions: InterviewQuestion[]
  onFinish: (answers: InterviewAnswer[]) => void
  onQuit: () => void
}

/** One question at a time: read aloud, answered by talking (or typing), timed from when it appears. */
function InterviewInProgress({ questions, onFinish, onQuit }: InterviewInProgressProps) {
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<InterviewAnswer[]>([])
  const [answerText, setAnswerText] = useState('')
  const [startedAt, setStartedAt] = useState(() => Date.now())
  const [now, setNow] = useState(() => Date.now())
  const [confirmingQuit, setConfirmingQuit] = useState(false)
  const [canDictate] = useState(dictationSupported)
  const appendPhrase = useCallback(
    (phrase: string) => setAnswerText((previous) => (previous.trim() ? `${previous.trimEnd()} ${phrase}` : phrase)),
    [],
  )
  const dictation = useDictation(appendPhrase)
  const { pausesSoFar, firstVoiceAt, start: startPauseMeter, stop: stopPauseMeter, takeDelivery } = usePauseMeter()

  const question = questions[index]
  const isLast = index === questions.length - 1
  const previousAnswer = answers.at(-1)

  // Pauses are timed only while the microphone is on for the answer.
  useEffect(() => {
    if (dictation.listening) {
      void startPauseMeter()
    } else {
      stopPauseMeter()
    }
  }, [dictation.listening, startPauseMeter, stopPauseMeter])

  useEffect(() => speak(question.prompt), [question])
  useEffect(() => stopSpeaking, [])
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(interval)
  }, [])

  function next() {
    // Keep the phrase still being heard, then drop the microphone so nothing spills into the next answer.
    const text = [answerText.trim(), dictation.hearing].filter(Boolean).join(' ')
    dictation.cancel()
    const answer: InterviewAnswer = {
      questionId: question.id,
      kind: question.kind,
      prompt: question.prompt,
      answer: text,
      seconds: Math.round((Date.now() - startedAt) / 1000),
      delivery: takeDelivery(startedAt),
    }
    if (isLast) {
      onFinish([...answers, answer])
      return
    }
    setAnswers([...answers, answer])
    setIndex(index + 1)
    setAnswerText('')
    setStartedAt(Date.now())
    setNow(Date.now())
  }

  return (
    <section className="card interview-live" aria-labelledby="interview-question-heading">
      <div className="card-header">
        <h2 id="interview-question-heading" className="card-title">
          Question {index + 1} of {questions.length} · {INTERVIEW_TYPE_LABELS[question.kind]}
        </h2>
        {/* Thinking runs until the microphone hears the first word; typed answers just get a total. */}
        <span className="interview-clock" aria-label="Time on this question">
          {firstVoiceAt !== null
            ? `Thinking ${elapsed(startedAt, firstVoiceAt)} · Speaking ${elapsed(firstVoiceAt, now)}`
            : canDictate
              ? `Thinking ${elapsed(startedAt, now)}`
              : elapsed(startedAt, now)}
        </span>
      </div>
      <p className="interview-question">{question.prompt}</p>
      {previousAnswer?.delivery && (
        <p className="hint interview-previous" role="status">
          Last answer ({describeAnswerTime(previousAnswer)}): {describeDelivery(previousAnswer.delivery)}.
        </p>
      )}

      <div className="interview-controls">
        {canDictate &&
          (dictation.listening ? (
            <button type="button" className="button button-stop" onClick={dictation.stop}>
              <span className="recording-dot" aria-hidden="true" />
              Stop talking
            </button>
          ) : (
            <button type="button" className="button button-primary" onClick={dictation.start}>
              Start talking
            </button>
          ))}
        <button type="button" className="button button-secondary" onClick={() => speak(question.prompt)}>
          Read question again
        </button>
      </div>
      {dictation.listening && (
        <p className="hint interview-pauses-live">
          Pauses over {PAUSE_SECONDS} s so far:{' '}
          {pausesSoFar.length === 0 ? 'none' : `${pausesSoFar.length} (longest ${Math.max(...pausesSoFar).toFixed(1)} s)`}
        </p>
      )}
      {!canDictate && <p className="hint">This browser can’t turn speech into text, so type your answer. Chrome can.</p>}
      {dictation.error && (
        <p className="field-error" role="alert">
          {dictation.error}
        </p>
      )}

      <label className="field interview-text">
        <span className="field-label">{canDictate ? 'Your answer (what you say appears here, and you can edit it)' : 'Your answer'}</span>
        <textarea rows={6} value={answerText} onChange={(event) => setAnswerText(event.target.value)} />
      </label>
      {dictation.hearing && (
        <p className="interview-hearing" aria-live="polite">
          {dictation.hearing}…
        </p>
      )}

      <div className="form-actions interview-actions">
        {confirmingQuit ? (
          <>
            <span className="hint interview-quit-prompt">Discard this interview?</span>
            <button type="button" className="button button-danger" onClick={onQuit}>
              Discard
            </button>
            <button type="button" className="button button-secondary" onClick={() => setConfirmingQuit(false)}>
              Keep going
            </button>
          </>
        ) : (
          <button type="button" className="button button-secondary" onClick={() => setConfirmingQuit(true)}>
            Quit
          </button>
        )}
        <button type="button" className="button button-primary" onClick={next}>
          {isLast ? 'Finish interview' : 'Next question'}
        </button>
      </div>
    </section>
  )
}

interface ScoringPanelProps {
  interview: Interview
  onScored: (verdict: Verdict) => void
  onLater: () => void
}

/** The round trip through claude.ai: copy the interview out, paste Claude's reply back in. */
function ScoringPanel({ interview, onScored, onLater }: ScoringPanelProps) {
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle')
  const [reply, setReply] = useState('')
  const [error, setError] = useState<string | null>(null)
  const prompt = buildClaudePrompt(interview)

  async function copyForClaude() {
    // Copied before the new tab opens, since the clipboard only works while this tab has focus.
    try {
      await navigator.clipboard.writeText(prompt)
      setCopyStatus('copied')
    } catch {
      setCopyStatus('failed')
    }
    window.open(CLAUDE_NEW_CHAT_URL, '_blank', 'noopener,noreferrer')
  }

  function save() {
    const result = parseVerdict(reply, interview.answers.length)
    if (result.ok) {
      onScored(result.verdict)
    } else {
      setError(result.error)
    }
  }

  return (
    <section className="card" aria-labelledby="interview-score-heading">
      <h2 id="interview-score-heading" className="card-title">
        Get scored by Claude
      </h2>
      {interview.answers.some((answer) => answer.delivery) && (
        <ul className="interview-deliveries" aria-label="Pauses in each answer">
          {interview.answers.map((answer, index) => (
            <li key={answer.questionId}>
              Answer {index + 1} ({describeAnswerTime(answer)}):{' '}
              {answer.delivery ? describeDelivery(answer.delivery) : 'typed, so pauses weren’t timed'}.
            </li>
          ))}
        </ul>
      )}
      <ol className="interview-steps">
        <li>
          <p>Copy the interview and paste it into a new chat on claude.ai.</p>
          <button type="button" className="button button-primary" onClick={copyForClaude}>
            Copy for Claude
          </button>
          {copyStatus === 'copied' && (
            <p className="hint" role="status">
              Copied. Paste it into the{' '}
              <a href={CLAUDE_NEW_CHAT_URL} target="_blank" rel="noreferrer">
                claude.ai
              </a>{' '}
              tab that just opened.
            </p>
          )}
          {copyStatus === 'failed' && (
            <>
              <p className="hint" role="status">
                Couldn’t copy automatically. Copy the text below and paste it into{' '}
                <a href={CLAUDE_NEW_CHAT_URL} target="_blank" rel="noreferrer">
                  claude.ai
                </a>
                .
              </p>
              <textarea
                className="interview-prompt"
                readOnly
                rows={6}
                value={prompt}
                aria-label="Interview for Claude"
                onFocus={(event) => event.target.select()}
              />
            </>
          )}
        </li>
        <li>
          <label className="field interview-text">
            <span className="field-label">Paste Claude’s whole reply</span>
            <textarea
              rows={5}
              value={reply}
              onChange={(event) => {
                setReply(event.target.value)
                setError(null)
              }}
            />
          </label>
          {error && (
            <p className="field-error" role="alert">
              {error}
            </p>
          )}
          <div className="form-actions">
            <button type="button" className="button button-secondary" onClick={onLater}>
              Score later
            </button>
            <button type="button" className="button button-primary" onClick={save}>
              Save scores
            </button>
          </div>
        </li>
      </ol>
    </section>
  )
}

interface InterviewRecordProps {
  interview: Interview
  open: boolean
  onToggle: (open: boolean) => void
  onScore: () => void
  onRemove: () => void
}

/** One past interview, folded to a single line until opened. */
function InterviewRecord({ interview, open, onToggle, onScore, onRemove }: InterviewRecordProps) {
  const [confirmingRemove, setConfirmingRemove] = useState(false)
  const { verdict } = interview
  const finishedOn = new Date(interview.finishedAt).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
  const title = `${INTERVIEW_TYPE_LABELS[interview.type]} interview`

  return (
    <li className="interview-record">
      <details open={open} onToggle={(event) => onToggle(event.currentTarget.open)}>
        <summary>
          <span className="interview-record-title">{title}</span>
          <span className="problem-date">{finishedOn}</span>
          <span className="problem-date">{describeInterviewTime(interview.answers)}</span>
          {verdict ? (
            <span className="interview-score">
              {averageScore(verdict).toFixed(1)} / {MAX_SCORE}
            </span>
          ) : (
            <span className="opportunity-tag">Not scored</span>
          )}
        </summary>
        <ol className="interview-transcript">
          {interview.answers.map((answer, index) => (
            <li key={answer.questionId}>
              <p className="interview-record-question">{answer.prompt}</p>
              <p className="problem-notes">
                {answer.answer || 'No answer.'} <span className="problem-date">({describeAnswerTime(answer)})</span>
              </p>
              {answer.delivery && <p className="interview-delivery">{describeDelivery(answer.delivery)}.</p>}
              {verdict && (
                <p className="interview-feedback">
                  <strong>
                    {verdict.scores[index].score} / {MAX_SCORE}.
                  </strong>{' '}
                  {verdict.scores[index].feedback}
                </p>
              )}
            </li>
          ))}
        </ol>
        {verdict?.summary && <p className="interview-summary">{verdict.summary}</p>}
        <div className="form-actions">
          {confirmingRemove ? (
            <>
              <button type="button" className="button button-danger" onClick={onRemove}>
                Remove
              </button>
              <button type="button" className="button button-secondary" onClick={() => setConfirmingRemove(false)}>
                Keep
              </button>
            </>
          ) : (
            <button
              type="button"
              className="button button-secondary"
              aria-label={`Remove ${title} from ${finishedOn}`}
              onClick={() => setConfirmingRemove(true)}
            >
              Remove
            </button>
          )}
        </div>
      </details>
      {!verdict && (
        <button type="button" className="button button-secondary interview-score-now" onClick={onScore}>
          Score with Claude
        </button>
      )}
    </li>
  )
}

type Stage =
  | { kind: 'setup' }
  | { kind: 'answering'; type: InterviewType; questions: InterviewQuestion[] }
  | { kind: 'scoring'; interviewId: string }

/** Career → Interview: a spoken mock interview, scored by pasting it into claude.ai. */
export function InterviewScreen() {
  const [interviews, setInterviews] = useState(loadInterviews)
  const [type, setType] = useState<InterviewType>('mixed')
  const [stage, setStage] = useState<Stage>({ kind: 'setup' })
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [openIds, setOpenIds] = useState<ReadonlySet<string>>(new Set())
  const [canDictate] = useState(dictationSupported)

  useEffect(() => saveInterviews(interviews), [interviews])

  function start() {
    const askedIds = new Set(interviews.flatMap((interview) => interview.answers.map((answer) => answer.questionId)))
    setStage({ kind: 'answering', type, questions: pickQuestions(type, askedIds) })
    setStatusMessage(null)
  }

  function finish(interviewType: InterviewType, answers: InterviewAnswer[]) {
    // Saved before scoring, so leaving now doesn't lose it; it can be scored later from the list.
    const interview: Interview = { id: crypto.randomUUID(), type: interviewType, finishedAt: Date.now(), answers, verdict: null }
    setInterviews((previous) => [interview, ...previous])
    setStage({ kind: 'scoring', interviewId: interview.id })
  }

  function score(id: string, verdict: Verdict) {
    setInterviews((previous) => previous.map((interview) => (interview.id === id ? { ...interview, verdict } : interview)))
    setStage({ kind: 'setup' })
    setOpenIds(new Set([id]))
    setStatusMessage(`Scores saved: ${averageScore(verdict).toFixed(1)} / ${MAX_SCORE} on average. Claude’s feedback is below.`)
  }

  function scoreLater() {
    setStage({ kind: 'setup' })
    setStatusMessage('Saved without scores. Use “Score with Claude” below when you’re ready.')
  }

  function remove(id: string) {
    setInterviews((previous) => previous.filter((interview) => interview.id !== id))
    setStatusMessage('Interview removed.')
  }

  if (stage.kind === 'answering') {
    return (
      <div className="interview">
        <InterviewInProgress
          questions={stage.questions}
          onFinish={(answers) => finish(stage.type, answers)}
          onQuit={() => setStage({ kind: 'setup' })}
        />
      </div>
    )
  }

  const scoring = stage.kind === 'scoring' ? interviews.find((interview) => interview.id === stage.interviewId) : undefined
  if (scoring) {
    return (
      <div className="interview">
        <ScoringPanel interview={scoring} onScored={(verdict) => score(scoring.id, verdict)} onLater={scoreLater} />
      </div>
    )
  }

  const newestFirst = [...interviews].sort((a, b) => b.finishedAt - a.finishedAt)

  return (
    <div className="interview">
      <section className="card" aria-labelledby="interview-heading">
        <h2 id="interview-heading" className="card-title">
          Mock interview
        </h2>
        <p className="interview-intro">
          Solaris asks {QUESTIONS_PER_INTERVIEW} questions out loud, and you answer by {canDictate ? 'talking' : 'typing'}.
          Afterward, paste the interview into claude.ai and Claude scores each answer from 1 to {MAX_SCORE}, free with your
          Claude account.
        </p>
        <div className="interview-setup">
          <div className="segmented" role="group" aria-label="Interview type">
            {INTERVIEW_TYPES.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={type === option}
                className={type === option ? 'segment active' : 'segment'}
                onClick={() => setType(option)}
              >
                {INTERVIEW_TYPE_LABELS[option]}
              </button>
            ))}
          </div>
          <button type="button" className="button button-primary" onClick={start}>
            Start interview
          </button>
        </div>
        <p className="hint">{TYPE_DESCRIPTIONS[type]}</p>
        {statusMessage && (
          <p className="hint" role="status">
            {statusMessage}
          </p>
        )}
      </section>

      <section className="card" aria-labelledby="interview-history-heading">
        <div className="card-header">
          <h2 id="interview-history-heading" className="card-title">
            Past interviews
          </h2>
          {openIds.size > 0 && (
            <button type="button" className="button button-secondary" onClick={() => setOpenIds(new Set())}>
              Fold all
            </button>
          )}
        </div>
        {newestFirst.length === 0 ? (
          <p className="empty">No interviews yet. Your scores and Claude’s feedback will show up here.</p>
        ) : (
          <ul className="interview-history" aria-label="Past interviews">
            {newestFirst.map((interview) => (
              <InterviewRecord
                key={interview.id}
                interview={interview}
                open={openIds.has(interview.id)}
                onToggle={(open) =>
                  setOpenIds((previous) => {
                    if (open === previous.has(interview.id)) return previous
                    const next = new Set(previous)
                    if (open) {
                      next.add(interview.id)
                    } else {
                      next.delete(interview.id)
                    }
                    return next
                  })
                }
                onScore={() => setStage({ kind: 'scoring', interviewId: interview.id })}
                onRemove={() => remove(interview.id)}
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
