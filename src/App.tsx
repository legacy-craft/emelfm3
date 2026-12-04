import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from './api';
import { CentralActions } from './components/CentralActions';
import { FilePanel } from './components/FilePanel';
import { MenuBar } from './components/MenuBar';
import {
  ConfirmModal,
  InfoModal,
  ManageBookmarksModal,
  MessageModal,
  PromptModal,
  ViewModal,
} from './components/Modals';
import {
  BookmarkItem,
  FileEntry,
  FileInfo,
  PanelSide,
  SortColumn,
  SortDirection,
  ThemeMode,
} from './types';

type ActiveModal =
  | { type: 'error'; message: string }
  | { type: 'info'; info: FileInfo }
  | { type: 'view'; name: string; path: string; content: string; truncated: boolean }
  | { type: 'prompt'; title: string; label?: string; defaultValue: string; action: 'find' | 'newfile' | 'mkdir' | 'rename' | 'filter'; targetPath?: string }
  | { type: 'confirmDelete'; items: string[] }
  | { type: 'manageBookmarks' }
  | { type: 'shortcuts' }
  | null;

interface PanelState {
  path: string;
  entries: FileEntry[];
  showHidden: boolean;
  filter: string;
  selectedPaths: string[];
  cursorIndex: number;
  sortCol: SortColumn;
  sortDir: SortDirection;
}

const initialPanel = (defaultPath: string): PanelState => ({
  path: defaultPath,
  entries: [],
  showHidden: false,
  filter: '*',
  selectedPaths: [],
  cursorIndex: 0,
  sortCol: 'name',
  sortDir: 'asc',
});

function sortEntries(entries: FileEntry[], sortCol: SortColumn, sortDir: SortDirection): FileEntry[] {
  const copy = [...entries];
  copy.sort((a, b) => {
    if (a.name === '..') return sortDir === 'asc' ? -1 : 1;
    if (b.name === '..') return sortDir === 'asc' ? 1 : -1;

    if (a.isDir && !b.isDir) return -1;
    if (!a.isDir && b.isDir) return 1;

    let res = 0;
    if (sortCol === 'ext') {
      res = a.ext.toLowerCase().localeCompare(b.ext.toLowerCase());
    } else if (sortCol === 'size') {
      res = a.rawSize - b.rawSize;
    } else if (sortCol === 'modified') {
      res = a.rawMtime - b.rawMtime;
    } else {
      res = a.name.toLowerCase().localeCompare(b.name.toLowerCase());
    }

    if (res === 0) {
      res = a.name.toLowerCase().localeCompare(b.name.toLowerCase());
    }

    return sortDir === 'desc' ? -res : res;
  });
  return copy;
}

const SHORTCUTS_TEXT =
  'emelFM3 - Orthodox File Manager Shortcuts:\n\n' +
  'F1 / Ctrl+L : Refresh both panels\n' +
  'F2 : File Info details\n' +
  'F3 / Ctrl+F : Find files recursively\n' +
  'Shift+F4 : Create New File\n' +
  'F4 : View file content\n' +
  'F5 : Copy selected items\n' +
  'F6 / Ctrl+M : Move selected items\n' +
  'F7 / Ctrl+D : Create new directory (MkDir)\n' +
  'F8 / Delete : Delete selected items\n' +
  'Enter / Right : Enter directory or open file\n' +
  'BackSpace / Left : Go to parent directory (..)\n' +
  'Tab / Space : Switch active panel\n' +
  'Insert / Ctrl+T : Select current item & move down\n' +
  'Home : Go to Home directory\n' +
  'Ctrl+R : Rename selected item\n' +
  'Ctrl+S : Create Symbolic Link\n' +
  'Ctrl+X : Sync active to destination\n' +
  'Ctrl+H : Toggle hidden files\n' +
  'Ctrl+W : Show/Hide terminal output box\n' +
  'Ctrl+Z : Focus command entry bar\n' +
  'Ctrl+B : Add current folder to bookmarks\n' +
  'Ctrl+G : Apply custom file filter\n' +
  'Escape : Return focus to active panel\n' +
  'Ctrl+? : Show this help';

