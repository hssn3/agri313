import React from 'react';
import type { DesignInfo } from '../types/index.js';
import { DESIGN_COLORS } from '../constants.js';
import { useBookRef, getBookPageUrl } from '../contexts/BookRefContext';

interface Props {
  design: DesignInfo;
  onClick: (id: string) => void;
  onQuickDemo?: (id: string) => void;
}

export const DesignCard: React.FC<Props> = ({ design, onClick, onQuickDemo }) => {
  const { showBookRef } = useBookRef();
  const c = DESIGN_COLORS[design.color] || DESIGN_COLORS.blue;
  return (
    <div
      onClick={() => onClick(design.id)}
      className={`cursor-pointer rounded-3xl border-2 p-6 flex flex-col gap-4 transition-all duration-200 hover:scale-[1.02] hover:shadow-xl ${c.bg} ${c.border} group`}
    >
      <div className="flex items-center justify-between">
        <span className="text-4xl">{design.icon}</span>
        <span className={`text-xs font-bold px-3 py-1 rounded-full ${c.badge}`}>
          {design.abbreviation}
        </span>
      </div>
      <div>
        <h3 className={`text-lg font-black ${c.text}`}>{design.title}</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{design.englishTitle}</p>
      </div>
      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed flex-1">
        {design.description}
      </p>

      {showBookRef && design.bookChapter && (
        <a
          href={getBookPageUrl(design.bookPage)}
          target="_blank"
          rel="noreferrer"
          onClick={e => e.stopPropagation()}
          className="pt-3 border-t border-slate-200/60 dark:border-slate-700/60 text-[11px] text-slate-600 dark:text-slate-300 flex flex-col gap-0.5 hover:opacity-80 transition-opacity"
        >
          <span className="font-bold text-emerald-800 dark:text-emerald-300">📖 {design.bookChapter} ↗</span>
          <span className="text-slate-400 dark:text-slate-400 text-[10px]">{design.bookPages}</span>
        </a>
      )}

      <div className="pt-2 flex flex-col gap-2 mt-auto">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onQuickDemo?.(design.id);
          }}
          className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs shadow-md transition-all hover:scale-[1.02] flex items-center justify-center gap-1.5"
        >
          <span>{showBookRef ? '⚡ اجرای فوری مثال کتاب (۱ کلیک)' : '⚡ اجرای فوری داده نمونه (۱ کلیک)'}</span>
        </button>
        <div className={`text-xs font-bold flex items-center justify-between ${c.text} pt-1`}>
          <span>ورود دادهٔ اختصاصی و تنظیم دستی</span>
          <span className="group-hover:translate-x-[-4px] transition-transform">←</span>
        </div>
      </div>
    </div>
  );
};
