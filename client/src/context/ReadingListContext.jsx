import { createContext, useCallback, useContext, useEffect, useReducer } from 'react';

const GUEST_STORAGE_KEY = 'reading_list';
const USER_STORAGE_PREFIX = 'reading_list_user_';

export const ReadingListContext = createContext(null);

function readListFromStorage(storageKey) {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeListToStorage(storageKey, items) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

function initReadingList() {
  return readListFromStorage(GUEST_STORAGE_KEY);
}

function readingListReducer(state, action) {
  switch (action.type) {
    case 'ADD_BOOK': {
      const book = action.payload;
      if (!book || !book.id) return state;
      if (state.some((item) => item.id === book.id)) {
        return state;
      }
      return [...state, book];
    }
    case 'REMOVE_BOOK': {
      const bookId = action.payload;
      return state.filter((item) => item.id !== bookId);
    }
    case 'CLEAR_LIST': {
      return [];
    }
    case 'MERGE_GUEST_LIST': {
      const incoming = Array.isArray(action.payload) ? action.payload : [];
      const seen = new Set(state.map((item) => item.id));
      const merged = [...state];
      for (const book of incoming) {
        if (book && book.id && !seen.has(book.id)) {
          seen.add(book.id);
          merged.push(book);
        }
      }
      return merged;
    }
    default:
      return state;
  }
}

export function ReadingListProvider({ children }) {
  const [readingList, dispatch] = useReducer(readingListReducer, undefined, initReadingList);

  useEffect(() => {
    writeListToStorage(GUEST_STORAGE_KEY, readingList);
  }, [readingList]);

  const addBook = useCallback((book) => {
    dispatch({ type: 'ADD_BOOK', payload: book });
  }, []);

  const removeBook = useCallback((bookId) => {
    dispatch({ type: 'REMOVE_BOOK', payload: bookId });
  }, []);

  const clearList = useCallback(() => {
    dispatch({ type: 'CLEAR_LIST' });
  }, []);

  // Stretch: Merge guest localStorage reading list into user's account list on login
  const mergeGuestListOnLogin = useCallback(
    (user) => {
      if (!user || !user.id) return;
      const userKey = `${USER_STORAGE_PREFIX}${user.id}`;
      const accountSaved = readListFromStorage(userKey);
      const guestItems = readListFromStorage(GUEST_STORAGE_KEY);

      const mergedById = new Map();
      for (const item of accountSaved) {
        if (item?.id) mergedById.set(item.id, item);
      }
      for (const item of guestItems) {
        if (item?.id && !mergedById.has(item.id)) {
          mergedById.set(item.id, item);
        }
      }

      const mergedList = Array.from(mergedById.values());
      writeListToStorage(userKey, mergedList);
      writeListToStorage(GUEST_STORAGE_KEY, mergedList);
      dispatch({ type: 'MERGE_GUEST_LIST', payload: mergedList });
    },
    [],
  );

  const isInReadingList = useCallback(
    (bookId) => readingList.some((item) => item.id === bookId),
    [readingList],
  );

  return (
    <ReadingListContext.Provider
      value={{
        readingList,
        count: readingList.length,
        addBook,
        removeBook,
        clearList,
        mergeGuestListOnLogin,
        isInReadingList,
        dispatch,
      }}
    >
      {children}
    </ReadingListContext.Provider>
  );
}

export function useReadingList() {
  const context = useContext(ReadingListContext);
  if (!context) {
    throw new Error('useReadingList must be used within a ReadingListProvider');
  }
  return context;
}
