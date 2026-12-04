import express, { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { exec } from 'node:child_process';
import { promisify } from 'node:util';
import { createServer as createViteServer } from 'vite';

const execAsync = promisify(exec);

const PORT = 3000;
const HOST = '0.0.0.0';
const DEMO_HOME = '/tmp/emelfm3-demo';
const BOOKMARKS_FILE = path.join(os.homedir(), '.config', 'emelfm3', 'bookmarks.json');
const FALLBACK_BOOKMARKS_FILE = '/tmp/emelfm3-bookmarks.json';

function ensureDemoWorkspace(): void {
  try {
    if (!fs.existsSync(DEMO_HOME)) {
      fs.mkdirSync(DEMO_HOME, { recursive: true });
      const dirs = ['Documents', 'Downloads', 'Music', 'Pictures', 'Projects'];
      for (const d of dirs) {
        fs.mkdirSync(path.join(DEMO_HOME, d), { recursive: true });
      }
      fs.writeFileSync(
        path.join(DEMO_HOME, 'notes.txt'),
        'emelFM3 Orthodox File Manager Notes\n\n- F1: Refresh both panels\n- F2: File Info\n- F3: Find recursively\n- F4: View file\n- F5: Copy to opposite panel\n- F6: Move to opposite panel\n- F7: MkDir\n- F8: Delete\n',
        'utf-8'
      );
      fs.writeFileSync(
        path.join(DEMO_HOME, 'project.step'),
        'ISO-10303-21;\nHEADER;\nFILE_DESCRIPTION((\'Sample STEP CAD file\'),\'2;1\');\nENDSEC;\nEND-ISO-10303-21;\n',
        'utf-8'
      );
      fs.writeFileSync(
        path.join(DEMO_HOME, 'Projects', 'hello.ts'),
        'export function greet(name: string): string {\n  return `Hello, ${name}!`;\n}\n',
        'utf-8'
      );
      fs.writeFileSync(
        path.join(DEMO_HOME, 'Documents', 'checklist.md'),
        '# Daily Tasks\n\n- [x] Dual-pane navigation\n- [x] Central action column\n- [x] Embedded command shell\n',
        'utf-8'
      );
      const readmeSrc = path.join(process.cwd(), 'README.md');
      if (fs.existsSync(readmeSrc)) {
        fs.copyFileSync(readmeSrc, path.join(DEMO_HOME, 'README.md'));
      } else {
        fs.writeFileSync(path.join(DEMO_HOME, 'README.md'), '# emelFM3\n\nLightweight orthodox dual-pane file manager.\n', 'utf-8');
      }
    }
  } catch (err) {
    console.warn('Could not initialize demo workspace:', err);
  }
}

function formatSize(size: number): string {
  let val = size;
  for (const unit of ['', 'K', 'M', 'G', 'T']) {
    if (val < 1024) {
      return unit ? `${val.toFixed(1)}${unit}` : `${Math.trunc(val)}`;
    }
    val /= 1024;
  }
  return `${val.toFixed(1)}P`;
}

function formatDate(date: Date, withSeconds = false): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const base = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
  return withSeconds ? `${base}:${pad(date.getSeconds())}` : base;
}

function formatMode(mode: number): string {
  const typeBits = mode & fs.constants.S_IFMT;
  let typeChar = '-';
  if (typeBits === fs.constants.S_IFDIR) typeChar = 'd';
  else if (typeBits === fs.constants.S_IFLNK) typeChar = 'l';
  else if (typeBits === fs.constants.S_IFCHR) typeChar = 'c';
  else if (typeBits === fs.constants.S_IFBLK) typeChar = 'b';
  else if (typeBits === fs.constants.S_IFIFO) typeChar = 'p';
  else if (typeBits === fs.constants.S_IFSOCK) typeChar = 's';

  const perms = [
    mode & 0o400 ? 'r' : '-',
    mode & 0o200 ? 'w' : '-',
    mode & 0o100 ? (mode & 0o4000 ? 's' : 'x') : (mode & 0o4000 ? 'S' : '-'),
    mode & 0o040 ? 'r' : '-',
    mode & 0o020 ? 'w' : '-',
    mode & 0o010 ? (mode & 0o2000 ? 's' : 'x') : (mode & 0o2000 ? 'S' : '-'),
    mode & 0o004 ? 'r' : '-',
    mode & 0o002 ? 'w' : '-',
    mode & 0o001 ? (mode & 0o1000 ? 't' : 'x') : (mode & 0o1000 ? 'T' : '-'),
  ];

  return typeChar + perms.join('');
}

