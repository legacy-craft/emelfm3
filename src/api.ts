import { BookmarkItem, FileEntry, FileInfo, InitResponse } from './types';

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  init: () => requestJson<InitResponse>('/api/init'),
  list: (path: string, showHidden: boolean, filter: string) =>
    requestJson<{ path: string; entries: FileEntry[] }>(
      `/api/list?path=${encodeURIComponent(path)}&showHidden=${showHidden}&filter=${encodeURIComponent(filter)}`
    ),
  info: (path: string) => requestJson<FileInfo>(`/api/info?path=${encodeURIComponent(path)}`),
  view: (path: string) =>
    requestJson<{ name: string; path: string; truncated: boolean; size: number; content: string }>(
      `/api/view?path=${encodeURIComponent(path)}`
    ),
  find: (dir: string, pattern: string) =>
    requestJson<{ dir: string; pattern: string; found: string[]; truncated: boolean }>('/api/find', {
      method: 'POST',
      body: JSON.stringify({ dir, pattern }),
    }),
  copy: (items: string[], destDir: string) =>
    requestJson<{ ok: true }>('/api/copy', {
      method: 'POST',
      body: JSON.stringify({ items, destDir }),
    }),
  move: (items: string[], destDir: string) =>
    requestJson<{ ok: true }>('/api/move', {
      method: 'POST',
      body: JSON.stringify({ items, destDir }),
    }),
  remove: (items: string[]) =>
    requestJson<{ ok: true }>('/api/delete', {
      method: 'POST',
      body: JSON.stringify({ items }),
    }),
  mkdir: (dir: string, name: string) =>
    requestJson<{ ok: true }>('/api/mkdir', {
      method: 'POST',
      body: JSON.stringify({ dir, name }),
    }),
  newfile: (dir: string, name: string) =>
    requestJson<{ ok: true; filepath: string }>('/api/newfile', {
      method: 'POST',
      body: JSON.stringify({ dir, name }),
    }),
  rename: (path: string, newName: string) =>
    requestJson<{ ok: true }>('/api/rename', {
      method: 'POST',
      body: JSON.stringify({ path, newName }),
    }),
  symlink: (item: string, destDir: string) =>
    requestJson<{ ok: true }>('/api/symlink', {
      method: 'POST',
      body: JSON.stringify({ item, destDir }),
    }),
  sync: (srcDir: string, dstDir: string) =>
    requestJson<{ ok: true; syncedCount: number }>('/api/sync', {
      method: 'POST',
      body: JSON.stringify({ srcDir, dstDir }),
    }),
  exec: (cmd: string, cwd: string) =>
    requestJson<{ output: string }>('/api/exec', {
      method: 'POST',
      body: JSON.stringify({ cmd, cwd }),
    }),
  saveBookmarks: (bookmarks: BookmarkItem[]) =>
    requestJson<{ ok: true; bookmarks: BookmarkItem[] }>('/api/bookmarks', {
      method: 'POST',
      body: JSON.stringify({ bookmarks }),
    }),
};
