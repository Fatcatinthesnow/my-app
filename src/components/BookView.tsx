import { useState } from 'react'
import {
  addMastery,
  bookLink,
  buildLevelTest,
  buildQuiz,
  essentialCount,
  findSkill,
  isLevelComplete,
  MASTERY_MAX,
  masteredCount,
  masteryOf,
  skillCount,
  type Book,
  type Mastery,
  type Skill,
  type TestAttempt,
} from '../lessons/books'
import { PASS_SCORE, score, TEST_LENGTH, type TestQuestion, type TestResponse } from '../lessons/tests'
import { SCREEN_LINKS } from '../useScreen'
import { BookEmblem } from './BookEmblem'
import { LessonView } from './LessonView'
import { ProficiencyWarning } from './ProficiencyWarning'
import { QuizResults } from './QuizResults'
import { QuizRunner } from './QuizRunner'
import { SkillDialog } from './SkillDialog'
import { SkillTree } from './SkillTree'

type Phase =
  | { kind: 'tree' }
  | { kind: 'lesson'; skill: Skill; levelNumber: number }
  | { kind: 'quiz'; skill: Skill; levelNumber: number; questions: TestQuestion[] }
  | {
      kind: 'quiz-results'
      skill: Skill
      levelNumber: number
      questions: TestQuestion[]
      responses: TestResponse[]
      pointsBefore: number
      pointsAfter: number
      /** Whether this quiz completed the skill's level. */
      completedLevel: boolean
    }
  | { kind: 'test'; levelNumber: number; questions: TestQuestion[] }
  | { kind: 'test-results'; levelNumber: number; questions: TestQuestion[]; responses: TestResponse[] }

interface BookViewProps {
  book: Book
  /** The skill whose card is open, from the address. */
  skillId: string | null
  mastery: Mastery
  attempts: TestAttempt[]
  onMasteryChange: (mastery: Mastery) => void
  onAttempt: (attempt: TestAttempt) => void
  /** A quiz or exam finished, so its wrong answers can come back for review. */
  onAnswered: (questions: TestQuestion[], responses: TestResponse[]) => void
}

