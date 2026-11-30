import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  BookCheck,
  CalendarClock,
  CheckCircle2,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const BORROW_FILTERS = ['ALL', 'PENDING', 'APPROVED', 'OVERDUE', 'RETURNED', 'REJECTED'];

function formatDateOnly(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString();
}

function formatUtcWindow(booking) {
  const dateStr = new Date(booking.date).toISOString().split('T')[0];
  const start = new Date(booking.startTime).toISOString().slice(11, 16);
  const end = new Date(booking.endTime).toISOString().slice(11, 16);
  return `${dateStr} • ${start}–${end} UTC`;
}

export default function AdminDashboardPage() {
  const { token, user } = useAuth();
  const [activeTab, setActiveTab] = useState('borrows');
  const [borrowFilter, setBorrowFilter] = useState('ALL');
  const [borrowRequests, setBorrowRequests] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');

  const isLibrarian = user?.role === 'LIBRARIAN';

  const loadAdminData = useCallback(async () => {
    if (!token || !isLibrarian) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const [borrowsRes, bookingsRes] = await Promise.all([
        fetch(`${API_URL}/borrow-requests/admin`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_URL}/bookings/admin`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      if (!borrowsRes.ok || !bookingsRes.ok) {
        throw new Error('Unable to load librarian circulation & booking records.');
      }

      const [borrowsJson, bookingsJson] = await Promise.all([
        borrowsRes.json(),
        bookingsRes.json(),
      ]);

      setBorrowRequests(Array.isArray(borrowsJson) ? borrowsJson : []);
      setBookings(Array.isArray(bookingsJson) ? bookingsJson : []);
    } catch (err) {
      setError(err.message || 'Failed to fetch admin dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [isLibrarian, token]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleUpdateBorrowStatus = async (requestId, status) => {
    setError('');
    setActionMessage('');
    try {
      const response = await fetch(`${API_URL}/borrow-requests/${requestId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload.message || 'Failed to update borrow request.');
      }

      const fineNote =
        status === 'RETURNED' && payload.fineAmount > 0
          ? ` Late fine calculated: $${payload.fineAmount.toFixed(2)}.`
          : '';
      setActionMessage(`Updated "${payload.book?.title}" to ${payload.status}.${fineNote}`);
      await loadAdminData();
    } catch (err) {
      setError(err.message || 'Could not update borrow status.');
    }
  };

  const handleUpdateBookingStatus = async (bookingId, status) => {
    setError('');
    setActionMessage('');
    try {
      const response = await fetch(`${API_URL}/bookings/${bookingId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload.message || 'Failed to update booking status.');
      }

      setActionMessage(
        `Updated booking for ${payload.space?.name || 'space'} to ${payload.status}.`,
      );
      await loadAdminData();
    } catch (err) {
      setError(err.message || 'Could not update booking status.');
    }
  };

  if (!isLibrarian) {
    return (
      <div className="state-panel error">
        <ShieldAlert size={40} color="#dc2626" />
        <h1 className="font-display" style={{ margin: 0 }}>
          Librarian Access Required
        </h1>
        <p style={{ margin: 0, color: 'var(--text-muted)' }}>
          Only accounts with the <strong>LIBRARIAN</strong> role can manage borrow requests and
          view all study space bookings.
        </p>
      </div>
    );
  }

  const filteredBorrows =
    borrowFilter === 'ALL'
      ? borrowRequests
      : borrowRequests.filter((item) => item.status === borrowFilter);

  return (
    <div>
      <section className="hero-banner" style={{ marginBottom: '1.75rem' }}>
        <span className="hero-eyebrow">
          <ShieldCheck size={14} /> Librarian Circulation Desk
        </span>
        <h1 className="font-display">Admin Operations Console</h1>
        <p>
          Approve patron borrow requests, process returns with automatic late-fine calculation, and
          monitor study space reservations.
        </p>
      </section>

      {error && (
        <div className="alert-banner error" role="alert">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {actionMessage && (
        <div className="alert-banner success" role="status">
          <CheckCircle2 size={18} />
          <span>{actionMessage}</span>
        </div>
      )}

      <div className="admin-tabs" role="tablist" aria-label="Admin sections">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'borrows'}
          className={`genre-pill ${activeTab === 'borrows' ? 'active' : ''}`}
          onClick={() => setActiveTab('borrows')}
        >
          <BookCheck size={15} style={{ verticalAlign: 'text-bottom', marginRight: '0.35rem' }} />
          Borrow Requests ({borrowRequests.length})
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'bookings'}
          className={`genre-pill ${activeTab === 'bookings' ? 'active' : ''}`}
          onClick={() => setActiveTab('bookings')}
        >
          <CalendarClock
            size={15}
            style={{ verticalAlign: 'text-bottom', marginRight: '0.35rem' }}
          />
          Space Bookings ({bookings.length})
        </button>
      </div>

      {loading ? (
        <div className="panel-card">
          <p style={{ margin: 0, color: 'var(--text-muted)' }}>Loading librarian records...</p>
        </div>
      ) : activeTab === 'borrows' ? (
        <section className="panel-card">
          <div className="reading-list-toolbar">
            <h2 className="font-display" style={{ margin: 0 }}>
              Circulation Queue
            </h2>
            <div className="genre-pills">
              {BORROW_FILTERS.map((status) => (
                <button
                  key={status}
                  type="button"
                  className={`genre-pill ${borrowFilter === status ? 'active' : ''}`}
                  onClick={() => setBorrowFilter(status)}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          {filteredBorrows.length === 0 ? (
            <p style={{ margin: 0, color: 'var(--text-muted)' }}>
              No borrow requests match the selected filter.
            </p>
          ) : (
            <div className="reading-items">
              {filteredBorrows.map((req) => (
                <div key={req.id} className="admin-row-card">
                  <div className="admin-row-info">
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                      <span className={`status-pill status-${req.status.toLowerCase()}`}>
                        {req.status}
                      </span>
                      {req.fineAmount > 0 && (
                        <span className="fine-pill">Fine: ${req.fineAmount.toFixed(2)}</span>
                      )}
                    </div>
                    <h3 className="font-display" style={{ margin: '0.45rem 0 0.2rem' }}>
                      {req.book?.title}
                    </h3>
                    <p className="booking-item-meta">
                      Patron: <strong>{req.user?.name}</strong> ({req.user?.email}) &bull; Copies
                      available: {req.book?.availableCopies}
                    </p>
                    <p className="booking-item-meta">
                      Requested: {formatDateOnly(req.requestedAt)} &bull; Due:{' '}
                      {formatDateOnly(req.dueDate)}
                      {req.returnedAt ? ` • Returned: ${formatDateOnly(req.returnedAt)}` : ''}
                    </p>
                  </div>

                  <div className="admin-row-actions">
                    {req.status === 'PENDING' && (
                      <>
                        <button
                          type="button"
                          className="btn-primary"
                          onClick={() => handleUpdateBorrowStatus(req.id, 'APPROVED')}
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => handleUpdateBorrowStatus(req.id, 'REJECTED')}
                        >
                          Reject
                        </button>
                      </>
                    )}
                    {(req.status === 'APPROVED' || req.status === 'OVERDUE') && (
                      <>
                        <button
                          type="button"
                          className="btn-primary"
                          onClick={() => handleUpdateBorrowStatus(req.id, 'RETURNED')}
                        >
                          Mark Returned
                        </button>
                        {req.status !== 'OVERDUE' && (
                          <button
                            type="button"
                            className="btn-secondary"
                            onClick={() => handleUpdateBorrowStatus(req.id, 'OVERDUE')}
                          >
                            Flag Overdue
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      ) : (
        <section className="panel-card">
          <div className="reading-list-toolbar">
            <h2 className="font-display" style={{ margin: 0 }}>
              All Study Space Reservations
            </h2>
          </div>

          {bookings.length === 0 ? (
            <p style={{ margin: 0, color: 'var(--text-muted)' }}>No space bookings recorded yet.</p>
          ) : (
            <div className="reading-items">
              {bookings.map((booking) => (
                <div key={booking.id} className="admin-row-card">
                  <div className="admin-row-info">
                    <span className={`status-pill status-${booking.status.toLowerCase()}`}>
                      {booking.status}
                    </span>
                    <h3 className="font-display" style={{ margin: '0.45rem 0 0.2rem' }}>
                      {booking.space?.name}
                    </h3>
                    <p className="booking-item-meta">
                      Patron: <strong>{booking.user?.name}</strong> ({booking.user?.email})
                    </p>
                    <p className="booking-item-meta">{formatUtcWindow(booking)}</p>
                    {booking.notes && <p className="booking-item-notes">{booking.notes}</p>}
                  </div>

                  <div className="admin-row-actions">
                    {booking.status !== 'CONFIRMED' && (
                      <button
                        type="button"
                        className="btn-primary"
                        onClick={() => handleUpdateBookingStatus(booking.id, 'CONFIRMED')}
                      >
                        Confirm
                      </button>
                    )}
                    {booking.status !== 'CANCELLED' && (
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => handleUpdateBookingStatus(booking.id, 'CANCELLED')}
                      >
                        Cancel
                      </button>
                    )}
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
