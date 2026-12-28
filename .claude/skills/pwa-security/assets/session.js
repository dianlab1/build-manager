/*! pwa-skills: pwa-security/session.js 1.0.0 (keep this line, then "npx github:pwalive/pwa-skills outdated" can compare) */
/*
 * Private data that stays gone after sign-out, also when another tab is still working.
 * From PWA Skills (MIT). https://www.pwa.live/projects/pwa-skills/
 * Why this is needed, with tests: https://www.pwa.live/research/signing-out/
 *
 * A sign-out that only deletes data is not enough: a request that was already running can put it back.
 * Here every save checks the session in the same database transaction, so it cannot slip in afterwards.
 */
const done = (tx) => new Promise((ok, no) => { tx.oncomplete = () => ok(); tx.onabort = tx.onerror = () => no(tx.error); });
const open = () => new Promise((ok, no) => {
  const request = indexedDB.open('private', 1);
  request.onupgradeneeded = () => { request.result.createObjectStore('session'); request.result.createObjectStore('records', { keyPath: 'id' }); };
  request.onsuccess = () => ok(request.result);
  request.onerror = () => no(request.error);
});

/** Call after a successful sign-in. Keep the returned id with every request that will save something. */
export async function startSession() {
  const id = crypto.randomUUID();
  const db = await open();
  const tx = db.transaction(['session', 'records'], 'readwrite');
  tx.objectStore('records').clear();
  tx.objectStore('session').put(id, 'current');
  await done(tx);
  db.close();
  return id;
}

/** Saves only while the session that asked for the data is still the current one. Returns true or false. */
export async function saveFor(session, records) {
  const db = await open();
  const tx = db.transaction(['session', 'records'], 'readwrite');
  let saved = false;
  const check = tx.objectStore('session').get('current');
  check.onsuccess = () => {
    if (check.result !== session) return;
    for (const record of records) tx.objectStore('records').put(record);
    saved = true;
  };
  await done(tx);
  db.close();
  return saved;
}

export async function endSession({ cachePrefix = 'user-' } = {}) {
  const db = await open();
  const tx = db.transaction(['session', 'records'], 'readwrite');
  tx.objectStore('session').delete('current');
  tx.objectStore('records').clear();
  await done(tx);
  db.close();
  for (const name of await caches.keys()) if (name.startsWith(cachePrefix)) await caches.delete(name);
}
