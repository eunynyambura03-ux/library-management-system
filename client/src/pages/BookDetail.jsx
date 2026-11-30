import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BookmarkCheck,
  BookmarkPlus,
  BookOpen,
  CheckCircle2,
  Clock,
  Star,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext.jsx';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export default function BookDetail() {
  const { id } = useParams();
  const { addBook, removeBook, isInReadingList } = useReadingList();
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    async function fetchBook() {
      setLoading(true);
      setError('');

      try {
        const response = await fetch(`${API_URL}/books/${id}`, {
          signal: controller.signal,
        });

        if (response.status === 404) {
          throw new Error('This book could not be found in the library catalog.');
        }

        if (!response.ok) {
          throw new Error(`Failed to fetch book details (HTTP ${response.status})`);
        }

        const data = await response.json();
        setBook(data);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Unable to load book details.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchBook();
    return () => controller.abort();
  }, [id]);

  if (loading) {
    return (
      <div>
        <Link to="/" className="back-link">
          <ArrowLeft size={16} /> Back to Catalog
        </Link>
        <div className="detail-card" role="status" aria-label="Loading book details">
          <div className="detail-banner">
            <div className="skeleton-line" style={{ width: '160px', height: '24px' }} />
            <div className="skeleton-line" style={{ width: '60%', height: '38px', marginTop: '14px' }} />
            <div className="skeleton-line" style={{ width: '35%', height: '20px', marginTop: '10px' }} />
          </div>
          <div className="detail-body">
            <div className="meta-grid">
              {[1, 2, 3, 4].map((idx) => (
                <div key={idx} className="meta-box">
                  <div className="skeleton-line" style={{ width: '50%', height: '14px' }} />
                  <div className="skeleton-line" style={{ width: '80%', height: '22px', marginTop: '8px' }} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !book) {
    return (
      <div>
        <Link to="/" className="back-link">
          <ArrowLeft size={16} /> Back to Catalog
        </Link>
        <div className="state-panel error" role="alert">
          <AlertCircle size={38} color="#dc2626" />
          <h2 style={{ margin: 0 }}>Book Unavailable</h2>
          <p style={{ margin: 0, color: '#7f1d1d' }}>{error || 'Book not found.'}</p>
          <Link to="/" className="btn-primary">
            Return to Catalog
          </Link>
        </div>
      </div>
    );
  }

  const availableCopies = book.availableCopies ?? book.copiesAvailable ?? 0;
  const totalCopies = book.totalCopies ?? book.copiesTotal ?? 0;
  const isAvailable = availableCopies > 0;
  const reviews = Array.isArray(book.reviews) ? book.reviews : [];
  const saved = isInReadingList(book.id);

  return (
    <div>
      <Link to="/" className="back-link">
        <ArrowLeft size={16} /> Back to Catalog
      </Link>

      <article className="detail-card">
        <header className="detail-banner" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <span className="hero-eyebrow">
              <BookOpen size={14} /> {book.genre?.name || 'General Collection'}
            </span>
            <h1 className="font-display" style={{ margin: '0.85rem 0 0.35rem', fontSize: '2rem' }}>
              {book.title}
            </h1>
            <p style={{ margin: 0, color: '#cbd5e1', fontSize: '1.08rem' }}>by {book.author}</p>
          </div>

          <button
            type="button"
            className="btn-secondary"
            onClick={() => (saved ? removeBook(book.id) : addBook(book))}
          >
            {saved ? <BookmarkCheck size={16} /> : <BookmarkPlus size={16} />}
            {saved ? 'Remove from Reading List' : 'Add to Reading List'}
          </button>
        </header>

        <div className="detail-body">
          <div className="meta-grid">
            <div className="meta-box">
              <div className="meta-label">Availability</div>
              <div className="meta-value" style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                {isAvailable ? (
                  <>
                    <CheckCircle2 size={18} color="#059669" />
                    <span style={{ color: '#065f46' }}>
                      {availableCopies} of {totalCopies} copies
                    </span>
                  </>
                ) : (
                  <>
                    <Clock size={18} color="#dc2626" />
                    <span style={{ color: '#991b1b' }}>All {totalCopies} checked out</span>
                  </>
                )}
              </div>
            </div>

            <div className="meta-box">
              <div className="meta-label">ISBN</div>
              <div className="meta-value">{book.isbn}</div>
            </div>

            <div className="meta-box">
              <div className="meta-label">Published Year</div>
              <div className="meta-value">{book.publishedYear || 'N/A'}</div>
            </div>

            <div className="meta-box">
              <div className="meta-label">Genre</div>
              <div className="meta-value">{book.genre?.name || 'Uncategorized'}</div>
            </div>
          </div>

          {book.genre?.description && (
            <section>
              <h2 className="font-display" style={{ margin: '0 0 0.5rem', fontSize: '1.2rem' }}>
                About the {book.genre.name} Collection
              </h2>
              <p style={{ margin: 0, color: 'var(--text-muted)' }}>{book.genre.description}</p>
            </section>
          )}

          <section>
            <h2 className="font-display" style={{ margin: '0 0 0.75rem', fontSize: '1.2rem' }}>
              Patron Reviews ({reviews.length})
            </h2>
            {reviews.length === 0 ? (
              <p style={{ margin: 0, color: 'var(--text-muted)' }}>
                No patron reviews have been recorded for this edition yet.
              </p>
            ) : (
              <div className="reviews-list">
                {reviews.map((review) => (
                  <div key={review.id} className="review-card">
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: '0.4rem',
                      }}
                    >
                      <strong>{review.user?.name || 'Library Patron'}</strong>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                          color: '#d97706',
                          fontWeight: 700,
                        }}
                      >
                        <Star size={14} fill="#f59e0b" color="#f59e0b" /> {review.rating}/5
                      </span>
                    </div>
                    {review.comment && (
                      <p style={{ margin: 0, color: 'var(--text-muted)' }}>{review.comment}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </article>
    </div>
  );
}
