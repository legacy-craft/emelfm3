import React from 'react';
import { ThemeMode } from '../types';

interface CentralActionsProps {
  theme: ThemeMode;
  onRefresh: () => void;
  onInfo: () => void;
  onFind: () => void;
  onView: () => void;
  onCopy: () => void;
  onMove: () => void;
  onMkDir: () => void;
  onDelete: () => void;
  onNewFile: () => void;
  onRename: () => void;
  onSymLink: () => void;
  onOpenWith: () => void;
  onSync: () => void;
}

export const CentralActions: React.FC<CentralActionsProps> = ({
  theme,
  onRefresh,
  onInfo,
  onFind,
  onView,
  onCopy,
  onMove,
  onMkDir,
  onDelete,
  onNewFile,
  onRename,
  onSymLink,
  onOpenWith,
  onSync,
}) => {
  const isDark = theme === 'dark';
  const containerClass = isDark ? 'bg-[#383c44]' : 'bg-[#efeeec]';
  const btnClass = isDark
    ? 'bg-[#444953] hover:bg-[#505662] active:bg-[#363b44] border-[#262930] text-[#e6e9ef] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
    : 'bg-[#f6f5f4] hover:bg-white active:bg-[#deddd9] border-[#c4c3bf] text-[#222222] shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]';
  const sepClass = isDark ? 'border-[#272a31]' : 'border-[#c8c7c4]';

  const primaryButtons: Array<{ label: string; onClick: () => void }> = [
    { label: 'F1 Refresh', onClick: onRefresh },
    { label: 'F2 Info', onClick: onInfo },
    { label: 'F3 Find', onClick: onFind },
    { label: 'F4 View', onClick: onView },
    { label: 'F5 Copy', onClick: onCopy },
    { label: 'F6 Move', onClick: onMove },
    { label: 'F7 MkDir', onClick: onMkDir },
    { label: 'F8 Delete', onClick: onDelete },
  ];

  const secondaryButtons: Array<{ label: string; onClick: () => void }> = [
    { label: 'New File', onClick: onNewFile },
    { label: 'Rename', onClick: onRename },
    { label: 'SymLink', onClick: onSymLink },
    { label: 'Open With', onClick: onOpenWith },
    { label: 'Sync', onClick: onSync },
  ];

  return (
    <div className={`w-[114px] shrink-0 flex flex-col gap-[3px] px-1 py-1 overflow-y-auto ${containerClass}`}>
      {primaryButtons.map((b) => (
        <button
          key={b.label}
          type="button"
          onClick={b.onClick}
          className={`w-full py-[5px] px-2 text-[12.5px] font-normal border rounded-[3px] text-center cursor-pointer transition-colors ${btnClass}`}
        >
          {b.label}
        </button>
      ))}
      <div className={`my-1 border-t ${sepClass}`} />
      {secondaryButtons.map((b) => (
        <button
          key={b.label}
          type="button"
          onClick={b.onClick}
          className={`w-full py-[5px] px-2 text-[12.5px] font-normal border rounded-[3px] text-center cursor-pointer transition-colors ${btnClass}`}
        >
          {b.label}
        </button>
      ))}
    </div>
  );
};
