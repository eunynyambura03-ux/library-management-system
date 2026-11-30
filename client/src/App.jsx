import { BookOpen } from 'lucide-react';
import { Link, Route, Routes } from 'react-router-dom';
import BookDetail from './pages/BookDetail.jsx';
import HomePage from './pages/HomePage.jsx';

export default function App() {
  return (
    <div className="app-shell">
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
        </div>
      </header>

      <main className="page-container">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/books/:id" element={<BookDetail />} />
        </Routes>
      </main>
    </div>
  );
}
