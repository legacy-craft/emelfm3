import React, { useEffect, useRef, useState } from 'react';
import { Download, X } from 'lucide-react';
import { BookmarkItem, FileInfo, ThemeMode } from '../types';

interface ModalWrapperProps {
  title: string;
  theme: ThemeMode;
  onClose: () => void;
  widthClass?: string;
  children: React.ReactNode;
}

const ModalWrapper: React.FC<ModalWrapperProps> = ({
  title,
  theme,
  onClose,
  widthClass = 'w-[420px]',
  children,
}) => {
  const isDark = theme === 'dark';
  const dialogClass = isDark
    ? 'bg-[#383d46] border-[#23262c] text-[#e5e8ee]'
    : 'bg-[#f4f3f1] border-[#b5b4b0] text-[#1e1e1e]';
  const headerClass = isDark ? 'bg-[#30343c] border-[#23262c]' : 'bg-[#e6e5e1] border-[#c8c7c4]';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={`border rounded-[4px] shadow-2xl max-w-[92vw] max-h-[88vh] flex flex-col ${widthClass} ${dialogClass}`}>
        <div className={`flex items-center justify-between px-3 py-2 border-b text-[13px] font-medium ${headerClass}`}>
          <span className="truncate">{title}</span>
          <button
            type="button"
            onClick={onClose}
            className="p-0.5 rounded hover:bg-black/15 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-3 overflow-auto flex-1 min-h-0">{children}</div>
      </div>
    </div>
  );
};

interface PromptModalProps {
  title: string;
  label?: string;
  defaultValue: string;
  theme: ThemeMode;
  onConfirm: (value: string) => void;
  onClose: () => void;
}

export const PromptModal: React.FC<PromptModalProps> = ({
  title,
  label,
  defaultValue,
  theme,
  onConfirm,
  onClose,
}) => {
  const [value, setValue] = useState(defaultValue);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  const isDark = theme === 'dark';
  const inputClass = isDark
    ? 'bg-[#2c3038] border-[#21242a] text-[#e8ebf0] focus:border-[#5c86bd]'
    : 'bg-white border-[#bdbcb8] text-[#1e1e1e] focus:border-[#3584e4]';
  const btnClass = isDark
    ? 'bg-[#444953] hover:bg-[#505662] border-[#262930] text-[#e6e9ef]'
    : 'bg-[#f6f5f4] hover:bg-white border-[#c4c3bf] text-[#222222]';
  const primaryBtn = isDark
    ? 'bg-[#4f6d94] hover:bg-[#5b7ca6] border-[#262930] text-white'
    : 'bg-[#3584e4] hover:bg-[#2c75cf] border-[#2466b8] text-white';

  return (
    <ModalWrapper title={title} theme={theme} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onConfirm(value);
        }}
        className="flex flex-col gap-3"
      >
        {label && <div className="text-[12.5px] opacity-90">{label}</div>}
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className={`w-full px-2.5 py-1.5 text-[13px] border rounded-[3px] outline-none selectable-text ${inputClass}`}
        />
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className={`px-3 py-1 border rounded-[3px] text-[12.5px] cursor-pointer ${btnClass}`}>
            Cancel
          </button>
          <button type="submit" className={`px-4 py-1 border rounded-[3px] text-[12.5px] cursor-pointer ${primaryBtn}`}>
            OK
          </button>
        </div>
      </form>
    </ModalWrapper>
  );
};

