import { dueForReview, nextDueAt, type ReviewItem } from '../lessons/review'

function questionCount(count: number): string {
  return `${count} ${count === 1 ? 'question' : 'questions'}`
}

interface ReviewCardProps {
  items: ReviewItem[]
  now: number
  onStart: () => void
}

/** Missed questions waiting to be asked again. Hidden until there are any. */
export function ReviewCard({ items, now, onStart }: ReviewCardProps) {
  const next = nextDueAt(items)
  if (next === null) return null
  const due = dueForReview(items, now).length

  return (
    <section className="card review-queue" aria-labelledby="review-queue-title">
      <div>
        <h2 className="card-title" id="review-queue-title">
          Review
        </h2>
        {due > 0 ? (
          <p className="review-queue-count">
            <strong>{questionCount(due)}</strong> due for review
          </p>
        ) : (
          <p className="review-queue-count">
            {questionCount(items.length)} waiting · next due{' '}
            {new Date(next).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
          </p>
        )}
        <p className="hint">Questions you missed come back after a few days, so they stick.</p>
      </div>
      {due > 0 && (
        <button type="button" className="button button-primary" onClick={onStart}>
          Start review
        </button>
      )}
    </section>
  )
}