export function App() {
  const [theme, setTheme] = useState<ThemeMode>('dark');
  const [homeDir, setHomeDir] = useState('/tmp/emelfm3-demo');
  const [username, setUsername] = useState('user');
  const [hostname, setHostname] = useState('localhost');
  const [activeSide, setActiveSide] = useState<PanelSide>('left');
  const [left, setLeft] = useState<PanelState>(() => initialPanel('/tmp/emelfm3-demo'));
  const [right, setRight] = useState<PanelState>(() => initialPanel('/'));
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);
  const [modal, setModal] = useState<ActiveModal>(null);

  const [bottomVisible, setBottomVisible] = useState(true);
  const [bottomHeight, setBottomHeight] = useState(175);
  const [termOutput, setTermOutput] = useState('');
  const [cmdInput, setCmdInput] = useState('');

  const leftListRef = useRef<HTMLDivElement>(null);
  const rightListRef = useRef<HTMLDivElement>(null);
  const cmdInputRef = useRef<HTMLInputElement>(null);
  const termPreRef = useRef<HTMLPreElement>(null);
  const draggingRef = useRef(false);

  const leftSorted = useMemo(() => sortEntries(left.entries, left.sortCol, left.sortDir), [left.entries, left.sortCol, left.sortDir]);
  const rightSorted = useMemo(() => sortEntries(right.entries, right.sortCol, right.sortDir), [right.entries, right.sortCol, right.sortDir]);

  const appendTerm = useCallback((text: string) => {
    setTermOutput((prev) => prev + text);
  }, []);

  useEffect(() => {
    if (termPreRef.current) {
      termPreRef.current.scrollTop = termPreRef.current.scrollHeight;
    }
  }, [termOutput]);

  const loadDirectory = useCallback(
    async (side: PanelSide, targetPath: string, overrideHidden?: boolean, overrideFilter?: string) => {
      const currentPanel = side === 'left' ? left : right;
      const showHidden = overrideHidden !== undefined ? overrideHidden : currentPanel.showHidden;
      const filter = overrideFilter !== undefined ? overrideFilter : currentPanel.filter;
      try {
        const res = await api.list(targetPath, showHidden, filter);
        const updater = (prev: PanelState): PanelState => ({
          ...prev,
          path: res.path,
          entries: res.entries,
          showHidden,
          filter,
          selectedPaths: [],
          cursorIndex: 0,
        });
        if (side === 'left') setLeft(updater);
        else setRight(updater);
      } catch (err) {
        setModal({ type: 'error', message: err instanceof Error ? err.message : 'Failed to load directory' });
      }
    },
    [left, right]
  );

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const initData = await api.init();
        if (!mounted) return;
        setHomeDir(initData.homeDir);
        setUsername(initData.username);
        setHostname(initData.hostname);
        setBookmarks(initData.bookmarks);

        const [lRes, rRes] = await Promise.all([
          api.list(initData.leftDefault, false, '*'),
          api.list(initData.rightDefault, false, '*'),
        ]);
        if (!mounted) return;
        setLeft((prev) => ({ ...prev, path: lRes.path, entries: lRes.entries }));
        setRight((prev) => ({ ...prev, path: rRes.path, entries: rRes.entries }));
        leftListRef.current?.focus();
      } catch (err) {
        if (mounted) {
          setModal({ type: 'error', message: err instanceof Error ? err.message : 'Initialization failed' });
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const activePanel = activeSide === 'left' ? left : right;
  const activeSorted = activeSide === 'left' ? leftSorted : rightSorted;
  const otherSide: PanelSide = activeSide === 'left' ? 'right' : 'left';
  const otherPanel = otherSide === 'left' ? left : right;

  const refreshBoth = useCallback(async () => {
    await Promise.all([
      loadDirectory('left', left.path, left.showHidden, left.filter),
      loadDirectory('right', right.path, right.showHidden, right.filter),
    ]);
  }, [left.path, left.showHidden, left.filter, right.path, right.showHidden, right.filter, loadDirectory]);

  const handleSortChange = useCallback((side: PanelSide, col: SortColumn) => {
    const updater = (prev: PanelState): PanelState => {
      if (prev.sortCol === col) {
        return { ...prev, sortDir: prev.sortDir === 'asc' ? 'desc' : 'asc' };
      }
      return { ...prev, sortCol: col, sortDir: 'asc' };
    };
    if (side === 'left') setLeft(updater);
    else setRight(updater);
  }, []);

  const handleSelectionChange = useCallback((side: PanelSide, paths: string[], cursorIdx: number) => {
    const updater = (prev: PanelState): PanelState => ({
      ...prev,
      selectedPaths: paths,
      cursorIndex: cursorIdx,
    });
    if (side === 'left') setLeft(updater);
    else setRight(updater);
  }, []);

  const handleToggleHidden = useCallback(
    (side: PanelSide) => {
      const panel = side === 'left' ? left : right;
      loadDirectory(side, panel.path, !panel.showHidden, panel.filter);
    },
    [left, right, loadDirectory]
  );

  const handleGoUp = useCallback(
    (side: PanelSide) => {
      const panel = side === 'left' ? left : right;
      const parentEntry = panel.entries.find((e) => e.name === '..');
      if (parentEntry) {
        loadDirectory(side, parentEntry.fullPath, panel.showHidden, panel.filter);
      }
    },
    [left, right, loadDirectory]
  );

  const handleGoHome = useCallback(
    (side: PanelSide) => {
      const panel = side === 'left' ? left : right;
      loadDirectory(side, homeDir, panel.showHidden, panel.filter);
    },
    [homeDir, left, right, loadDirectory]
  );

  const handleOpenEntry = useCallback(
    async (side: PanelSide, entry: FileEntry) => {
      if (entry.isDir) {
        const panel = side === 'left' ? left : right;
        await loadDirectory(side, entry.fullPath, panel.showHidden, panel.filter);
      } else {
        try {
          const data = await api.view(entry.fullPath);
          setModal({ type: 'view', ...data });
        } catch (err) {
          setModal({ type: 'error', message: err instanceof Error ? err.message : 'Cannot open file' });
        }
      }
    },
    [left, right, loadDirectory]
  );

  const handleInfo = useCallback(async () => {
    if (activePanel.selectedPaths.length !== 1) {
      setModal({ type: 'error', message: 'Please select exactly one item.' });
      return;
    }
    try {
      const info = await api.info(activePanel.selectedPaths[0]);
      setModal({ type: 'info', info });
    } catch (err) {
      setModal({ type: 'error', message: err instanceof Error ? err.message : 'Failed to inspect item' });
    }
  }, [activePanel.selectedPaths]);

  const handleView = useCallback(async () => {
    if (activePanel.selectedPaths.length !== 1) {
      setModal({ type: 'error', message: 'Please select exactly one file to view.' });
      return;
    }
    try {
      const data = await api.view(activePanel.selectedPaths[0]);
      setModal({ type: 'view', ...data });
    } catch (err) {
      setModal({ type: 'error', message: err instanceof Error ? err.message : 'Cannot view item' });
    }
  }, [activePanel.selectedPaths]);

  const handleOpenWith = useCallback(() => {
    if (activePanel.selectedPaths.length !== 1) {
      setModal({ type: 'error', message: 'Please select exactly one file.' });
      return;
    }
    const target = activePanel.selectedPaths[0];
    const entry = activePanel.entries.find((e) => e.fullPath === target);
    if (entry?.isDir) return;
    const link = document.createElement('a');
    link.href = `/api/download?path=${encodeURIComponent(target)}`;
    link.download = entry?.name || 'file';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [activePanel.selectedPaths, activePanel.entries]);

  const handleCopy = useCallback(async () => {
    if (activePanel.selectedPaths.length === 0) return;
    try {
      await api.copy(activePanel.selectedPaths, otherPanel.path);
      await refreshBoth();
    } catch (err) {
      setModal({ type: 'error', message: err instanceof Error ? err.message : 'Copy failed' });
    }
  }, [activePanel.selectedPaths, otherPanel.path, refreshBoth]);

  const handleMove = useCallback(async () => {
    if (activePanel.selectedPaths.length === 0) return;
    try {
      await api.move(activePanel.selectedPaths, otherPanel.path);
      await refreshBoth();
    } catch (err) {
      setModal({ type: 'error', message: err instanceof Error ? err.message : 'Move failed' });
    }
  }, [activePanel.selectedPaths, otherPanel.path, refreshBoth]);

  const handleDeleteRequest = useCallback(() => {
    if (activePanel.selectedPaths.length === 0) return;
    setModal({ type: 'confirmDelete', items: activePanel.selectedPaths });
  }, [activePanel.selectedPaths]);

  const handleRenameRequest = useCallback(() => {
    if (activePanel.selectedPaths.length !== 1) {
      setModal({ type: 'error', message: 'Please select exactly one item to rename.' });
      return;
    }
    const target = activePanel.selectedPaths[0];
    const parts = target.split('/');
    const oldName = parts[parts.length - 1] || target;
    setModal({ type: 'prompt', title: 'Rename', defaultValue: oldName, action: 'rename', targetPath: target });
  }, [activePanel.selectedPaths]);

  const handleSymLink = useCallback(async () => {
    if (activePanel.selectedPaths.length !== 1) {
      setModal({ type: 'error', message: 'Please select exactly one item to symlink.' });
      return;
    }
    try {
      await api.symlink(activePanel.selectedPaths[0], otherPanel.path);
      await refreshBoth();
    } catch (err) {
      setModal({ type: 'error', message: err instanceof Error ? err.message : 'SymLink failed' });
    }
  }, [activePanel.selectedPaths, otherPanel.path, refreshBoth]);

  const handleSync = useCallback(async () => {
    try {
      await api.sync(activePanel.path, otherPanel.path);
      await refreshBoth();
    } catch (err) {
      setModal({ type: 'error', message: err instanceof Error ? err.message : 'Sync failed' });
    }
  }, [activePanel.path, otherPanel.path, refreshBoth]);

  const handleAddBookmark = useCallback(async () => {
    const currPath = activePanel.path;
    const base = currPath === '/' ? 'Root (/)' : currPath.split('/').filter(Boolean).pop() || currPath;
    const next: BookmarkItem[] = [...bookmarks, [base, currPath]];
    try {
      const res = await api.saveBookmarks(next);
      setBookmarks(res.bookmarks);
    } catch (err) {
      setModal({ type: 'error', message: err instanceof Error ? err.message : 'Failed to save bookmark' });
    }
  }, [activePanel.path, bookmarks]);

  const handleRemoveBookmark = useCallback(
    async (bmPath: string) => {
      const next = bookmarks.filter((b) => b[1] !== bmPath);
      try {
        const res = await api.saveBookmarks(next);
        setBookmarks(res.bookmarks);
      } catch (err) {
        setModal({ type: 'error', message: err instanceof Error ? err.message : 'Failed to remove bookmark' });
      }
    },
    [bookmarks]
  );

  const runShellCommand = useCallback(
    async (cmd: string) => {
      if (!cmd.trim()) return;
      setBottomVisible(true);
      const cwd = activePanel.path;
      try {
        const res = await api.exec(cmd, cwd);
        appendTerm(`${username}@${hostname} $ ${cmd}\n${res.output}\n----end-of-output----\n`);
        await refreshBoth();
      } catch (err) {
        appendTerm(`${username}@${hostname} $ ${cmd}\n${err instanceof Error ? err.message : 'Error'}\n----end-of-output----\n`);
      }
    },
    [activePanel.path, username, hostname, appendTerm, refreshBoth]
  );

  const handlePromptConfirm = async (val: string) => {
    if (modal?.type !== 'prompt') return;
    const { action, targetPath } = modal;
    setModal(null);
    const trimmed = val.trim();
    if (!trimmed) return;

    try {
      if (action === 'find') {
        setBottomVisible(true);
        const res = await api.find(activePanel.path, trimmed);
        const summary = res.found.length > 0 ? res.found.join('\n') : '(no matches)';
        const truncNote = res.truncated ? '\n... (truncated at 500 matches)' : '';
        appendTerm(`Find '${trimmed}' in ${res.dir}:\n${summary}${truncNote}\n----end-of-output----\n`);
      } else if (action === 'newfile') {
        const created = await api.newfile(activePanel.path, trimmed);
        await refreshBoth();
        const viewed = await api.view(created.filepath);
        setModal({ type: 'view', ...viewed });
      } else if (action === 'mkdir') {
        await api.mkdir(activePanel.path, trimmed);
        await refreshBoth();
      } else if (action === 'rename' && targetPath) {
        await api.rename(targetPath, trimmed);
        await refreshBoth();
      } else if (action === 'filter') {
        await loadDirectory(activeSide, activePanel.path, activePanel.showHidden, trimmed);
      }
    } catch (err) {
      setModal({ type: 'error', message: err instanceof Error ? err.message : 'Action failed' });
    }
  };

  // Global keyboard shortcuts matching emelFM3
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput = target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';

      if (modal) {
        if (e.key === 'Escape') {
          e.preventDefault();
          setModal(null);
        }
        return;
      }

      if (isInput) {
        if (e.key === 'Escape') {
          e.preventDefault();
          (activeSide === 'left' ? leftListRef.current : rightListRef.current)?.focus();
          return;
        }
        if (!e.ctrlKey && !e.shiftKey && ['F1', 'F2', 'F3', 'F5', 'F6', 'F7', 'F8'].includes(e.key)) {
          // allow F-keys through
        } else {
          return;
        }
      }

      const key = e.key;
      const lower = key.toLowerCase();
      const ctrl = e.ctrlKey || e.metaKey;

      if (key === 'Escape') {
        e.preventDefault();
        (activeSide === 'left' ? leftListRef.current : rightListRef.current)?.focus();
      } else if (key === 'F1' || (ctrl && lower === 'l')) {
        e.preventDefault();
        refreshBoth();
      } else if (key === 'F2') {
        e.preventDefault();
        handleInfo();
      } else if (key === 'F3' || (ctrl && lower === 'f')) {
        e.preventDefault();
        setModal({ type: 'prompt', title: 'Find Files', defaultValue: '', action: 'find' });
      } else if (key === 'F4' && e.shiftKey) {
        e.preventDefault();
        setModal({ type: 'prompt', title: 'New File', defaultValue: 'new_file.txt', action: 'newfile' });
      } else if (key === 'F4') {
        e.preventDefault();
        handleView();
      } else if (key === 'F5') {
        e.preventDefault();
        handleCopy();
      } else if (key === 'F6' || (ctrl && lower === 'm')) {
        e.preventDefault();
        handleMove();
      } else if (key === 'F7' || (ctrl && lower === 'd')) {
        e.preventDefault();
        setModal({ type: 'prompt', title: 'New Directory', defaultValue: 'new_folder', action: 'mkdir' });
      } else if (key === 'F8' || key === 'Delete') {
        e.preventDefault();
        handleDeleteRequest();
      } else if (key === 'Tab' || key === ' ') {
        e.preventDefault();
        setActiveSide(otherSide);
        (otherSide === 'left' ? leftListRef.current : rightListRef.current)?.focus();
      } else if (key === 'ArrowDown') {
        e.preventDefault();
        if (activeSorted.length === 0) return;
        const nextIdx = Math.min(activeSorted.length - 1, activePanel.cursorIndex + 1);
        const entry = activeSorted[nextIdx];
        handleSelectionChange(activeSide, entry.name === '..' ? [] : [entry.fullPath], nextIdx);
      } else if (key === 'ArrowUp') {
        e.preventDefault();
        if (activeSorted.length === 0) return;
        const nextIdx = Math.max(0, activePanel.cursorIndex - 1);
        const entry = activeSorted[nextIdx];
        handleSelectionChange(activeSide, entry.name === '..' ? [] : [entry.fullPath], nextIdx);
      } else if (key === 'Insert' || (ctrl && lower === 't')) {
        e.preventDefault();
        if (activeSorted.length === 0) return;
        const cur = activeSorted[activePanel.cursorIndex];
        const nextPaths = new Set(activePanel.selectedPaths);
        if (cur && cur.name !== '..') {
          if (nextPaths.has(cur.fullPath)) nextPaths.delete(cur.fullPath);
          else nextPaths.add(cur.fullPath);
        }
        const nextIdx = Math.min(activeSorted.length - 1, activePanel.cursorIndex + 1);
        handleSelectionChange(activeSide, Array.from(nextPaths), nextIdx);
      } else if (key === 'Enter' || key === 'ArrowRight') {
        e.preventDefault();
        const targetEntry =
          activeSorted[activePanel.cursorIndex] ||
          activeSorted.find((item) => item.fullPath === activePanel.selectedPaths[0]);
        if (targetEntry) {
          handleOpenEntry(activeSide, targetEntry);
        }
      } else if (key === 'Backspace' || key === 'ArrowLeft') {
        e.preventDefault();
        handleGoUp(activeSide);
      } else if (key === 'Home') {
        e.preventDefault();
        handleGoHome(activeSide);
      } else if (ctrl && lower === 'r') {
        e.preventDefault();
        handleRenameRequest();
      } else if (ctrl && lower === 's') {
        e.preventDefault();
        handleSymLink();
      } else if (ctrl && lower === 'x') {
        e.preventDefault();
        handleSync();
      } else if (ctrl && lower === 'h') {
        e.preventDefault();
        handleToggleHidden(activeSide);
      } else if (ctrl && lower === 'w') {
        e.preventDefault();
        setBottomVisible((v) => !v);
      } else if (ctrl && lower === 'z') {
        e.preventDefault();
        setBottomVisible(true);
        setTimeout(() => cmdInputRef.current?.focus(), 0);
      } else if (ctrl && lower === 'b') {
        e.preventDefault();
        handleAddBookmark();
      } else if (ctrl && lower === 'g') {
        e.preventDefault();
        setModal({ type: 'prompt', title: 'Custom Filter', defaultValue: activePanel.filter, action: 'filter' });
      } else if ((ctrl && key === '?') || (ctrl && e.shiftKey && key === '/')) {
        e.preventDefault();
        setModal({ type: 'shortcuts' });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    modal,
    activeSide,
    otherSide,
    activePanel,
    activeSorted,
    refreshBoth,
    handleInfo,
    handleView,
    handleCopy,
    handleMove,
    handleDeleteRequest,
    handleSelectionChange,
    handleOpenEntry,
    handleGoUp,
    handleGoHome,
    handleRenameRequest,
    handleSymLink,
    handleSync,
    handleToggleHidden,
    handleAddBookmark,
  ]);

  // Vertical splitter drag handling
  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => {
      if (!draggingRef.current) return;
      const newHeight = Math.max(90, Math.min(window.innerHeight - 220, window.innerHeight - e.clientY - 24));
      setBottomHeight(newHeight);
    };
    const onMouseUp = () => {
      draggingRef.current = false;
    };
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, []);

  const isDark = theme === 'dark';
  const rootBg = isDark ? 'bg-[#383c44] text-[#e4e7ec]' : 'bg-[#efeeec] text-[#1e1e1e]';
  const panedGrip = isDark ? 'bg-[#2a2d34] hover:bg-[#4f6481]' : 'bg-[#c8c7c4] hover:bg-[#9bbce8]';
  const termBg = isDark ? 'bg-[#333841] border-[#262930] text-[#e0e4eb]' : 'bg-[#ffffff] border-[#c4c3bf] text-[#1e1e1e]';
  const cmdInputClass = isDark
    ? 'bg-[#343942] border-[#262930] text-[#e6e9ef] focus:border-[#5c86bd]'
    : 'bg-[#ffffff] border-[#c4c3bf] text-[#1e1e1e] focus:border-[#3584e4]';
  const qBtnClass = isDark
    ? 'bg-[#444953] hover:bg-[#505662] border-[#262930] text-[#e6e9ef]'
    : 'bg-[#f6f5f4] hover:bg-white border-[#c4c3bf] text-[#222222]';
  const statusBg = isDark
    ? 'bg-[#363a42] border-[#262930] text-[#d5d9e0]'
    : 'bg-[#eae9e6] border-[#c8c7c4] text-[#2e2e2e]';

  const bottomHeightClass =
    bottomHeight <= 110
      ? 'h-24'
      : bottomHeight <= 145
        ? 'h-36'
        : bottomHeight <= 185
          ? 'h-44'
          : bottomHeight <= 230
            ? 'h-56'
            : bottomHeight <= 280
              ? 'h-68'
              : 'h-80';

  return (
    <div className={`h-screen w-screen flex flex-col overflow-hidden ${rootBg}`}>
      {/* Centered Menu Bar */}
      <MenuBar
        theme={theme}
        bookmarks={bookmarks}
        onSelectBookmark={(bmPath) => loadDirectory(activeSide, bmPath)}
        onAddBookmark={handleAddBookmark}
        onManageBookmarks={() => setModal({ type: 'manageBookmarks' })}
        onSelectFilter={(pattern) => loadDirectory(activeSide, activePanel.path, activePanel.showHidden, pattern)}
        onCustomFilter={() =>
          setModal({ type: 'prompt', title: 'Custom Filter', defaultValue: activePanel.filter, action: 'filter' })
        }
        onShowShortcuts={() => setModal({ type: 'shortcuts' })}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
      />

      {/* Top Dual-Pane Area + Central Action Column */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        <FilePanel
          side="left"
          theme={theme}
          isActive={activeSide === 'left'}
          currentPath={left.path}
          entries={leftSorted}
          sortCol={left.sortCol}
          sortDir={left.sortDir}
          showHidden={left.showHidden}
          selectedPaths={left.selectedPaths}
          cursorIndex={left.cursorIndex}
          onActivate={setActiveSide}
          onSortChange={handleSortChange}
          onNavigate={(side, p) => loadDirectory(side, p)}
          onGoHome={handleGoHome}
          onGoUp={handleGoUp}
          onToggleHidden={handleToggleHidden}
          onSelectionChange={handleSelectionChange}
          onOpenEntry={handleOpenEntry}
          panelContainerRef={leftListRef}
        />

        <CentralActions
          theme={theme}
          onRefresh={refreshBoth}
          onInfo={handleInfo}
          onFind={() => setModal({ type: 'prompt', title: 'Find Files', defaultValue: '', action: 'find' })}
          onView={handleView}
          onCopy={handleCopy}
          onMove={handleMove}
          onMkDir={() => setModal({ type: 'prompt', title: 'New Directory', defaultValue: 'new_folder', action: 'mkdir' })}
          onDelete={handleDeleteRequest}
          onNewFile={() => setModal({ type: 'prompt', title: 'New File', defaultValue: 'new_file.txt', action: 'newfile' })}
          onRename={handleRenameRequest}
          onSymLink={handleSymLink}
          onOpenWith={handleOpenWith}
          onSync={handleSync}
        />

        <FilePanel
          side="right"
          theme={theme}
          isActive={activeSide === 'right'}
          currentPath={right.path}
          entries={rightSorted}
          sortCol={right.sortCol}
          sortDir={right.sortDir}
          showHidden={right.showHidden}
          selectedPaths={right.selectedPaths}
          cursorIndex={right.cursorIndex}
          onActivate={setActiveSide}
          onSortChange={handleSortChange}
          onNavigate={(side, p) => loadDirectory(side, p)}
          onGoHome={handleGoHome}
          onGoUp={handleGoUp}
          onToggleHidden={handleToggleHidden}
          onSelectionChange={handleSelectionChange}
          onOpenEntry={handleOpenEntry}
          panelContainerRef={rightListRef}
        />
      </div>

      {/* Bottom Terminal Output & Command Bar */}
      {bottomVisible && (
        <>
          <div
            onMouseDown={() => {
              draggingRef.current = true;
            }}
            className={`h-[5px] cursor-row-resize shrink-0 transition-colors ${panedGrip}`}
            title="Drag to resize output pane"
          />
          <div className={`${bottomHeightClass} shrink-0 flex flex-col px-1 pt-0.5 pb-1 gap-1`}>
            <pre
              ref={termPreRef}
              className={`flex-1 min-h-0 overflow-auto border rounded-[2px] px-2 py-1 font-mono text-[12.5px] whitespace-pre-wrap break-words selectable-text m-0 ${termBg}`}
            >
              {termOutput}
            </pre>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const cmd = cmdInput;
                setCmdInput('');
                runShellCommand(cmd);
              }}
              className="flex items-center gap-1 shrink-0"
            >
              <span className="text-[12.5px] whitespace-nowrap px-1">
                {username}@{hostname} $
              </span>
              <input
                ref={cmdInputRef}
                type="text"
                value={cmdInput}
                onChange={(e) => setCmdInput(e.target.value)}
                className={`flex-1 min-w-0 h-7 px-2 border rounded-[3px] font-mono text-[12.5px] outline-none selectable-text ${cmdInputClass}`}
                aria-label="Command entry"
              />
              {(['du', 'df', 'free'] as const).map((qcmd) => (
                <button
                  key={qcmd}
                  type="button"
                  onClick={() => runShellCommand(qcmd)}
                  className={`h-7 px-3 border rounded-[3px] text-[12.5px] cursor-pointer ${qBtnClass}`}
                >
                  {qcmd}
                </button>
              ))}
              <button
                type="button"
                title="Focus embedded shell bar (external X11 terminal unavailable in browser)"
                onClick={() => cmdInputRef.current?.focus()}
                className={`h-7 px-3 border rounded-[3px] text-[12.5px] cursor-pointer ${qBtnClass}`}
              >
                X
              </button>
            </form>
          </div>
        </>
      )}

      {/* Status Bar */}
      <div className={`h-6 px-2.5 flex items-center border-t text-[12px] shrink-0 ${statusBg}`}>
        Selected: {activePanel.selectedPaths.length} item(s) in {activeSide} panel | Filter: {activePanel.filter}
      </div>

      {/* Modals */}
      {modal?.type === 'error' && (
        <MessageModal title="Error" message={modal.message} theme={theme} onClose={() => setModal(null)} />
      )}
      {modal?.type === 'info' && (
        <InfoModal info={modal.info} theme={theme} onClose={() => setModal(null)} />
      )}
      {modal?.type === 'view' && (
        <ViewModal
          name={modal.name}
          path={modal.path}
          content={modal.content}
          truncated={modal.truncated}
          theme={theme}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.type === 'prompt' && (
        <PromptModal
          title={modal.title}
          label={modal.label}
          defaultValue={modal.defaultValue}
          theme={theme}
          onConfirm={handlePromptConfirm}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.type === 'confirmDelete' && (
        <ConfirmModal
          title="Confirm Delete"
          message={`Delete ${modal.items.length} item(s)?`}
          theme={theme}
          onConfirm={async () => {
            const items = modal.items;
            setModal(null);
            try {
              await api.remove(items);
              await refreshBoth();
            } catch (err) {
              setModal({ type: 'error', message: err instanceof Error ? err.message : 'Delete failed' });
            }
          }}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.type === 'manageBookmarks' && (
        <ManageBookmarksModal
          bookmarks={bookmarks}
          theme={theme}
          onRemove={handleRemoveBookmark}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.type === 'shortcuts' && (
        <MessageModal
          title="Keyboard Shortcuts"
          message={SHORTCUTS_TEXT}
          theme={theme}
          onClose={() => setModal(null)}
        />
      )}
    </div>
  );
}

export default App;
