import { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';

export default function SearchBar({ value = '', onSearch }) {
  const [inputValue, setInputValue] = useState(value);

  useEffect(() => {
    setInputValue(value);
  }, [value]);

  useEffect(() => {
    const timer = setTimeout(() => {
      onSearch(inputValue.trim());
    }, 350);

    return () => clearTimeout(timer);
  }, [inputValue, onSearch]);

  return (
    <div className="search-wrapper">
      <Search size={18} className="search-icon" aria-hidden="true" />
      <input
        type="search"
        className="search-input"
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
        placeholder="Search catalog by title or author..."
        aria-label="Search books by title or author"
      />
      {inputValue && (
        <button
          type="button"
          className="search-clear-btn"
          onClick={() => setInputValue('')}
          aria-label="Clear search query"
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}
