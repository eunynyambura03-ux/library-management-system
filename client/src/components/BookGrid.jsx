import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, BookX, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import BookCard from './BookCard.jsx';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

function BookSkeletonCard() {
  return (
    <div className="skeleton-card" aria-hidden="true">
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <div className="skeleton-line" style={{ width: '42%', height: '22px', borderRadius: '999px' }} />
        <div className="skeleton-line" style={{ width: '16%', height: '18px' }} />
      </div>
      <div className="skeleton-line" style={{ width: '88%', height: '22px', marginTop: '6px' }} />
      <div className="skeleton-line" style={{ width: '62%', height: '16px' }} />
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          paddingTop: '14px',
          marginTop: '8px',
          borderTop: '1px solid var(--surface-muted)',
        }}
      >
        <div className="skeleton-line" style={{ width: '38%', height: '24px' }} />
        <div className="skeleton-line" style={{ width: '24%', height: '20px' }} />
      </div>
    </div>
  );
}

export default function BookGrid({
  genreId = '',
  search = '',
  sortBy = 'title',
  sortOrder = 'asc',
  page = 1,
  limit = 8,
  onPageChange,
  onResetFilters,
}) {
  const [books, setBooks] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  const fetchBooks = useCallback(
    async (signal) => {
      setLoading(true);
      setError('');

      try {
        const params = new URLSearchParams();
        if (genreId) params.set('genreId', genreId);
        if (search) params.set('search', search);
        params.set('page', String(page));
        params.set('limit', String(limit));
        params.set('sortBy', sortBy);
        params.set('sortOrder', sortOrder);

        const response = await fetch(`${API_URL}/books?${params.toString()}`, { signal });
        if (!response.ok) {
          throw new Error(`Failed to load books (HTTP ${response.status})`);
        }

        const payload = await response.json();
        const items = Array.isArray(payload) ? payload : payload.data || [];
        const pageMeta = payload.meta || {
          total: items.length,
          page,
          limit,
          totalPages: 1,
        };

        setBooks(items);
        setMeta(pageMeta);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Unable to connect to the library catalog service.');
        }
      } finally {
        if (!signal.aborted) {
          setLoading(false);
        }
      }
    },
    [genreId, search, page, limit, sortBy, sortOrder],
  );

  useEffect(() => {
    const controller = new AbortController();
    fetchBooks(controller.signal);
    return () => controller.abort();
  }, [fetchBooks, retryCount]);

  // Client-side sort fallback to guarantee consistent order regardless of mock/API behavior
  const sortedBooks = useMemo(() => {
    const copy = [...books];
    copy.sort((a, b) => {
      const fieldA = (sortBy === 'author' ? a.author : a.title) || '';
      const fieldB = (sortBy === 'author' ? b.author : b.title) || '';
      const comparison = fieldA.localeCompare(fieldB, undefined, { sensitivity: 'base' });
      return sortOrder === 'desc' ? -comparison : comparison;
    });
    return copy;
  }, [books, sortBy, sortOrder]);

  if (loading) {
    return (
      <div className="book-grid" role="status" aria-label="Loading catalog">
        {Array.from({ length: 6 }).map((_, index) => (
          <BookSkeletonCard key={index} />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="state-panel error" role="alert">
        <AlertCircle size={36} color="#dc2626" />
        <h3 style={{ margin: 0 }}>Could not load the library catalog</h3>
        <p style={{ margin: 0, color: '#7f1d1d', maxWidth: '46ch' }}>{error}</p>
        <button
          type="button"
          className="btn-primary"
          onClick={() => setRetryCount((count) => count + 1)}
        >
          <RefreshCw size={16} /> Try again
        </button>
      </div>
    );
  }

  if (sortedBooks.length === 0) {
    return (
      <div className="state-panel">
        <BookX size={40} color="#64748b" />
        <h3 style={{ margin: 0 }}>No matching books found</h3>
        <p style={{ margin: 0, color: 'var(--text-muted)', maxWidth: '46ch' }}>
          Try adjusting your search terms or clearing the active genre filter to view more titles.
        </p>
        {onResetFilters && (
          <button type="button" className="btn-secondary" onClick={onResetFilters}>
            Reset all filters
          </button>
        )}
      </div>
    );
  }

  return (
    <section aria-label="Book catalog results">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '1rem',
          fontSize: '0.88rem',
          color: 'var(--text-muted)',
        }}
      >
        <span>
          Showing <strong>{sortedBooks.length}</strong> of <strong>{meta.total}</strong> catalog
          titles
        </span>
        {meta.totalPages > 1 && (
          <span>
            Page {meta.page} of {meta.totalPages}
          </span>
        )}
      </div>

      <div className="book-grid">
        {sortedBooks.map((book) => (
          <BookCard key={book.id} book={book} />
        ))}
      </div>

      {meta.totalPages > 1 && onPageChange && (
        <nav className="pagination-bar" aria-label="Catalog pagination">
          <button
            type="button"
            className="btn-secondary"
            disabled={meta.page <= 1}
            onClick={() => onPageChange(meta.page - 1)}
          >
            <ChevronLeft size={16} /> Previous
          </button>

          <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>
            Page {meta.page} / {meta.totalPages}
          </span>

          <button
            type="button"
            className="btn-secondary"
            disabled={meta.page >= meta.totalPages}
            onClick={() => onPageChange(meta.page + 1)}
          >
            Next <ChevronRight size={16} />
          </button>
        </nav>
      )}
    </section>
  );
}
