import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CalendarClock, CheckCircle2, MapPin, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

function formatDate(isoString) {
  if (!isoString) return '';
  return new Date(isoString).toISOString().split('T')[0];
}

function formatTime(isoString) {
  if (!isoString) return '';
  return new Date(isoString).toISOString().slice(11, 16);
}

export default function SpaceBookingPage() {
  const { token } = useAuth();
  const todayStr = new Date().toISOString().split('T')[0];

  const [spaces, setSpaces] = useState([]);
  const [spaceId, setSpaceId] = useState('');
  const [date, setDate] = useState(todayStr);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('11:00');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [spacesRes, bookingsRes] = await Promise.all([
        fetch(`${API_URL}/bookings/spaces`),
        fetch(`${API_URL}/bookings`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      if (!spacesRes.ok) {
        throw new Error('Failed to load study spaces from server.');
      }

      const spacesData = await spacesRes.json();
      setSpaces(Array.isArray(spacesData) ? spacesData : []);
      if (spacesData.length > 0) {
        setSpaceId((prev) => prev || spacesData[0].id);
      }

      if (bookingsRes.ok) {
        const bookingsData = await bookingsRes.json();
        setBookings(Array.isArray(bookingsData) ? bookingsData : []);
      }
    } catch (err) {
      setError(err.message || 'Unable to connect to the booking service.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setConfirmation(null);

    if (!spaceId || !date || !startTime || !endTime) {
      setError('Please select a study space, date, start time, and end time.');
      return;
    }

    if (endTime <= startTime) {
      setError('End time must be later than start time.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(`${API_URL}/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          spaceId,
          date,
          startTime,
          endTime,
          notes: notes.trim() || undefined,
        }),
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        const msg = Array.isArray(payload.message)
          ? payload.message.join(', ')
          : payload.message || 'Could not reserve space.';
        throw new Error(msg);
      }

      setConfirmation(payload);
      setNotes('');
      await loadData();
    } catch (err) {
      setError(err.message || 'Could not complete reservation.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelBooking = async (bookingId) => {
    setError('');
    try {
      const response = await fetch(`${API_URL}/bookings/${bookingId}/cancel`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.message || 'Failed to cancel booking.');
      }

      if (confirmation?.id === bookingId) {
        setConfirmation(null);
      }
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to cancel booking.');
    }
  };

  return (
    <div className="booking-layout">
      <section className="hero-banner" style={{ marginBottom: '1.75rem' }}>
        <span className="hero-eyebrow">
          <CalendarClock size={14} /> Protected Patron Reservation
        </span>
        <h1 className="font-display">Reserve a Library Space</h1>
        <p>
          Book quiet reading rooms, collaborative study pods, or archive labs with real-time
          conflict checking.
        </p>
      </section>

      <div className="booking-grid">
        <section className="panel-card">
          <h2 className="font-display" style={{ marginTop: 0 }}>
            New Space Reservation
          </h2>

          {error && (
            <div className="alert-banner error" role="alert">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          {confirmation && (
            <div className="alert-banner success" role="status">
              <CheckCircle2 size={18} />
              <span>
                Confirmed <strong>{confirmation.space?.name || 'Space'}</strong> on{' '}
                {formatDate(confirmation.date)} ({formatTime(confirmation.startTime)} –{' '}
                {formatTime(confirmation.endTime)}).
              </span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="stacked-form">
            <div className="form-field">
              <label htmlFor="booking-space">Study Space</label>
              <select
                id="booking-space"
                name="space"
                value={spaceId}
                onChange={(e) => setSpaceId(e.target.value)}
                disabled={loading || spaces.length === 0}
                required
              >
                {spaces.length === 0 ? (
                  <option value="">No spaces loaded</option>
                ) : (
                  spaces.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} (Capacity: {item.capacity})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="booking-date">Date</label>
              <input
                id="booking-date"
                name="date"
                type="date"
                min={todayStr}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>

            <div className="time-row">
              <div className="form-field">
                <label htmlFor="booking-start">Start Time</label>
                <input
                  id="booking-start"
                  name="startTime"
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  required
                />
              </div>

              <div className="form-field">
                <label htmlFor="booking-end">End Time</label>
                <input
                  id="booking-end"
                  name="endTime"
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="booking-notes">Session Purpose (Optional)</label>
              <input
                id="booking-notes"
                name="notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., Thesis review, group study..."
              />
            </div>

            <button
              type="submit"
              className="btn-primary form-submit-btn"
              disabled={submitting || loading || spaces.length === 0}
            >
              {submitting ? 'Checking Availability...' : 'Confirm Space Booking'}
            </button>
          </form>
        </section>

        <section className="panel-card">
          <h2 className="font-display" style={{ marginTop: 0 }}>
            Your Reservations ({bookings.length})
          </h2>

          {loading ? (
            <p style={{ color: 'var(--text-muted)', margin: 0 }}>Loading reservations...</p>
          ) : bookings.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', margin: 0 }}>
              You have no active space reservations yet. Submit the form to reserve a room.
            </p>
          ) : (
            <div className="bookings-list">
              {bookings.map((item) => (
                <div key={item.id} className="booking-item-card">
                  <div>
                    <div className="booking-item-title">
                      <MapPin size={15} />
                      <span>{item.space?.name || 'Study Space'}</span>
                      <span className={`status-pill status-${item.status.toLowerCase()}`}>
                        {item.status}
                      </span>
                    </div>
                    <p className="booking-item-meta">
                      {formatDate(item.date)} &bull; {formatTime(item.startTime)} –{' '}
                      {formatTime(item.endTime)} UTC
                    </p>
                    {item.notes && <p className="booking-item-notes">{item.notes}</p>}
                  </div>
                  {item.status !== 'CANCELLED' && (
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => handleCancelBooking(item.id)}
                      aria-label={`Cancel reservation for ${item.space?.name || 'space'}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
