import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, FileText, Folder, Home, Link2 } from 'lucide-react';
import { FileEntry, PanelSide, SortColumn, SortDirection, ThemeMode } from '../types';

interface FilePanelProps {
  side: PanelSide;
  theme: ThemeMode;
  isActive: boolean;
  currentPath: string;
  entries: FileEntry[];
  sortCol: SortColumn;
  sortDir: SortDirection;
  showHidden: boolean;
  selectedPaths: string[];
  cursorIndex: number;
  onActivate: (side: PanelSide) => void;
  onSortChange: (side: PanelSide, col: SortColumn) => void;
  onNavigate: (side: PanelSide, path: string) => void;
  onGoHome: (side: PanelSide) => void;
  onGoUp: (side: PanelSide) => void;
  onToggleHidden: (side: PanelSide) => void;
  onSelectionChange: (side: PanelSide, paths: string[], cursorIdx: number) => void;
  onOpenEntry: (side: PanelSide, entry: FileEntry) => void;
  panelContainerRef?: React.RefObject<HTMLDivElement | null>;
}

export const FilePanel: React.FC<FilePanelProps> = ({
  side,
  theme,
  isActive,
  currentPath,
  entries,
  sortCol,
  sortDir,
  showHidden,
  selectedPaths,
  cursorIndex,
  onActivate,
  onSortChange,
  onNavigate,
  onGoHome,
  onGoUp,
  onToggleHidden,
  onSelectionChange,
  onOpenEntry,
  panelContainerRef,
}) => {
  const [pathInput, setPathInput] = useState(currentPath);
  const [anchorIndex, setAnchorIndex] = useState<number>(0);
  const rowRefs = useRef<Array<HTMLTableRowElement | null>>([]);

  useEffect(() => {
    setPathInput(currentPath);
  }, [currentPath]);

  useEffect(() => {
    const rowEl = rowRefs.current[cursorIndex];
    if (rowEl) {
      rowEl.scrollIntoView({ block: 'nearest' });
    }
  }, [cursorIndex]);

  const handleRowClick = (e: React.MouseEvent, idx: number, entry: FileEntry) => {
    e.stopPropagation();
    onActivate(side);
    panelContainerRef?.current?.focus();

    if (e.shiftKey) {
      const start = Math.min(anchorIndex, idx);
      const end = Math.max(anchorIndex, idx);
      const rangePaths = entries
        .slice(start, end + 1)
        .filter((item) => item.name !== '..')
        .map((item) => item.fullPath);
      onSelectionChange(side, rangePaths, idx);
      return;
    }

    if (e.ctrlKey || e.metaKey) {
      setAnchorIndex(idx);
      if (entry.name === '..') {
        onSelectionChange(side, selectedPaths, idx);
        return;
      }
      const exists = selectedPaths.includes(entry.fullPath);
      const next = exists
        ? selectedPaths.filter((p) => p !== entry.fullPath)
        : [...selectedPaths, entry.fullPath];
      onSelectionChange(side, next, idx);
      return;
    }

    setAnchorIndex(idx);
    if (entry.name === '..') {
      onSelectionChange(side, [], idx);
    } else {
      onSelectionChange(side, [entry.fullPath], idx);
    }
  };

  const isDark = theme === 'dark';
  const wrapBg = isDark ? 'bg-[#383c44]' : 'bg-[#efeeec]';
  const btnClass = isDark
    ? 'bg-[#444953] hover:bg-[#505662] border-[#262930] text-[#e6e9ef]'
    : 'bg-[#f6f5f4] hover:bg-white border-[#c4c3bf] text-[#222222]';
  const hBtnActive = isDark
    ? 'bg-[#526987] border-[#262930] text-white'
    : 'bg-[#d5d4d0] border-[#a8a7a3] text-[#111111] font-semibold';
  const entryBase = isDark
    ? 'bg-[#343942] border-[#262930] text-[#e6e9ef]'
    : 'bg-[#ffffff] border-[#c4c3bf] text-[#1e1e1e]';
  const entryActiveBorder = isDark
    ? 'ring-1 ring-[#5c86bd] border-[#5c86bd] bg-[#3b4657]'
    : 'ring-1 ring-[#3584e4] border-[#3584e4] bg-[#eef5fd]';
  const tableWrap = isDark ? 'bg-[#333841] border-[#262930]' : 'bg-[#ffffff] border-[#c4c3bf]';
  const headerBg = isDark
    ? 'bg-[#3c414b] border-[#262930] text-[#cfd4dc] hover:bg-[#454b57]'
    : 'bg-[#f4f3f1] border-[#d3d2ce] text-[#444444] hover:bg-[#e8e7e4]';
  const rowText = isDark ? 'text-[#e3e6ec]' : 'text-[#1e1e1e]';
  const rowHover = isDark ? 'hover:bg-[#3f4654]' : 'hover:bg-[#f1f5fb]';
  const rowSelected = isDark
    ? 'bg-[#4e6480] text-white hover:bg-[#556d8c]'
    : 'bg-[#3584e4] text-white hover:bg-[#3584e4]';
  const rowCursor = isDark
    ? 'outline outline-1 -outline-offset-1 outline-[#7ea6d8]'
    : 'outline outline-1 -outline-offset-1 outline-[#1c6dd0]';

  const renderSortIcon = (col: SortColumn) => {
    if (sortCol !== col) return null;
    return sortDir === 'asc' ? (
      <ChevronDown className="w-3.5 h-3.5 inline ml-1 opacity-80" />
    ) : (
      <ChevronUp className="w-3.5 h-3.5 inline ml-1 opacity-80" />
    );
  };

  return (
    <div
      className={`flex-1 min-w-0 flex flex-col gap-[3px] p-1 ${wrapBg}`}
      onMouseDown={() => onActivate(side)}
    >
      {/* Top Path Bar */}
      <div className="flex items-center gap-[3px]">
        <button
          type="button"
          title="Home"
          onClick={() => {
            onActivate(side);
            onGoHome(side);
          }}
          className={`h-7 w-8 flex items-center justify-center border rounded-[3px] cursor-pointer shrink-0 ${btnClass}`}
        >
          <Home className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          title="Parent folder"
          onClick={() => {
            onActivate(side);
            onGoUp(side);
          }}
          className={`h-7 w-8 flex items-center justify-center border rounded-[3px] cursor-pointer shrink-0 ${btnClass}`}
        >
          <ChevronUp className="w-4 h-4" />
        </button>
        <form
          className="flex-1 min-w-0"
          onSubmit={(e) => {
            e.preventDefault();
            onActivate(side);
            onNavigate(side, pathInput.trim() || '/');
            panelContainerRef?.current?.focus();
          }}
        >
          <input
            type="text"
            value={pathInput}
            onFocus={() => onActivate(side)}
            onChange={(e) => setPathInput(e.target.value)}
            className={`w-full h-7 px-2 text-[12.5px] border rounded-[3px] outline-none selectable-text ${entryBase} ${
              isActive ? entryActiveBorder : ''
            }`}
            aria-label={`${side} panel path`}
          />
        </form>
        <button
          type="button"
          title="Show/Hide Hidden Files (Ctrl+H)"
          onClick={() => {
            onActivate(side);
            onToggleHidden(side);
          }}
          className={`h-7 w-8 flex items-center justify-center border rounded-[3px] text-[12.5px] cursor-pointer shrink-0 ${
            showHidden ? hBtnActive : btnClass
          }`}
        >
          H
        </button>
      </div>

      {/* File List Table */}
      <div
        ref={panelContainerRef}
        tabIndex={0}
        onFocus={() => onActivate(side)}
        className={`flex-1 min-h-0 overflow-auto border rounded-[2px] outline-none ${tableWrap}`}
      >
        <table className="w-full border-collapse table-fixed text-[12.5px]">
          <thead className="sticky top-0 z-10">
            <tr>
              <th
                onClick={() => {
                  onActivate(side);
                  onSortChange(side, 'name');
                }}
                className={`text-left font-normal px-2 py-[3px] border-b border-r cursor-pointer select-none ${headerBg}`}
              >
                <div className="flex items-center justify-between">
                  <span>Filename</span>
                  {renderSortIcon('name')}
                </div>
              </th>
              <th
                onClick={() => {
                  onActivate(side);
                  onSortChange(side, 'ext');
                }}
                className={`w-[58px] text-left font-normal px-2 py-[3px] border-b border-r cursor-pointer select-none ${headerBg}`}
              >
                <div className="flex items-center justify-between">
                  <span>Ext</span>
                  {renderSortIcon('ext')}
                </div>
              </th>
              <th
                onClick={() => {
                  onActivate(side);
                  onSortChange(side, 'size');
                }}
                className={`w-[72px] text-right font-normal px-2 py-[3px] border-b border-r cursor-pointer select-none ${headerBg}`}
              >
                <div className="flex items-center justify-end">
                  <span>Size</span>
                  {renderSortIcon('size')}
                </div>
              </th>
              <th
                onClick={() => {
                  onActivate(side);
                  onSortChange(side, 'modified');
                }}
                className={`w-[136px] text-left font-normal px-2 py-[3px] border-b cursor-pointer select-none ${headerBg}`}
              >
                <div className="flex items-center justify-between">
                  <span>Modified</span>
                  {renderSortIcon('modified')}
                </div>
              </th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry, idx) => {
              const isSelected = entry.name !== '..' && selectedPaths.includes(entry.fullPath);
              const isCursor = isActive && cursorIndex === idx;
              return (
                <tr
                  key={`${entry.fullPath}-${entry.name}`}
                  ref={(el) => {
                    rowRefs.current[idx] = el;
                  }}
                  onClick={(e) => handleRowClick(e, idx, entry)}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    onActivate(side);
                    onOpenEntry(side, entry);
                  }}
                  className={`cursor-default ${isSelected ? rowSelected : `${rowText} ${rowHover}`} ${
                    isCursor && !isSelected ? rowCursor : ''
                  }`}
                >
                  <td className="px-2 py-[2px] truncate">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {entry.isDir ? (
                        <Folder className="w-3.5 h-3.5 shrink-0 fill-current opacity-85" />
                      ) : (
                        <FileText className="w-3.5 h-3.5 shrink-0 opacity-80" />
                      )}
                      <span className="truncate">{entry.name}</span>
                      {entry.isSymlink && <Link2 className="w-3 h-3 shrink-0 opacity-70" />}
                    </div>
                  </td>
                  <td className="px-2 py-[2px] truncate">{entry.ext}</td>
                  <td className="px-2 py-[2px] text-right tabular-nums">{entry.sizeStr}</td>
                  <td className="px-2 py-[2px] tabular-nums whitespace-nowrap">{entry.modified}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
