import React, { useEffect, useRef, useState } from 'react';
import { BookmarkItem, ThemeMode } from '../types';

interface MenuBarProps {
  theme: ThemeMode;
  bookmarks: BookmarkItem[];
  onSelectBookmark: (path: string) => void;
  onAddBookmark: () => void;
  onManageBookmarks: () => void;
  onSelectFilter: (pattern: string) => void;
  onCustomFilter: () => void;
  onShowShortcuts: () => void;
  onToggleTheme: () => void;
}

const PRESET_FILTERS: Array<{ label: string; pattern: string }> = [
  { label: 'All files (*)', pattern: '*' },
  { label: 'Images (*.png, *.jpg, *.jpeg, *.webp, *.svg)', pattern: '*.png,*.jpg,*.jpeg,*.webp,*.svg' },
  { label: 'Archives (*.zip, *.tar*, *.7z, *.rar)', pattern: '*.zip,*.tar*,*.7z,*.rar' },
  { label: 'CAD / Documents (*.step, *.stp, *.pdf, *.txt, *.md)', pattern: '*.step,*.stp,*.pdf,*.txt,*.md' },
];

export const MenuBar: React.FC<MenuBarProps> = ({
  theme,
  bookmarks,
  onSelectBookmark,
  onAddBookmark,
  onManageBookmarks,
  onSelectFilter,
  onCustomFilter,
  onShowShortcuts,
  onToggleTheme,
}) => {
  const [openMenu, setOpenMenu] = useState<'bookmarks' | 'filters' | 'help' | null>(null);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const isDark = theme === 'dark';
  const barBg = isDark ? 'bg-[#363a42] border-[#262930] text-[#e1e4ea]' : 'bg-[#eae9e6] border-[#c8c7c4] text-[#222222]';
  const menuBtnHover = isDark ? 'hover:bg-[#494f5a]' : 'hover:bg-[#dcdad6]';
  const menuBtnActive = isDark ? 'bg-[#4f6481] text-white' : 'bg-[#3584e4] text-white';
  const dropdownBg = isDark
    ? 'bg-[#3b4049] border-[#24272d] text-[#e4e7ec] shadow-lg'
    : 'bg-[#ffffff] border-[#bdbcb8] text-[#1e1e1e] shadow-lg';
  const itemHover = isDark ? 'hover:bg-[#4f6481] hover:text-white' : 'hover:bg-[#3584e4] hover:text-white';
  const sepClass = isDark ? 'border-t border-[#4b515d] my-1' : 'border-t border-[#deddd9] my-1';

  return (
    <div ref={barRef} className={`flex items-center justify-center h-7 border-b select-none z-30 ${barBg}`}>
      <div className="flex items-center gap-1 text-[13px]">
        {/* Bookmarks */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === 'bookmarks' ? null : 'bookmarks')}
            onMouseEnter={() => openMenu && setOpenMenu('bookmarks')}
            className={`px-3 py-0.5 rounded-[2px] cursor-pointer ${openMenu === 'bookmarks' ? menuBtnActive : menuBtnHover}`}
          >
            Bookmarks
          </button>
          {openMenu === 'bookmarks' && (
            <div className={`absolute left-0 top-full mt-0.5 min-w-56 py-1 border rounded-[3px] z-50 ${dropdownBg}`}>
              {bookmarks.map(([name, bmPath], idx) => (
                <button
                  key={`${bmPath}-${idx}`}
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onSelectBookmark(bmPath);
                  }}
                  className={`w-full text-left px-3 py-1 text-[12.5px] flex items-center justify-between gap-4 cursor-pointer ${itemHover}`}
                >
                  <span className="truncate">{name}</span>
                  <span className="text-[11px] opacity-60 truncate max-w-36">{bmPath}</span>
                </button>
              ))}
              <div className={sepClass} />
              <button
                type="button"
                onClick={() => {
                  setOpenMenu(null);
                  onAddBookmark();
                }}
                className={`w-full text-left px-3 py-1 text-[12.5px] cursor-pointer ${itemHover}`}
              >
                Add current folder (Ctrl+B)
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpenMenu(null);
                  onManageBookmarks();
                }}
                className={`w-full text-left px-3 py-1 text-[12.5px] cursor-pointer ${itemHover}`}
              >
                Manage bookmarks...
              </button>
            </div>
          )}
        </div>

        {/* Filters */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === 'filters' ? null : 'filters')}
            onMouseEnter={() => openMenu && setOpenMenu('filters')}
            className={`px-3 py-0.5 rounded-[2px] cursor-pointer ${openMenu === 'filters' ? menuBtnActive : menuBtnHover}`}
          >
            Filters
          </button>
          {openMenu === 'filters' && (
            <div className={`absolute left-0 top-full mt-0.5 min-w-72 py-1 border rounded-[3px] z-50 ${dropdownBg}`}>
              {PRESET_FILTERS.map((f) => (
                <button
                  key={f.pattern}
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onSelectFilter(f.pattern);
                  }}
                  className={`w-full text-left px-3 py-1 text-[12.5px] cursor-pointer ${itemHover}`}
                >
                  {f.label}
                </button>
              ))}
              <div className={sepClass} />
              <button
                type="button"
                onClick={() => {
                  setOpenMenu(null);
                  onCustomFilter();
                }}
                className={`w-full text-left px-3 py-1 text-[12.5px] cursor-pointer ${itemHover}`}
              >
                Custom filter... (Ctrl+G)
              </button>
            </div>
          )}
        </div>

        {/* Help */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === 'help' ? null : 'help')}
            onMouseEnter={() => openMenu && setOpenMenu('help')}
            className={`px-3 py-0.5 rounded-[2px] cursor-pointer ${openMenu === 'help' ? menuBtnActive : menuBtnHover}`}
          >
            Help
          </button>
          {openMenu === 'help' && (
            <div className={`absolute left-0 top-full mt-0.5 min-w-56 py-1 border rounded-[3px] z-50 ${dropdownBg}`}>
              <button
                type="button"
                onClick={() => {
                  setOpenMenu(null);
                  onShowShortcuts();
                }}
                className={`w-full text-left px-3 py-1 text-[12.5px] cursor-pointer ${itemHover}`}
              >
                Keyboard shortcuts (Ctrl+?)
              </button>
              <div className={sepClass} />
              <button
                type="button"
                onClick={() => {
                  setOpenMenu(null);
                  onToggleTheme();
                }}
                className={`w-full text-left px-3 py-1 text-[12.5px] cursor-pointer ${itemHover}`}
              >
                Switch to {isDark ? 'Light' : 'Dark'} Theme
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