interface ConfirmModalProps {
  title: string;
  message: string;
  theme: ThemeMode;
  onConfirm: () => void;
  onClose: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({ title, message, theme, onConfirm, onClose }) => {
  const isDark = theme === 'dark';
  const btnClass = isDark
    ? 'bg-[#444953] hover:bg-[#505662] border-[#262930] text-[#e6e9ef]'
    : 'bg-[#f6f5f4] hover:bg-white border-[#c4c3bf] text-[#222222]';
  const dangerBtn = 'bg-[#c0392b] hover:bg-[#d14334] border-[#8f291e] text-white';

  return (
    <ModalWrapper title={title} theme={theme} onClose={onClose}>
      <div className="flex flex-col gap-4">
        <p className="text-[13px] whitespace-pre-wrap">{message}</p>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className={`px-3 py-1 border rounded-[3px] text-[12.5px] cursor-pointer ${btnClass}`}>
            No
          </button>
          <button type="button" onClick={onConfirm} className={`px-4 py-1 border rounded-[3px] text-[12.5px] cursor-pointer ${dangerBtn}`}>
            Yes
          </button>
        </div>
      </div>
    </ModalWrapper>
  );
};

export const MessageModal: React.FC<{
  title: string;
  message: string;
  theme: ThemeMode;
  onClose: () => void;
}> = ({ title, message, theme, onClose }) => {
  const isDark = theme === 'dark';
  const btnClass = isDark
    ? 'bg-[#444953] hover:bg-[#505662] border-[#262930] text-[#e6e9ef]'
    : 'bg-[#f6f5f4] hover:bg-white border-[#c4c3bf] text-[#222222]';

  return (
    <ModalWrapper title={title} theme={theme} onClose={onClose} widthClass="w-[480px]">
      <div className="flex flex-col gap-4">
        <pre className="text-[12.5px] font-mono whitespace-pre-wrap break-words selectable-text m-0">{message}</pre>
        <div className="flex justify-end">
          <button type="button" onClick={onClose} className={`px-4 py-1 border rounded-[3px] text-[12.5px] cursor-pointer ${btnClass}`}>
            OK
          </button>
        </div>
      </div>
    </ModalWrapper>
  );
};

export const InfoModal: React.FC<{ info: FileInfo; theme: ThemeMode; onClose: () => void }> = ({ info, theme, onClose }) => {
  const text =
    `Path: ${info.path}\n` +
    `Size: ${info.size} bytes (${info.sizeStr})\n` +
    `Permissions: ${info.permissions}\n` +
    `Owner: ${info.owner}:${info.group}\n` +
    `Modified: ${info.modified}\n` +
    `Accessed: ${info.accessed}`;
  return <MessageModal title={`Info: ${info.name}`} message={text} theme={theme} onClose={onClose} />;
};

export const ViewModal: React.FC<{
  name: string;
  path: string;
  content: string;
  truncated: boolean;
  theme: ThemeMode;
  onClose: () => void;
}> = ({ name, path, content, truncated, theme, onClose }) => {
  const isDark = theme === 'dark';
  const areaClass = isDark ? 'bg-[#2a2e35] border-[#21242a] text-[#e4e7ec]' : 'bg-white border-[#c4c3bf] text-[#1e1e1e]';
  const btnClass = isDark
    ? 'bg-[#444953] hover:bg-[#505662] border-[#262930] text-[#e6e9ef]'
    : 'bg-[#f6f5f4] hover:bg-white border-[#c4c3bf] text-[#222222]';

  return (
    <ModalWrapper title={`View: ${name}`} theme={theme} onClose={onClose} widthClass="w-[720px]">
      <div className="flex flex-col gap-2.5 h-[440px]">
        {truncated && (
          <div className="text-[12px] text-amber-400">Preview truncated to first 1 MB. Use Download for the full file.</div>
        )}
        <pre className={`flex-1 min-h-0 overflow-auto p-3 border rounded-[3px] font-mono text-[12.5px] whitespace-pre-wrap break-words selectable-text m-0 ${areaClass}`}>
          {content}
        </pre>
        <div className="flex items-center justify-between">
          <a
            href={`/api/download?path=${encodeURIComponent(path)}`}
            download={name}
            className={`inline-flex items-center gap-1.5 px-3 py-1 border rounded-[3px] text-[12.5px] no-underline ${btnClass}`}
          >
            <Download className="w-3.5 h-3.5" />
            Download
          </a>
          <button type="button" onClick={onClose} className={`px-4 py-1 border rounded-[3px] text-[12.5px] cursor-pointer ${btnClass}`}>
            Close
          </button>
        </div>
      </div>
    </ModalWrapper>
  );
};

export const ManageBookmarksModal: React.FC<{
  bookmarks: BookmarkItem[];
  theme: ThemeMode;
  onRemove: (bmPath: string) => void;
  onClose: () => void;
}> = ({ bookmarks, theme, onRemove, onClose }) => {
  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const isDark = theme === 'dark';
  const tableClass = isDark ? 'bg-[#2e323a] border-[#21242a]' : 'bg-white border-[#c4c3bf]';
  const btnClass = isDark
    ? 'bg-[#444953] hover:bg-[#505662] border-[#262930] text-[#e6e9ef]'
    : 'bg-[#f6f5f4] hover:bg-white border-[#c4c3bf] text-[#222222]';
  const rowSelected = isDark ? 'bg-[#4e6480] text-white' : 'bg-[#3584e4] text-white';

  return (
    <ModalWrapper title="Manage Bookmarks" theme={theme} onClose={onClose} widthClass="w-[460px]">
      <div className="flex flex-col gap-3">
        <div className={`h-60 overflow-auto border rounded-[3px] ${tableClass}`}>
          <table className="w-full border-collapse text-[12.5px]">
            <thead>
              <tr className={isDark ? 'bg-[#3c414b] border-b border-[#262930]' : 'bg-[#f4f3f1] border-b border-[#d3d2ce]'}>
                <th className="text-left font-normal px-2 py-1">Name</th>
                <th className="text-left font-normal px-2 py-1">Path</th>
              </tr>
            </thead>
            <tbody>
              {bookmarks.map(([name, bmPath], idx) => (
                <tr
                  key={`${bmPath}-${idx}`}
                  onClick={() => setSelectedPath(bmPath)}
                  className={`cursor-pointer ${selectedPath === bmPath ? rowSelected : isDark ? 'hover:bg-[#3f4654]' : 'hover:bg-[#f1f5fb]'}`}
                >
                  <td className="px-2 py-1">{name}</td>
                  <td className="px-2 py-1 font-mono text-[12px]">{bmPath}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex justify-between">
          <button
            type="button"
            disabled={!selectedPath}
            onClick={() => {
              if (selectedPath) {
                onRemove(selectedPath);
                setSelectedPath(null);
              }
            }}
            className={`px-3 py-1 border rounded-[3px] text-[12.5px] cursor-pointer disabled:opacity-50 ${btnClass}`}
          >
            Remove Selected
          </button>
          <button type="button" onClick={onClose} className={`px-4 py-1 border rounded-[3px] text-[12.5px] cursor-pointer ${btnClass}`}>
            Close
          </button>
        </div>
      </div>
    </ModalWrapper>
  );
};
