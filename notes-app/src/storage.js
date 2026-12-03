// Storage: one tiny "file system" interface with two interchangeable back ends.
//
//   FolderBackend  -> a REAL folder on your computer (File System Access API, Chrome/Edge). Recommended.
//                     You can see, copy and back up the files like any other files.
//   BrowserBackend -> IndexedDB inside Chrome. Works instantly with no setup, but the browser owns it
//                     (clearing browser data deletes it), so the app nags you to pick a folder.
//
// Everything else in the app only calls readJSON / writeJSON / readBlob / writeBlob / remove / listAll
// with plain paths like "notes/abc.json", and never needs to know which back end is in use.

const DB_NAME = 'interactive-notes';

function openDB() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB_NAME, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('files'); r.result.createObjectStore('meta'); };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
const idbReq = rq => new Promise((res, rej) => { rq.onsuccess = () => res(rq.result); rq.onerror = () => rej(rq.error); });

class BrowserBackend {
  kind = 'browser';
  async init() { this.db = await openDB(); }
  store(mode = 'readonly') { return this.db.transaction('files', mode).objectStore('files'); }
  async get(path) { return idbReq(this.store().get(path)); }
  async put(path, blob) { return idbReq(this.store('readwrite').put(blob, path)); }
  async del(path) { return idbReq(this.store('readwrite').delete(path)); }
  async listAll() { return idbReq(this.store().getAllKeys()); }
}

class FolderBackend {
  kind = 'folder';
  constructor(dirHandle) { this.root = dirHandle; this.name = dirHandle.name; }
  async dirFor(parts, create) {
    let d = this.root;
    for (const part of parts) d = await d.getDirectoryHandle(part, { create });
    return d;
  }
  async get(path) {
    const parts = path.split('/'); const name = parts.pop();
    try { return await (await (await this.dirFor(parts, false)).getFileHandle(name)).getFile(); }
    catch (e) { if (e.name === 'NotFoundError' || e.name === 'TypeMismatchError') return undefined; throw e; }
  }
  async put(path, blob) {
    const parts = path.split('/'); const name = parts.pop();
    const fh = await (await this.dirFor(parts, true)).getFileHandle(name, { create: true });
    const w = await fh.createWritable(); await w.write(blob); await w.close();
  }
  async del(path) {
    const parts = path.split('/'); const name = parts.pop();
    try { await (await this.dirFor(parts, false)).removeEntry(name); } catch (e) { if (e.name !== 'NotFoundError') throw e; }
  }
  async listAll(dir = this.root, prefix = '') {
    const out = [];
    for await (const [name, handle] of dir.entries()) {
      if (handle.kind === 'file') out.push(prefix + name);
      else out.push(...await this.listAll(handle, prefix + name + '/'));
    }
    return out;
  }
}

export const storage = {
  backend: null,
  get isFolder() { return this.backend?.kind === 'folder'; },
  get folderName() { return this.backend?.name || ''; },
  needsPermission: null, // a saved folder handle that needs a click to re-allow

  /** Start up: reconnect to the last chosen folder if possible, otherwise use the browser store. */
  async init() {
    this.browser = new BrowserBackend(); await this.browser.init();
    this.backend = this.browser;
    try {
      const handle = await idbReq(this.browser.db.transaction('meta').objectStore('meta').get('dir'));
      if (handle) {
        const perm = await handle.queryPermission({ mode: 'readwrite' });
        if (perm === 'granted') this.backend = new FolderBackend(handle);
        else this.needsPermission = handle;
      }
    } catch (e) { console.warn('no saved folder', e); }
  },

  /** Called from a click on "Reconnect". */
  async reconnect() {
    const handle = this.needsPermission; if (!handle) return false;
    if ((await handle.requestPermission({ mode: 'readwrite' })) !== 'granted') return false;
    this.backend = new FolderBackend(handle); this.needsPermission = null; return true;
  },

  /** Let the user pick a folder. Copies existing browser-stored notes in if the folder is empty. */
  async pickFolder() {
    if (!window.showDirectoryPicker) throw new Error('This browser cannot save to a folder. Use Chrome or Edge.');
    const handle = await window.showDirectoryPicker({ id: 'interactive-notes', mode: 'readwrite' });
    const fb = new FolderBackend(handle);
    const existing = await fb.get('library.json');
    let copied = 0;
    if (!existing) {
      for (const path of await this.browser.listAll()) { const b = await this.browser.get(path); if (b) { await fb.put(path, b); copied++; } }
    }
    await idbReq(this.browser.db.transaction('meta', 'readwrite').objectStore('meta').put(handle, 'dir'));
    this.backend = fb; this.needsPermission = null;
    return { name: handle.name, copied, hadData: !!existing };
  },

  /** Test hook: use any FileSystemDirectoryHandle (e.g. the browser's private file system) as the folder. */
  useHandle(handle) { this.backend = new FolderBackend(handle); },

  async useBrowser() {
    await idbReq(this.browser.db.transaction('meta', 'readwrite').objectStore('meta').delete('dir'));
    this.backend = this.browser;
  },

  async readBlob(path) { return this.backend.get(path); },
  async writeBlob(path, blob) { return this.backend.put(path, blob); },
  async remove(path) { return this.backend.del(path); },
  async listAll() { return this.backend.listAll(); },
  async list(prefix) { return (await this.listAll()).filter(p => p.startsWith(prefix)); },
  async exists(path) { return !!(await this.readBlob(path)); },
  async readText(path) { const b = await this.readBlob(path); return b ? b.text() : undefined; },
  async writeText(path, text) { return this.writeBlob(path, new Blob([text], { type: 'application/json' })); },
  async readJSON(path) { const t = await this.readText(path); return t ? JSON.parse(t) : undefined; },
  async writeJSON(path, obj, serializer = JSON.stringify) { return this.writeText(path, serializer(obj)); },
};
