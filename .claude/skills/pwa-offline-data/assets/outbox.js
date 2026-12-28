/*! pwa-skills: pwa-offline-data/outbox.js 1.0.0 (keep this line, then "npx github:pwalive/pwa-skills outdated" can compare) */
/*
 * Saves changes on the device first and sends them when it can. No packages needed.
 * From PWA Skills (MIT). https://www.pwa.live/projects/pwa-skills/
 *
 *   const box = createOutbox({ url: '/api/changes', onChange: ({ waiting }) => showStatus(waiting) });
 *   await box.save('notes', { id: crypto.randomUUID(), text: 'Buy milk' });   // resolves once it is really saved
 *
 * The server must remember each Idempotency-Key: an answer can get lost, and then the change comes twice.
 */
const done = (tx) => new Promise((ok, no) => { tx.oncomplete = () => ok(); tx.onabort = tx.onerror = () => no(tx.error); });
const result = (request) => new Promise((ok, no) => { request.onsuccess = () => ok(request.result); request.onerror = () => no(request.error); });

export function createOutbox({ name = 'app', stores = ['notes'], url, headers = {}, onChange = () => {} }) {
  const open = new Promise((ok, no) => {
    const request = indexedDB.open(name, 1);
    request.onupgradeneeded = () => {
      for (const store of stores) request.result.createObjectStore(store, { keyPath: 'id' });
      request.result.createObjectStore('outbox', { keyPath: 'seq', autoIncrement: true });
    };
    request.onsuccess = () => {
      request.result.onversionchange = () => request.result.close();   // lets another tab upgrade
      ok(request.result);
    };
    request.onerror = () => no(request.error);
    request.onblocked = () => no(new Error('Close the other tabs of this app and try again.'));
  });

  const waiting = async () => result((await open).transaction('outbox').objectStore('outbox').count());
  const report = async (problem = null) => onChange({ waiting: await waiting(), problem });

  async function change(store, op, record) {
    const tx = (await open).transaction([store, 'outbox'], 'readwrite');   // both are saved, or neither
    const saved = done(tx);
    if (op === 'delete') tx.objectStore(store).delete(record.id); else tx.objectStore(store).put(record);
    tx.objectStore('outbox').add({ key: crypto.randomUUID(), store, op, record, at: Date.now() });
    await saved;                                                          // only now is it safe to say "Saved"
    await report();
    flush().catch(() => {});
  }

  let running = null;
  let again = false;
  function flush() {
    if (running) { again = true; return running; }            // a change may arrive as the last round ends
    running = (async () => { do { again = false; await send(); } while (again); })().finally(() => { running = null; });
    return running;
  }
  // One tab at a time, and never a fetch inside a database transaction: it would close while waiting.
  const send = () => (navigator.locks ? navigator.locks.request(`${name}-outbox`, sendAll) : sendAll());
  async function sendAll() {
    const db = await open;
    for (;;) {
      const cursor = await result(db.transaction('outbox').objectStore('outbox').openCursor());
      if (!cursor) return report();
      const { seq, key, ...body } = cursor.value;
      let response;
      try {
        response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key, ...headers }, body: JSON.stringify(body) });
      } catch { return report('offline'); }
      // Keep the change on every error. 4xx needs a person or a new sign-in, 5xx only needs time.
      if (!response.ok) return report(response.status);
      const tx = db.transaction('outbox', 'readwrite');
      const removed = done(tx);
      tx.objectStore('outbox').delete(seq);
      await removed;
    }
  }

  addEventListener('online', flush);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') flush(); });
  flush().catch(() => {});

  return {
    save: (store, record) => change(store, 'put', record),
    remove: (store, id) => change(store, 'delete', { id }),
    all: async (store) => result((await open).transaction(store).objectStore(store).getAll()),
    waiting, flush,
  };
}
