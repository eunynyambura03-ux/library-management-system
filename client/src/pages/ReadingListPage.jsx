import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Clock,
  Trash2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useReadingList } from '../context/ReadingListContext.jsx';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export default function ReadingListPage() {
  const { readingList, removeBook, clearList } = useReadingList();
  const { isAuthenticated, token, user } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [borrowSubmittedCount, setBorrowSubmittedCount] = useState(0);
  const [myRequests, setMyRequests] = useState([]);
  const [loadingRequests, setLoadingRequests] = useState(false);

  const fetchMyRequests = useCallback(async () => {
    if (!isAuthenticated || !token) {
      setMyRequests([]);
      return;
    }

    setLoadingRequests(true);
    try {
      const response = await fetch(`${API_URL}/borrow-requests`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const data = await response.json();
        setMyRequests(Array.isArray(data) ? data : []);
      }
    } catch {
      // Non-fatal while browsing reading list
    } finally {
      setLoadingRequests(false);
    }
  }, [isAuthenticated, token]);

  useEffect(() => {
    fetchMyRequests();
  }, [fetchMyRequests]);

  const handleBorrowConfirm = async () => {
    if (!token || readingList.length === 0) return;

    setSubmitting(true);
    setError('');
    setBorrowSubmittedCount(0);

    try {
      const response = await fetch(`${API_URL}/borrow-requests`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          bookIds: readingList.map((book) => book.id),
        }),
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        const message = Array.isArray(payload.message)
          ? payload.message.join(', ')
          : payload.message || 'Unable to submit borrow request.';
        throw new Error(message);
      }

      setBorrowSubmittedCount(payload.count || readingList.length);
      clearList();
      await fetchMyRequests();
    } catch (err) {
      setError(err.message || 'Could not reach the library server.');
    } finally {
      setSubmitting(false);
    }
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

      {error && (
        <div className="alert-banner error" role="alert" style={{ marginBottom: '1.5rem' }}>
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {borrowSubmittedCount > 0 && (
        <div className="alert-banner success" role="status" style={{ marginBottom: '1.5rem' }}>
          <CheckCircle2 size={18} />
          <span>
            Submitted <strong>{borrowSubmittedCount}</strong> borrow request
            {borrowSubmittedCount === 1 ? '' : 's'} for{' '}
            <strong>{user?.name || 'your account'}</strong>! A librarian will review your request.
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
              <button
                type="button"
                className="btn-secondary"
                onClick={clearList}
                disabled={submitting}
              >
                <Trash2 size={15} /> Clear List
              </button>
              {isAuthenticated ? (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={handleBorrowConfirm}
                  disabled={submitting}
                >
                  {submitting ? 'Submitting...' : 'Submit Borrow Request'}{' '}
                  <ArrowRight size={16} />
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

      {isAuthenticated && (
        <section className="panel-card" style={{ marginTop: '1.75rem' }}>
          <div className="reading-list-toolbar" style={{ marginBottom: '1rem' }}>
            <h2 className="font-display" style={{ margin: 0, fontSize: '1.3rem' }}>
              <Clock size={18} style={{ verticalAlign: 'text-bottom', marginRight: '0.4rem' }} />
              My Borrow Requests ({myRequests.length})
            </h2>
          </div>

          {loadingRequests ? (
            <p style={{ color: 'var(--text-muted)', margin: 0 }}>Loading borrow requests...</p>
          ) : myRequests.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', margin: 0 }}>
              No borrow requests submitted yet.
            </p>
          ) : (
            <div className="reading-items">
              {myRequests.map((req) => (
                <div key={req.id} className="reading-item-row">
                  <div>
                    <span className={`status-pill status-${req.status.toLowerCase()}`}>
                      {req.status}
                    </span>
                    <h3 className="font-display" style={{ margin: '0.4rem 0 0.15rem' }}>
                      {req.book?.title || 'Book'}
                    </h3>
                    <p className="booking-item-meta">
                      Due:{' '}
                      {req.dueDate
                        ? new Date(req.dueDate).toLocaleDateString()
                        : 'Pending approval'}
                      {req.fineAmount > 0 && ` • Late Fine: $${req.fineAmount.toFixed(2)}`}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
