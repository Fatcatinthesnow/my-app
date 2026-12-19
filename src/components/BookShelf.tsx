import type { CSSProperties } from 'react'
import type { Book, BookId } from '../lessons/books'

/** Each book is a playing card, with its own suit. */
const SUITS: Record<BookId, string> = {
  math: '♠',
  probability: '♦',
  cs: '♣',
  markets: '♥',
}

interface BookShelfProps {
  books: Book[]
  masteredByBook: Record<string, number>
  totalByBook: Record<string, number>
  linkTo: (bookId: string) => string
}

/** How far each card in the hand tilts away from the middle, in degrees per step from the center. */
const FAN_TILT = 6
/** How far each card drops below the middle one, in pixels per step from the center. */
const FAN_DROP = 10

/** The library's four books as a fanned hand of playing cards: a suit in the middle and the corners, the name, and progress. */
export function BookShelf({ books, masteredByBook, totalByBook, linkTo }: BookShelfProps) {
  return (
    <div className="book-shelf">
      {books.map((book, index) => {
        const fromCenter = index - (books.length - 1) / 2
        const fan = {
          '--tilt': `${fromCenter * FAN_TILT}deg`,
          '--drop': `${Math.abs(fromCenter) * FAN_DROP}px`,
        } as CSSProperties
        const mastered = masteredByBook[book.id]
        const total = totalByBook[book.id]
        const suit = SUITS[book.id]
        return (
          <a
            key={book.id}
            href={linkTo(book.id)}
            className={`book-card book-${book.id}`}
            style={fan}
            aria-label={`${book.name}: ${mastered} of ${total} skills mastered`}
          >
            <span className="book-card-pip book-card-pip-top" aria-hidden="true">
              {suit}
            </span>
            <span className="book-card-suit" aria-hidden="true">
              {suit}
            </span>
            <span className="book-card-name">{book.name}</span>
            <span className="book-card-subtitle">{book.subtitle}</span>
            <span className="book-card-progress">
              <span className="progress-bar" aria-hidden="true">
                <span className="book-card-fill" style={{ width: `${(mastered / total) * 100}%` }} />
              </span>
              <span className="book-card-count">
                {mastered} / {total} mastered
              </span>
            </span>
            <span className="book-card-pip book-card-pip-bottom" aria-hidden="true">
              {suit}
            </span>
          </a>
        )
      })}
    </div>
  )
}
