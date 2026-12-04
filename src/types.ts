export interface FileEntry {
  name: string;
  ext: string;
  sizeStr: string;
  modified: string;
  fullPath: string;
  isDir: boolean;
  isSymlink: boolean;
  rawSize: number;
  rawMtime: number;
}

export interface FileInfo {
  path: string;
  name: string;
  size: number;
  sizeStr: string;
  permissions: string;
  owner: string;
  group: string;
  modified: string;
  accessed: string;
  isDir: boolean;
  isSymlink: boolean;
}

export type BookmarkItem = [string, string];

export interface InitResponse {
  homeDir: string;
  leftDefault: string;
  rightDefault: string;
  username: string;
  hostname: string;
  bookmarks: BookmarkItem[];
}

export type SortColumn = 'name' | 'ext' | 'size' | 'modified';
export type SortDirection = 'asc' | 'desc';
export type PanelSide = 'left' | 'right';
export type ThemeMode = 'dark' | 'light';
