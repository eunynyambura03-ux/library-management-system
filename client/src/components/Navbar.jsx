import {
  Bookmark,
  BookOpen,
  CalendarClock,
  LogIn,
  LogOut,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useReadingList } from '../context/ReadingListContext.jsx';

export default function Navbar() {
  const { readingList } = useReadingList();
  const { isAuthenticated, user, logoutSession } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logoutSession();
    navigate('/');
  };

  return (
    <header className="site-header">
      <div className="header-inner">
        <Link to="/" className="brand" aria-label="Library Hub Home">
          <span className="brand-mark">
            <BookOpen size={20} />
          </span>
          <div>
            <p className="brand-title font-display">Library Hub</p>
            <p className="brand-sub">Catalog &amp; Discovery Portal</p>
          </div>
        </Link>

        <nav className="nav-links" aria-label="Primary navigation">
          <NavLink
            to="/"
            end
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            Catalog
          </NavLink>

          <NavLink
            to="/spaces/book"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            <CalendarClock size={16} /> Book Space
          </NavLink>

          <NavLink
            to="/reading-list"
            className={({ isActive }) => `nav-link reading-list-link ${isActive ? 'active' : ''}`}
          >
            <Bookmark size={16} />
            <span>Reading List</span>
            <span className="count-badge" aria-label={`Reading list count: ${readingList.length}`}>
              {readingList.length}
            </span>
          </NavLink>

          {isAuthenticated && user?.role === 'LIBRARIAN' && (
            <NavLink
              to="/admin"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <ShieldCheck size={16} /> Admin
            </NavLink>
          )}

          {isAuthenticated ? (
            <div className="nav-auth-group">
              <span className="user-pill" title={user?.email || 'Authenticated user'}>
                <UserCheck size={15} />
                <span>{user?.name?.split(' ')[0] || 'Account'}</span>
              </span>
              <button
                type="button"
                className="btn-secondary nav-logout-btn"
                onClick={handleLogout}
              >
                <LogOut size={15} /> Logout
              </button>
            </div>
          ) : (
            <div className="nav-auth-group">
              <Link to="/login" className="nav-link">
                <LogIn size={16} /> Login
              </Link>
              <Link to="/register" className="btn-primary nav-register-btn">
                Register
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
