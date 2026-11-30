import { ArrowRight, BookmarkCheck, BookmarkPlus, CheckCircle2, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext.jsx';

export default function BookCard({ book }) {
  const { addBook, removeBook, isInReadingList } = useReadingList();
  const availableCopies = book.availableCopies ?? book.copiesAvailable ?? 0;
  const totalCopies = book.totalCopies ?? book.copiesTotal ?? 0;
  const isAvailable = availableCopies > 0;
  const saved = isInReadingList(book.id);

  const handleToggleReadingList = () => {
    if (saved) {
      removeBook(book.id);
    } else {
      addBook(book);
    }
  };

  return (
    <article className="book-card">
      <div>
        <div className="book-card-header">
          <span className="genre-badge">{book.genre?.name || 'General'}</span>
          {book.publishedYear && <span className="year-tag">{book.publishedYear}</span>}
        </div>

        <h2 className="book-title font-display">
          <Link to={`/books/${book.id}`}>{book.title}</Link>
        </h2>
        <p className="book-author">by {book.author}</p>
      </div>

      <div>
        <div className="book-card-footer">
          <span className={`availability-pill ${isAvailable ? 'available' : 'unavailable'}`}>
            {isAvailable ? <CheckCircle2 size={14} /> : <Clock size={14} />}
            {isAvailable ? `${availableCopies}/${totalCopies} available` : 'Checked out'}
          </span>

          <Link to={`/books/${book.id}`} className="details-link">
            Details <ArrowRight size={15} />
          </Link>
        </div>

        <button
          type="button"
          className={`reading-toggle-btn ${saved ? 'saved' : ''}`}
          onClick={handleToggleReadingList}
        >
          {saved ? <BookmarkCheck size={15} /> : <BookmarkPlus size={15} />}
          {saved ? 'In Reading List' : 'Add to Reading List'}
        </button>
      </div>
    </article>
  );
}
