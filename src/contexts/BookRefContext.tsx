import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { BOOK_URL } from '../services/apiBase';

const STORAGE_KEY = 'smartagri.showBookRef';
// در نسخه دیجیتال کتاب، صفحهٔ ۱ متن کتاب معادل برگ ۱۴ (pg14) است؛ بنابراین offset برابر ۱۳ است
const BOOK_PAGE_OFFSET = 13;

export function getBookPageUrl(page?: number): string {
  if (!page || !Number.isFinite(page) || page <= 0) return BOOK_URL;
  return `${BOOK_URL}#pg${Math.floor(page) + BOOK_PAGE_OFFSET}`;
}

interface BookRefContextValue {
  showBookRef: boolean;
  setShowBookRef: (val: boolean) => void;
  toggleBookRef: () => void;
  bookPageUrl: (page?: number) => string;
}

const BookRefContext = createContext<BookRefContextValue>({
  showBookRef: false,
  setShowBookRef: () => {},
  toggleBookRef: () => {},
  bookPageUrl: getBookPageUrl,
});

export const BookRefProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // همیشه در حالت پیش‌فرض بدون اشاره به کتاب نمایش داده می‌شود تا زمانی که کاربر کلید گوشه را بزند
  const [showBookRef, setShowBookRefState] = useState<boolean>(false);

  const setShowBookRef = useCallback((val: boolean) => {
    setShowBookRefState(val);
  }, []);

  const toggleBookRef = useCallback(() => {
    setShowBookRefState(prev => !prev);
  }, []);

  return (
    <BookRefContext.Provider
      value={{
        showBookRef,
        setShowBookRef,
        toggleBookRef,
        bookPageUrl: getBookPageUrl,
      }}
    >
      {children}
    </BookRefContext.Provider>
  );
};

export function useBookRef(): BookRefContextValue {
  return useContext(BookRefContext);
}

/** لینک مستقیم به صفحه متناظر در کتاب دیجیتال (فقط زمانی که حالت مراجع کتاب فعال است رندر می‌شود) */
export const BookRefBadge: React.FC<{
  label: string;
  page?: number;
  className?: string;
}> = ({ label, page, className = '' }) => {
  const { showBookRef, bookPageUrl } = useBookRef();
  if (!showBookRef) return null;

  return (
    <a
      href={bookPageUrl(page)}
      target="_blank"
      rel="noreferrer"
      onClick={(e) => e.stopPropagation()}
      title="مشاهده صفحه مرجع در کتاب دیجیتال"
      className={`inline-flex items-center gap-1 text-xs bg-emerald-50 hover:bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:hover:bg-emerald-900/70 dark:text-emerald-200 px-2 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-700 font-bold transition-colors ${className}`}
    >
      <span>📖</span>
      <span>{label}</span>
    </a>
  );
};

export const BookRefLink = BookRefBadge;

/** کلید شناور گوشه صفحه برای فعال/غیرفعال کردن نمایش مراجع کتاب در سراسر سامانه */
export const BookRefCornerToggle: React.FC = () => {
  const { showBookRef, toggleBookRef } = useBookRef();

  return (
    <div className="fixed bottom-4 left-4 z-40 no-print flex items-center gap-2">
      {showBookRef && (
        <a
          href={BOOK_URL}
          target="_blank"
          rel="noreferrer"
          title="باز کردن نسخه دیجیتال کتاب مرجع"
          className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-lg border border-emerald-500 transition-all hover:scale-105"
        >
          <span>📖</span>
          <span className="hidden sm:inline">کتاب دیجیتال</span>
        </a>
      )}
      <button
        type="button"
        onClick={toggleBookRef}
        aria-pressed={showBookRef}
        title={showBookRef ? 'مخفی‌کردن ارجاعات کتاب در کل سامانه' : 'نمایش ارجاعات فصل و صفحه کتاب مرجع'}
        className={`flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-black shadow-lg border backdrop-blur transition-all hover:scale-105 ${
          showBookRef
            ? 'bg-emerald-900/95 text-emerald-100 border-emerald-500'
            : 'bg-white/90 dark:bg-slate-900/90 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:border-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300'
        }`}
      >
        <span>{showBookRef ? '📚' : '🔖'}</span>
        <span>{showBookRef ? 'مراجع کتاب: روشن' : 'اشاره به کتاب'}</span>
        <span
          className={`w-2 h-2 rounded-full ${
            showBookRef ? 'bg-emerald-400 animate-pulse' : 'bg-slate-300 dark:bg-slate-600'
          }`}
        />
      </button>
    </div>
  );
};