/** An open book: its skill tree, a skill's card, and the quizzes and skip tests taken from it. */
export function BookView({ book, skillId, mastery, attempts, onMasteryChange, onAttempt, onAnswered }: BookViewProps) {
  const [phase, setPhase] = useState<Phase>({ kind: 'tree' })
  // The level whose proficiency exam warning is showing, if any.
  const [examWarningLevel, setExamWarningLevel] = useState<number | null>(null)
  const openSkill = skillId ? findSkill(book, skillId) : null

  function closeSkill() {
    window.location.hash = bookLink(book.id)
  }

  function backToTree() {
    setPhase({ kind: 'tree' })
    closeSkill()
  }

  function readLesson(skill: Skill, levelNumber: number) {
    setPhase({ kind: 'lesson', skill, levelNumber })
    window.scrollTo(0, 0)
  }

  function startQuiz(skill: Skill, levelNumber: number) {
    setPhase({ kind: 'quiz', skill, levelNumber, questions: buildQuiz(skill) })
    window.scrollTo(0, 0)
  }

  function startTest(levelNumber: number) {
    setExamWarningLevel(null)
    setPhase({ kind: 'test', levelNumber, questions: buildLevelTest(book.levels[levelNumber - 1]) })
    window.scrollTo(0, 0)
  }

  function finishQuiz(skill: Skill, levelNumber: number, questions: TestQuestion[], responses: TestResponse[]) {
    const updated = addMastery(mastery, skill.id, score(questions, responses))
    const completedLevel =
      !isLevelComplete(book, levelNumber, mastery, attempts) && isLevelComplete(book, levelNumber, updated, attempts)
    onMasteryChange(updated)
    onAnswered(questions, responses)
    setPhase({
      kind: 'quiz-results',
      skill,
      levelNumber,
      questions,
      responses,
      pointsBefore: masteryOf(mastery, skill.id),
      pointsAfter: masteryOf(updated, skill.id),
      completedLevel,
    })
    window.scrollTo(0, 0)
  }

  function finishTest(levelNumber: number, questions: TestQuestion[], responses: TestResponse[]) {
    onAttempt({
      trackId: book.id,
      level: levelNumber,
      score: score(questions, responses),
      total: questions.length,
      finishedAt: Date.now(),
    })
    onAnswered(questions, responses)
    setPhase({ kind: 'test-results', levelNumber, questions, responses })
    window.scrollTo(0, 0)
  }

  const backButton = (
    <button type="button" className="button button-secondary" onClick={backToTree}>
      Back to the tree
    </button>
  )

  if (phase.kind === 'lesson') {
    const { skill, levelNumber } = phase
    return (
      <LessonView
        lesson={phase.skill.lesson}
        skillName={skill.name}
        levelNumber={levelNumber}
        levelTitle={book.levels[levelNumber - 1].title}
        mastered={masteryOf(mastery, skill.id) >= MASTERY_MAX}
        onStartQuiz={() => startQuiz(skill, levelNumber)}
        // The skill is still in the address, so its card opens again.
        onBack={() => setPhase({ kind: 'tree' })}
      />
    )
  }

  if (phase.kind === 'quiz') {
    const { skill, levelNumber, questions } = phase
    return (
      <QuizRunner
        title={`${skill.name} quiz`}
        questions={questions}
        onFinish={(responses) => finishQuiz(skill, levelNumber, questions, responses)}
        onQuit={() => setPhase({ kind: 'tree' })}
      />
    )
  }

  if (phase.kind === 'test') {
    const { levelNumber, questions } = phase
    return (
      <QuizRunner
        title={`Level ${levelNumber} proficiency exam: ${book.levels[levelNumber - 1].title}`}
        questions={questions}
        onFinish={(responses) => finishTest(levelNumber, questions, responses)}
        onQuit={() => setPhase({ kind: 'tree' })}
      />
    )
  }

  if (phase.kind === 'quiz-results') {
    const { skill, levelNumber, questions, responses, pointsBefore, pointsAfter, completedLevel } = phase
    const gained = pointsAfter - pointsBefore
    const justMastered = pointsAfter >= MASTERY_MAX && pointsBefore < MASTERY_MAX
    let message = `${skill.name}: ${pointsAfter} / ${MASTERY_MAX} mastery points.`
    if (justMastered) message = `${skill.name} is mastered!`
    if (completedLevel) message += ` Level ${levelNumber} is complete.`
    return (
      <QuizResults
        questions={questions}
        responses={responses}
        good={score(questions, responses) >= questions.length - 1}
        verdict={pointsBefore >= MASTERY_MAX ? 'Practice round (already mastered)' : `+${gained} mastery points`}
        message={message}
        showTopics={false}
        actions={
          <>
            <button type="button" className="button button-primary" onClick={() => startQuiz(skill, levelNumber)}>
              Quiz again
            </button>
            {backButton}
          </>
        }
      />
    )
  }

  if (phase.kind === 'test-results') {
    const { levelNumber, questions, responses } = phase
    const passed = score(questions, responses) >= PASS_SCORE
    const isLastLevel = levelNumber === book.levels.length
    let message = `You need ${PASS_SCORE} of ${questions.length} to skip ahead. Your skills’ mastery points are unchanged.`
    if (passed) message = isLastLevel ? `You’ve tested out of every level in ${book.name}.` : `Level ${levelNumber} is complete.`
    return (
      <QuizResults
        questions={questions}
        responses={responses}
        good={passed}
        verdict={passed ? `Passed the level ${levelNumber} proficiency exam` : 'Not passed yet'}
        message={message}
        showTopics
        actions={
          <>
            {!passed && (
              <button type="button" className="button button-primary" onClick={() => startTest(levelNumber)}>
                Retake with new questions
              </button>
            )}
            {backButton}
          </>
        }
      />
    )
  }

  const mastered = masteredCount(book, mastery)

  return (
    <div className="book-view">
      <a className="inline-link" href={SCREEN_LINKS.lessons}>
        ← Library
      </a>
      <header className={`book-banner book-${book.id}`}>
        <BookEmblem emblem={book.emblem} />
        <div>
          <h2 className="book-banner-title">{book.name}</h2>
          <p className="book-banner-subtitle">
            {book.subtitle} · {mastered} / {skillCount(book)} skills mastered
          </p>
        </div>
      </header>
      <p className="hint book-hint">
        Open a skill to see what it covers and take its quiz. Every level is open, so start wherever you like. Master all
        four skills in a level, or pass its proficiency exam ({PASS_SCORE}/{TEST_LENGTH}), to complete it.
      </p>
      <p className="essential-legend">
        <span className="essential-star" aria-hidden="true">
          ★
        </span>
        <span>
          <strong>Essential:</strong> the {essentialCount(book)} skills here that quant trading interviews lean on most.
          Focus on these first.
        </span>
      </p>

      <SkillTree book={book} mastery={mastery} attempts={attempts} onProficiency={setExamWarningLevel} />

      {examWarningLevel !== null && (
        <ProficiencyWarning
          level={book.levels[examWarningLevel - 1]}
          levelNumber={examWarningLevel}
          onBegin={() => startTest(examWarningLevel)}
          onCancel={() => setExamWarningLevel(null)}
        />
      )}

      {openSkill && (
        <SkillDialog
          skill={openSkill.skill}
          level={book.levels[openSkill.levelNumber - 1]}
          levelNumber={openSkill.levelNumber}
          points={masteryOf(mastery, openSkill.skill.id)}
          onReadLesson={() => readLesson(openSkill.skill, openSkill.levelNumber)}
          onStartQuiz={() => startQuiz(openSkill.skill, openSkill.levelNumber)}
          onClose={closeSkill}
        />
      )}
    </div>
  )
}