function globToRegex(glob: string): RegExp {
  const escaped = glob
    .replace(/[.+^${}()|[\]\\]/g, '\\$&')
    .replace(/\*/g, '.*')
    .replace(/\?/g, '.');
  return new RegExp(`^${escaped}$`, 'i');
}

function matchesFilter(filename: string, filterStr: string): boolean {
  if (!filterStr || filterStr.trim() === '*') return true;
  const patterns = filterStr
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  if (patterns.length === 0) return true;
  return patterns.some((p) => globToRegex(p).test(filename));
}

function getBookmarksPath(): string {
  try {
    const dir = path.dirname(BOOKMARKS_FILE);
    fs.mkdirSync(dir, { recursive: true });
    return BOOKMARKS_FILE;
  } catch {
    return FALLBACK_BOOKMARKS_FILE;
  }
}

function loadBookmarks(): Array<[string, string]> {
  const defaults: Array<[string, string]> = [
    ['Home (~)', DEMO_HOME],
    ['Root (/)', '/'],
    ['Workspace', process.cwd()],
  ];
  const filePath = getBookmarksPath();
  try {
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (b): b is [string, string] =>
            Array.isArray(b) && b.length === 2 && typeof b[0] === 'string' && typeof b[1] === 'string'
        );
      }
    }
    fs.writeFileSync(filePath, JSON.stringify(defaults, null, 2), 'utf-8');
  } catch {
    // ignore write failure
  }
  return defaults;
}

function saveBookmarks(bookmarks: Array<[string, string]>): void {
  const filePath = getBookmarksPath();
  fs.writeFileSync(filePath, JSON.stringify(bookmarks, null, 2), 'utf-8');
}

function validateBaseName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed || trimmed === '.' || trimmed === '..' || trimmed.includes('/') || trimmed.includes('\0')) {
    throw new Error('Invalid file or directory name.');
  }
  return trimmed;
}

function copyRecursive(src: string, dst: string): void {
  const st = fs.lstatSync(src);
  if (st.isDirectory()) {
    if (fs.existsSync(dst)) {
      fs.rmSync(dst, { recursive: true, force: true });
    }
    fs.cpSync(src, dst, { recursive: true, preserveTimestamps: true });
  } else {
    fs.copyFileSync(src, dst);
  }
}

