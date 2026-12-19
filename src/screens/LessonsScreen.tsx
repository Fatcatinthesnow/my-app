import { useEffect, useState } from 'react'
import { BookShelf } from '../components/BookShelf'
import { BookView } from '../components/BookView'
import { QuizResults } from '../components/QuizResults'
import { QuizRunner } from '../components/QuizRunner'
import { ReviewCard } from '../components/ReviewCard'
import {
  bookLink,
  BOOKS,
  findBook,
  masteredCount,
  SKILL_COUNT,
  skillCount,
  type Mastery,
  type LessonRef,
  type TestAttempt,
} from '../lessons/books'
import { addMisses, applyReview, dueForReview, type ReviewItem } from '../lessons/review'
import { score, type TestQuestion, type TestResponse } from '../lessons/tests'
import {
  loadReviewItems,
  loadSkillMastery,
  loadTestAttempts,
  saveReviewItems,
  saveSkillMastery,
  saveTestAttempts,
} from '../storage'
import { SCREEN_LINKS } from '../useScreen'

type ReviewSession =
  | { kind: 'answering'; questions: TestQuestion[] }
  | { kind: 'results'; questions: TestQuestion[]; responses: TestResponse[] }

/** Quant lessons: a shelf of four books, or one book's skill tree when `lesson` names it. */
export function LessonsScreen({ lesson }: { lesson: LessonRef | null }) {
  const [mastery, setMastery] = useState<Mastery>(loadSkillMastery)
  const [attempts, setAttempts] = useState<TestAttempt[]>(loadTestAttempts)

  const [reviewItems, setReviewItems] = useState<ReviewItem[]>(loadReviewItems)
  const [reviewSession, setReviewSession] = useState<ReviewSession | null>(null)
  const [now, setNow] = useState(Date.now)

  useEffect(() => saveSkillMastery(mastery), [mastery])
  useEffect(() => saveReviewItems(reviewItems), [reviewItems])
  useEffect(() => saveTestAttempts(attempts), [attempts])

  if (lesson) {
    const book = findBook(lesson.bookId)
    if (!book) {
      return (
        <section className="card">
          <p className="empty">There’s no such book in the library.</p>
          <a className="inline-link" href={SCREEN_LINKS.lessons}>
            ← Library
          </a>
        </section>
      )
    }
    return (
      // A new key per book drops any quiz in progress when you switch books.
      <BookView
        key={book.id}
        book={book}
        skillId={lesson.skillId}
        mastery={mastery}
        attempts={attempts}
        onMasteryChange={setMastery}
        onAttempt={(attempt) => setAttempts((current) => [...current, attempt])}
        onAnswered={(questions, responses) => setReviewItems((current) => addMisses(current, questions, responses, Date.now()))}
      />
    )
  }

  function startReview() {
    const startedAt = Date.now()
    setNow(startedAt)
    setReviewSession({ kind: 'answering', questions: dueForReview(reviewItems, startedAt).map((item) => item.question) })
    window.scrollTo(0, 0)
  }

  function finishReview(questions: TestQuestion[], responses: TestResponse[]) {
    const finishedAt = Date.now()
    setNow(finishedAt)
    setReviewItems((current) => applyReview(current, questions, responses, finishedAt))
    setReviewSession({ kind: 'results', questions, responses })
    window.scrollTo(0, 0)
  }

  if (reviewSession?.kind === 'answering') {
    const { questions } = reviewSession
    return (
      <QuizRunner
        title="Review"
        questions={questions}
        onFinish={(responses) => finishReview(questions, responses)}
        onQuit={() => setReviewSession(null)}
      />
    )
  }

  if (reviewSession?.kind === 'results') {
    const { questions, responses } = reviewSession
    const right = score(questions, responses)
    return (
      <QuizResults
        questions={questions}
        responses={responses}
        good={right === questions.length}
        verdict="Review finished"
        message="Right answers get one more check in a week, and a second right answer clears them. Wrong ones come back in 3 days."
        showTopics
        actions={
          <button type="button" className="button button-secondary" onClick={() => setReviewSession(null)}>
            Back to the library
          </button>
        }
      />
    )
  }

  const totalMastered = BOOKS.reduce((count, book) => count + masteredCount(book, mastery), 0)

  return (
    <div className="lessons">
      <section className="card quant-summary" aria-label="Library progress">
        <div className="quant-summary-text">
          <h2 className="card-title">The quant library</h2>
          <p className="quant-count">
            <strong>{totalMastered}</strong> of {SKILL_COUNT} skills mastered
          </p>
          <div
            className="progress-bar"
            role="progressbar"
            aria-label="Skills mastered"
            aria-valuemin={0}
            aria-valuemax={SKILL_COUNT}
            aria-valuenow={totalMastered}
          >
            <span className="progress-mastery" style={{ width: `${(totalMastered / SKILL_COUNT) * 100}%` }} />
          </div>
          <p className="hint">
            Choose a book to open its skill tree, from the basics at the top to desk-level skills at the bottom.
          </p>
        </div>
      </section>

      <ReviewCard items={reviewItems} now={now} onStart={startReview} />

      <BookShelf
        books={BOOKS}
        masteredByBook={Object.fromEntries(BOOKS.map((book) => [book.id, masteredCount(book, mastery)]))}
        totalByBook={Object.fromEntries(BOOKS.map((book) => [book.id, skillCount(book)]))}
        linkTo={bookLink}
      />
    </div>
  )
}
