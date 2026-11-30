import { useState } from 'react';
import { ArrowRight, Bookmark, CheckCircle2, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useReadingList } from '../context/ReadingListContext.jsx';

export default function ReadingListPage() {
  const { readingList, removeBook, clearList } = useReadingList();
  const { isAuthenticated, user } = useAuth();
  const [borrowSubmitted, setBorrowSubmitted] = useState(false);

  const handleBorrowConfirm = () => {
    setBorrowSubmitted(true);
    clearList();
  };

  return (
    <div>
      <section className="hero-banner" style={{ marginBottom: '1.75rem' }}>
        <span className="hero-eyebrow">
          <Bookmark size={14} /> Saved Collection
        </span>
        <h1 className="font-display">Your Reading List ({readingList.length})</h1>
        <p>
          Review books you have queued to borrow. Guest selections stay saved in your browser and
          merge automatically when you sign in.
        </p>
      </section>

      {borrowSubmitted && (
        <div className="alert-banner success" role="status" style={{ marginBottom: '1.5rem' }}>
          <CheckCircle2 size={18} />
          <span>
            Borrow request submitted for <strong>{user?.name || 'your account'}</strong>! Pick up
            your books at the circulation desk.
          </span>
        </div>
      )}

      {readingList.length === 0 ? (
        <div className="state-panel">
          <Bookmark size={40} color="#64748b" />
          <h2 style={{ margin: 0 }}>Your reading list is empty</h2>
          <p style={{ margin: 0, color: 'var(--text-muted)' }}>
            Browse the catalog and add titles you would like to borrow or read next.
          </p>
          <Link to="/" className="btn-primary">
            Browse Catalog <ArrowRight size={16} />
          </Link>
        </div>
      ) : (
        <div className="panel-card">
          <div className="reading-list-toolbar">
            <span>
              <strong>{readingList.length}</strong> title{readingList.length === 1 ? '' : 's'} ready
              for checkout
            </span>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <button type="button" className="btn-secondary" onClick={clearList}>
                <Trash2 size={15} /> Clear List
              </button>
              {isAuthenticated ? (
                <button type="button" className="btn-primary" onClick={handleBorrowConfirm}>
                  Submit Borrow Request <ArrowRight size={16} />
                </button>
              ) : (
                <Link to="/borrow" className="btn-primary">
                  Sign in to Borrow <ArrowRight size={16} />
                </Link>
              )}
            </div>
          </div>

          <div className="reading-items">
            {readingList.map((book) => (
              <div key={book.id} className="reading-item-row">
                <div>
                  <span className="genre-badge">{book.genre?.name || 'General'}</span>
                  <h3 className="font-display" style={{ margin: '0.45rem 0 0.15rem' }}>
                    <Link to={`/books/${book.id}`}>{book.title}</Link>
                  </h3>
                  <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                    by {book.author}
                  </p>
                </div>

                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => removeBook(book.id)}
                  aria-label={`Remove ${book.title} from reading list`}
                >
                  <Trash2 size={15} /> Remove
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
