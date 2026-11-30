import { useState } from 'react';
import { AlertCircle, CalendarClock, CheckCircle2, MapPin, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const STUDY_SPACES = [
  { id: 'quiet-reading-a', name: 'Quiet Reading Room A (Capacity: 12)' },
  { id: 'study-pod-1', name: 'Collaborative Study Pod 1 (Capacity: 4)' },
  { id: 'study-pod-2', name: 'Collaborative Study Pod 2 (Capacity: 6)' },
  { id: 'archive-lab', name: 'Multimedia & Archive Lab (Capacity: 8)' },
  { id: 'seminar-room', name: 'Faculty Seminar Room (Capacity: 16)' },
];

const BOOKINGS_STORAGE_KEY = 'space_bookings';

function loadSavedBookings() {
  try {
    const raw = localStorage.getItem(BOOKINGS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export default function SpaceBookingPage() {
  const { user } = useAuth();
  const todayStr = new Date().toISOString().split('T')[0];

  const [space, setSpace] = useState(STUDY_SPACES[0].id);
  const [date, setDate] = useState(todayStr);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('11:00');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState(null);
  const [bookings, setBookings] = useState(() => loadSavedBookings());

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    setConfirmation(null);

    if (!space || !date || !startTime || !endTime) {
      setError('Please select a study space, date, start time, and end time.');
      return;
    }

    if (endTime <= startTime) {
      setError('End time must be later than start time.');
      return;
    }

    const selectedSpace = STUDY_SPACES.find((s) => s.id === space);
    const newBooking = {
      id: `bk_${Date.now()}`,
      spaceId: space,
      spaceName: selectedSpace ? selectedSpace.name : space,
      date,
      startTime,
      endTime,
      notes: notes.trim(),
      bookedBy: user?.name || user?.email || 'Authenticated Patron',
      createdAt: new Date().toISOString(),
    };

    const updated = [newBooking, ...bookings];
    setBookings(updated);
    localStorage.setItem(BOOKINGS_STORAGE_KEY, JSON.stringify(updated));
    setConfirmation(newBooking);
    setNotes('');
  };

  const handleCancelBooking = (bookingId) => {
    const updated = bookings.filter((b) => b.id !== bookingId);
    setBookings(updated);
    localStorage.setItem(BOOKINGS_STORAGE_KEY, JSON.stringify(updated));
    if (confirmation?.id === bookingId) {
      setConfirmation(null);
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
          Book quiet reading rooms, collaborative study pods, or archive labs for your research
          sessions.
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
                Confirmed <strong>{confirmation.spaceName}</strong> on {confirmation.date} (
                {confirmation.startTime} – {confirmation.endTime}).
              </span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="stacked-form">
            <div className="form-field">
              <label htmlFor="booking-space">Study Space</label>
              <select
                id="booking-space"
                name="space"
                value={space}
                onChange={(e) => setSpace(e.target.value)}
                required
              >
                {STUDY_SPACES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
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

            <button type="submit" className="btn-primary form-submit-btn">
              Confirm Space Booking
            </button>
          </form>
        </section>

        <section className="panel-card">
          <h2 className="font-display" style={{ marginTop: 0 }}>
            Upcoming Reservations ({bookings.length})
          </h2>

          {bookings.length === 0 ? (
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
                      <span>{item.spaceName}</span>
                    </div>
                    <p className="booking-item-meta">
                      {item.date} &bull; {item.startTime} – {item.endTime}
                    </p>
                    {item.notes && <p className="booking-item-notes">{item.notes}</p>}
                  </div>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => handleCancelBooking(item.id)}
                    aria-label={`Cancel reservation for ${item.spaceName}`}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