async function startServer() {
  ensureDemoWorkspace();

  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/init', (_req: Request, res: Response) => {
    let username = 'user';
    try {
      username = os.userInfo().username || 'user';
    } catch {
      username = process.env.USER || 'user';
    }
    const hostname = os.hostname() || 'localhost';
    res.json({
      homeDir: DEMO_HOME,
      leftDefault: DEMO_HOME,
      rightDefault: '/',
      username,
      hostname,
      bookmarks: loadBookmarks(),
    });
  });

  app.get('/api/list', (req: Request, res: Response) => {
    const rawPath = typeof req.query.path === 'string' ? req.query.path : DEMO_HOME;
    const showHidden = req.query.showHidden === 'true';
    const filter = typeof req.query.filter === 'string' ? req.query.filter : '*';

    const resolvedPath = path.resolve(rawPath || '/');

    try {
      const dirStat = fs.statSync(resolvedPath);
      if (!dirStat.isDirectory()) {
        res.status(400).json({ error: 'Path is not a directory.' });
        return;
      }

      const rawItems = fs.readdirSync(resolvedPath);
      const parentPath = path.dirname(resolvedPath);

      const entries: Array<{
        name: string;
        ext: string;
        sizeStr: string;
        modified: string;
        fullPath: string;
        isDir: boolean;
        isSymlink: boolean;
        rawSize: number;
        rawMtime: number;
      }> = [];

      entries.push({
        name: '..',
        ext: '',
        sizeStr: '',
        modified: '',
        fullPath: parentPath,
        isDir: true,
        isSymlink: false,
        rawSize: 0,
        rawMtime: 0,
      });

      for (const item of rawItems) {
        if (!showHidden && item.startsWith('.')) {
          continue;
        }
        const fullPath = path.join(resolvedPath, item);
        let isDir = false;
        let isSymlink = false;
        let rawSize = 0;
        let rawMtime = 0;
        let modified = '';

        try {
          const lst = fs.lstatSync(fullPath);
          isSymlink = lst.isSymbolicLink();
          const st = isSymlink ? fs.statSync(fullPath) : lst;
          isDir = st.isDirectory();
          rawSize = isDir ? 0 : st.size;
          rawMtime = st.mtimeMs / 1000;
          modified = formatDate(st.mtime, false);
        } catch {
          // Broken symlink or unreadable stat
          try {
            const lst = fs.lstatSync(fullPath);
            isSymlink = lst.isSymbolicLink();
          } catch {
            // ignore
          }
        }

        if (!isDir && !matchesFilter(item, filter)) {
          continue;
        }

        const ext = isDir ? '' : path.extname(item).replace(/^\./, '').toLowerCase();
        const sizeStr = isDir ? '' : formatSize(rawSize);

        entries.push({
          name: item,
          ext,
          sizeStr,
          modified,
          fullPath,
          isDir,
          isSymlink,
          rawSize,
          rawMtime,
        });
      }

      res.json({ path: resolvedPath, entries });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to read directory' });
    }
  });

  app.get('/api/info', (req: Request, res: Response) => {
    const rawPath = typeof req.query.path === 'string' ? req.query.path : '';
    if (!rawPath) {
      res.status(400).json({ error: 'Missing path parameter.' });
      return;
    }
    try {
      const lst = fs.lstatSync(rawPath);
      const st = lst.isSymbolicLink() ? fs.statSync(rawPath) : lst;
      res.json({
        path: rawPath,
        name: path.basename(rawPath) || rawPath,
        size: st.size,
        sizeStr: formatSize(st.size),
        permissions: formatMode(st.mode),
        owner: String(st.uid),
        group: String(st.gid),
        modified: formatDate(st.mtime, true),
        accessed: formatDate(st.atime, true),
        isDir: st.isDirectory(),
        isSymlink: lst.isSymbolicLink(),
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Cannot stat file' });
    }
  });

  app.get('/api/view', (req: Request, res: Response) => {
    const rawPath = typeof req.query.path === 'string' ? req.query.path : '';
    if (!rawPath) {
      res.status(400).json({ error: 'Missing path parameter.' });
      return;
    }
    try {
      const st = fs.statSync(rawPath);
      if (st.isDirectory()) {
        res.status(400).json({ error: 'Cannot view directory.' });
        return;
      }
      const MAX_BYTES = 1024 * 1024;
      const fd = fs.openSync(rawPath, 'r');
      const len = Math.min(st.size, MAX_BYTES);
      const buf = Buffer.alloc(len);
      fs.readSync(fd, buf, 0, len, 0);
      fs.closeSync(fd);

      const content = buf.toString('utf-8');
      res.json({
        name: path.basename(rawPath),
        path: rawPath,
        truncated: st.size > MAX_BYTES,
        size: st.size,
        content,
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Cannot read file' });
    }
  });

  app.get('/api/download', (req: Request, res: Response) => {
    const rawPath = typeof req.query.path === 'string' ? req.query.path : '';
    if (!rawPath) {
      res.status(400).send('Missing path');
      return;
    }
    try {
      const st = fs.statSync(rawPath);
      if (st.isDirectory()) {
        res.status(400).send('Cannot open directory as file');
        return;
      }
      res.sendFile(path.resolve(rawPath));
    } catch (err) {
      res.status(404).send(err instanceof Error ? err.message : 'Not found');
    }
  });

  app.post('/api/find', (req: Request, res: Response) => {
    const dir = typeof req.body?.dir === 'string' ? path.resolve(req.body.dir) : DEMO_HOME;
    const pattern = typeof req.body?.pattern === 'string' ? req.body.pattern : '';
    if (!pattern.trim()) {
      res.status(400).json({ error: 'Search pattern cannot be empty.' });
      return;
    }

    const found: string[] = [];
    const MAX_RESULTS = 500;
    const SKIP_DIRS = new Set(['/proc', '/sys', '/dev']);

    function walk(currentDir: string, depth: number) {
      if (found.length >= MAX_RESULTS || depth > 12) return;
      if (SKIP_DIRS.has(currentDir)) return;
      let entries: fs.Dirent[];
      try {
        entries = fs.readdirSync(currentDir, { withFileTypes: true });
      } catch {
        return;
      }
      for (const entry of entries) {
        if (found.length >= MAX_RESULTS) break;
        const full = path.join(currentDir, entry.name);
        if (entry.name.toLowerCase().includes(pattern.toLowerCase())) {
          found.push(full);
        }
        if (entry.isDirectory() && !entry.isSymbolicLink()) {
          walk(full, depth + 1);
        }
      }
    }

    walk(dir, 0);
    res.json({ dir, pattern, found, truncated: found.length >= MAX_RESULTS });
  });

  app.post('/api/copy', (req: Request, res: Response) => {
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    const destDir = typeof req.body?.destDir === 'string' ? path.resolve(req.body.destDir) : '';
    if (!destDir || items.length === 0) {
      res.status(400).json({ error: 'Invalid copy arguments.' });
      return;
    }
    try {
      for (const item of items) {
        if (typeof item !== 'string') continue;
        const base = path.basename(item);
        const dst = path.join(destDir, base);
        if (path.resolve(item) === path.resolve(dst)) continue;
        copyRecursive(item, dst);
      }
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Copy failed' });
    }
  });

  app.post('/api/move', (req: Request, res: Response) => {
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    const destDir = typeof req.body?.destDir === 'string' ? path.resolve(req.body.destDir) : '';
    if (!destDir || items.length === 0) {
      res.status(400).json({ error: 'Invalid move arguments.' });
      return;
    }
    try {
      for (const item of items) {
        if (typeof item !== 'string') continue;
        const base = path.basename(item);
        const dst = path.join(destDir, base);
        if (path.resolve(item) === path.resolve(dst)) continue;
        try {
          fs.renameSync(item, dst);
        } catch (renameErr: unknown) {
          if ((renameErr as NodeJS.ErrnoException)?.code === 'EXDEV') {
            copyRecursive(item, dst);
            fs.rmSync(item, { recursive: true, force: true });
          } else {
            throw renameErr;
          }
        }
      }
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Move failed' });
    }
  });

  app.post('/api/delete', (req: Request, res: Response) => {
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    if (items.length === 0) {
      res.status(400).json({ error: 'No items selected.' });
      return;
    }
    try {
      for (const item of items) {
        if (typeof item !== 'string') continue;
        const resolved = path.resolve(item);
        if (resolved === '/' || resolved === process.cwd()) {
          throw new Error(`Refusing to delete protected path: ${resolved}`);
        }
        fs.rmSync(resolved, { recursive: true, force: true });
      }
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Delete failed' });
    }
  });

  app.post('/api/mkdir', (req: Request, res: Response) => {
    const dir = typeof req.body?.dir === 'string' ? path.resolve(req.body.dir) : '';
    const rawName = typeof req.body?.name === 'string' ? req.body.name : '';
    try {
      const name = validateBaseName(rawName);
      fs.mkdirSync(path.join(dir, name), { recursive: true });
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'MkDir failed' });
    }
  });

  app.post('/api/newfile', (req: Request, res: Response) => {
    const dir = typeof req.body?.dir === 'string' ? path.resolve(req.body.dir) : '';
    const rawName = typeof req.body?.name === 'string' ? req.body.name : '';
    try {
      const name = validateBaseName(rawName);
      const filepath = path.join(dir, name);
      if (!fs.existsSync(filepath)) {
        fs.writeFileSync(filepath, '', 'utf-8');
      }
      res.json({ ok: true, filepath });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Create file failed' });
    }
  });

  app.post('/api/rename', (req: Request, res: Response) => {
    const itemPath = typeof req.body?.path === 'string' ? path.resolve(req.body.path) : '';
    const rawNewName = typeof req.body?.newName === 'string' ? req.body.newName : '';
    try {
      const newName = validateBaseName(rawNewName);
      const parent = path.dirname(itemPath);
      const newPath = path.join(parent, newName);
      fs.renameSync(itemPath, newPath);
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Rename failed' });
    }
  });

  app.post('/api/symlink', (req: Request, res: Response) => {
    const item = typeof req.body?.item === 'string' ? path.resolve(req.body.item) : '';
    const destDir = typeof req.body?.destDir === 'string' ? path.resolve(req.body.destDir) : '';
    try {
      const base = path.basename(item);
      const dst = path.join(destDir, `symlink_to_${base}`);
      fs.symlinkSync(item, dst);
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Symlink failed' });
    }
  });

  app.post('/api/sync', (req: Request, res: Response) => {
    const srcDir = typeof req.body?.srcDir === 'string' ? path.resolve(req.body.srcDir) : '';
    const dstDir = typeof req.body?.dstDir === 'string' ? path.resolve(req.body.dstDir) : '';
    try {
      const items = fs.readdirSync(srcDir);
      let syncedCount = 0;
      for (const item of items) {
        const srcItem = path.join(srcDir, item);
        const dstItem = path.join(dstDir, item);
        const srcStat = fs.statSync(srcItem);
        if (srcStat.isDirectory()) continue;
        let shouldCopy = false;
        if (!fs.existsSync(dstItem)) {
          shouldCopy = true;
        } else {
          const dstStat = fs.statSync(dstItem);
          if (srcStat.mtimeMs > dstStat.mtimeMs) {
            shouldCopy = true;
          }
        }
        if (shouldCopy) {
          fs.copyFileSync(srcItem, dstItem);
          syncedCount++;
        }
      }
      res.json({ ok: true, syncedCount });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Sync failed' });
    }
  });

  app.post('/api/exec', async (req: Request, res: Response) => {
    const cmd = typeof req.body?.cmd === 'string' ? req.body.cmd : '';
    const cwd = typeof req.body?.cwd === 'string' ? path.resolve(req.body.cwd) : DEMO_HOME;
    if (!cmd.trim()) {
      res.status(400).json({ error: 'Command cannot be empty.' });
      return;
    }
    try {
      const { stdout, stderr } = await execAsync(cmd, {
        cwd: fs.existsSync(cwd) ? cwd : DEMO_HOME,
        timeout: 10000,
        maxBuffer: 1024 * 1024,
      });
      res.json({ output: `${stdout}${stderr}` });
    } catch (err: unknown) {
      const execErr = err as { stdout?: string; stderr?: string; message?: string };
      const output = `${execErr.stdout || ''}${execErr.stderr || ''}` || execErr.message || 'Command failed';
      res.json({ output });
    }
  });

  app.post('/api/bookmarks', (req: Request, res: Response) => {
    const bookmarks = req.body?.bookmarks;
    if (!Array.isArray(bookmarks)) {
      res.status(400).json({ error: 'Invalid bookmarks payload.' });
      return;
    }
    const sanitized: Array<[string, string]> = bookmarks.filter(
      (b): b is [string, string] =>
        Array.isArray(b) && b.length === 2 && typeof b[0] === 'string' && typeof b[1] === 'string'
    );
    try {
      saveBookmarks(sanitized);
      res.json({ ok: true, bookmarks: sanitized });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to save bookmarks' });
    }
  });

  if (process.env.NODE_ENV === 'production' && fs.existsSync(path.join(process.cwd(), 'dist'))) {
    app.use(express.static(path.join(process.cwd(), 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(process.cwd(), 'dist', 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, HOST, () => {
    console.log(`emelFM3 running on http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
