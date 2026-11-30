import { useCallback, useEffect, useState } from 'react';
import { ArrowUpDown, Library } from 'lucide-react';
import BookGrid from '../components/BookGrid.jsx';
import SearchBar from '../components/SearchBar.jsx';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export default function HomePage() {
  const [genres, setGenres] = useState([]);
  const [genreId, setGenreId] = useState('');
  const [search, setSearch] = useState('');
  const [sortOption, setSortOption] = useState('title:asc');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const controller = new AbortController();

    async function loadGenres() {
      try {
        const response = await fetch(`${API_URL}/genres`, { signal: controller.signal });
        if (response.ok) {
          const data = await response.json();
          setGenres(Array.isArray(data) ? data : data.data || []);
        }
      } catch (err) {
        if (err.name !== 'AbortError') {
          setGenres([]);
        }
      }
    }

    loadGenres();
    return () => controller.abort();
  }, []);

  const handleSearch = useCallback((query) => {
    setSearch((prev) => {
      if (prev !== query) {
        setPage(1);
      }
      return query;
    });
  }, []);

  const handleGenreChange = (nextGenreId) => {
    setGenreId(nextGenreId);
    setPage(1);
  };

  const handleSortChange = (nextSort) => {
    setSortOption(nextSort);
    setPage(1);
  };

  const handleResetFilters = () => {
    setGenreId('');
    setSearch('');
    setSortOption('title:asc');
    setPage(1);
  };

  const [sortBy, sortOrder] = sortOption.split(':');

  return (
    <div>
      <section className="hero-banner">
        <span className="hero-eyebrow">
          <Library size={14} /> Open Library Collection
        </span>
        <h1 className="font-display">Explore the Library Catalog</h1>
        <p>
          Browse curated works across technology, philosophy, fiction, and speculative classics.
          Filter by genre, search live by title or author, and check real-time shelf availability.
        </p>
      </section>

      <section className="controls-panel" aria-label="Catalog search and filters">
        <div className="controls-top-row">
          <SearchBar value={search} onSearch={handleSearch} />

          <div className="select-group">
            <label htmlFor="genre-select" className="sr-only" style={{ display: 'none' }}>
              Filter by genre
            </label>
            <select
              id="genre-select"
              className="control-select"
              value={genreId}
              onChange={(e) => handleGenreChange(e.target.value)}
              aria-label="Filter books by genre"
            >
              <option value="">All Genres</option>
              {genres.map((genre) => (
                <option key={genre.id} value={genre.id}>
                  {genre.name}
                </option>
              ))}
            </select>

            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
              <ArrowUpDown size={15} color="#64748b" aria-hidden="true" />
              <select
                id="sort-select"
                className="control-select"
                value={sortOption}
                onChange={(e) => handleSortChange(e.target.value)}
                aria-label="Sort books"
              >
                <option value="title:asc">Sort: Title (A-Z)</option>
                <option value="title:desc">Sort: Title (Z-A)</option>
                <option value="author:asc">Sort: Author (A-Z)</option>
                <option value="author:desc">Sort: Author (Z-A)</option>
              </select>
            </div>
          </div>
        </div>

        {genres.length > 0 && (
          <div className="genre-pills" role="group" aria-label="Quick genre filter">
            <button
              type="button"
              className={`genre-pill ${genreId === '' ? 'active' : ''}`}
              onClick={() => handleGenreChange('')}
            >
              All Genres
            </button>
            {genres.map((genre) => (
              <button
                key={genre.id}
                type="button"
                className={`genre-pill ${genreId === genre.id ? 'active' : ''}`}
                onClick={() => handleGenreChange(genre.id)}
              >
                {genre.name}
              </button>
            ))}
          </div>
        )}
      </section>

      <BookGrid
        genreId={genreId}
        search={search}
        sortBy={sortBy}
        sortOrder={sortOrder}
        page={page}
        limit={8}
        onPageChange={setPage}
        onResetFilters={handleResetFilters}
      />
    </div>
  );
}
