/*! pwa-skills: pwa-offline-data/live-connection.js 1.1.0 (keep this line, then "npx github:pwalive/pwa-skills outdated" can compare) */
/*
 * A WebSocket that comes back by itself, for chats, live orders and shared documents. No packages needed.
 * From PWA Skills (MIT). https://www.pwa.live/projects/pwa-skills/
 *
 *   const live = createLiveConnection({
 *     url: (after) => `wss://example.com/live?after=${after ?? ''}`,   // called for every new connection
 *     idOf: (message) => message.id,                                  // the server's own number or id
 *     onMessage: (message) => show(message),
 *     onState: (state) => { banner.hidden = state === 'open'; },      // 'connecting', 'open', 'waiting', 'ended'
 *   });
 *
 * The server must send everything after the id it gets, then go on live. Without that, messages get lost
 * in every tunnel. To send something that must arrive, use outbox.js. send() is for "is typing".
 */
export function createLiveConnection({
  url, idOf = () => undefined, onMessage = () => {}, onState = () => {}, protocols,
  after,                              // the last id that the device has already saved
  firstPause = 1000, longestPause = 30000,
  ping = '{"type":"ping"}',           // the server must answer it with anything. null turns the check off
  quietFor = 25000, answerWithin = 8000,
  endOn = [1008, 4401, 4403],         // close codes that mean "sign in again": trying again would not help
}) {
  let last = after;
  let socket = null;
  let tries = 0;
  let state = '';
  let ended = false;                  // the server said no, retry() may try again
  let closed = false;                 // close() was called, this one is over
  let retry; let quiet; let answer; let steady;

  const tell = (next, detail) => { if (next !== state) { state = next; onState(next, detail); } };
  const stopTimers = () => [retry, quiet, answer, steady].forEach(clearTimeout);

  /** Forgets a socket at once. A dead one can take minutes to say so by itself. */
  function drop() {
    stopTimers();
    const old = socket;
    socket = null;
    if (old) { old.onopen = old.onmessage = old.onclose = null; try { old.close(); } catch { /* it never opened */ } }
  }

  function later() {
    drop();
    if (ended) return;
    tell('waiting');
    // Random, so that thousands of devices do not come back in the same second after a restart.
    const most = Math.min(longestPause, firstPause * 2 ** tries);
    tries += 1;
    retry = setTimeout(connect, most / 2 + Math.random() * (most / 2));
  }

  /** A phone can lose the connection without any event, so ask when it is quiet. */
  function listenForLife() {
    clearTimeout(quiet); clearTimeout(answer);
    if (ping !== null) quiet = setTimeout(ask, quietFor);
  }
  function ask() {
    clearTimeout(quiet); clearTimeout(answer);
    if (ping === null || socket?.readyState !== WebSocket.OPEN) return;
    socket.send(ping);
    answer = setTimeout(later, answerWithin);
  }

  function connect() {
    drop();
    if (ended) return;
    tell('connecting');
    let mine;
    try { mine = new WebSocket(typeof url === 'function' ? url(last) : url, protocols); } catch (error) { ended = true; tell('ended', error); return; }
    socket = mine;
    answer = setTimeout(later, answerWithin + 7000);                // a network that swallows everything
    mine.onopen = () => {
      steady = setTimeout(() => { tries = 0; }, 5000);              // a server that hangs up at once keeps the long pauses
      tell('open');
      listenForLife();
    };
    mine.onmessage = ({ data }) => {
      listenForLife();
      let message = data;
      try { message = JSON.parse(data); } catch { /* plain text or binary */ }
      if (message?.type === 'pong') return;
      const id = idOf(message);
      if (id !== undefined && id === last) return;                  // the same one again after a new start
      onMessage(message);
      if (id !== undefined) last = id;                              // only after onMessage has taken it
    };
    mine.onclose = ({ code, reason }) => {
      if (endOn.includes(code)) { drop(); ended = true; tell('ended', { code, reason }); } else later();
    };
  }

  const now = () => { if (!ended) { tries = 0; connect(); } };
  const onOnline = () => now();
  const onVisible = () => { if (document.visibilityState !== 'visible' || ended) return; if (socket?.readyState === WebSocket.OPEN) ask(); else if (state !== 'connecting') now(); };
  // An open socket keeps the page out of the back/forward cache.
  const onHide = () => { if (!ended) { drop(); tell('waiting'); } };
  const onShow = ({ persisted }) => { if (persisted) now(); };
  addEventListener('online', onOnline);
  addEventListener('pagehide', onHide);
  addEventListener('pageshow', onShow);
  document.addEventListener('visibilitychange', onVisible);
  connect();

  return {
    /** True when it left this device. That is no proof that it arrived. */
    send(message) { if (socket?.readyState !== WebSocket.OPEN) return false; socket.send(typeof message === 'string' ? message : JSON.stringify(message)); return true; },
    /** For a "Try again" button, and after a new sign-in. */
    retry() { if (!closed) { ended = false; now(); } },
    /** For sign-out. Make a new connection for the next person. */
    close() {
      closed = ended = true; drop(); tell('ended');
      removeEventListener('online', onOnline); removeEventListener('pagehide', onHide); removeEventListener('pageshow', onShow);
      document.removeEventListener('visibilitychange', onVisible);
    },
    get state() { return state; },
    get last() { return last; },
  };
}
