/*! pwa-skills: pwa-push/push-client.js 1.0.0 (keep this line, then "npx github:pwalive/pwa-skills outdated" can compare) */
/*
 * The page's side of web push. From PWA Skills (MIT). https://www.pwa.live/projects/pwa-skills/
 * Call turnOn() from a click, never when the page loads.
 */
const toBytes = (key) => {
  const text = atob((key + '='.repeat((4 - (key.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(text, (letter) => letter.charCodeAt(0));
};
const send = (url, method, body) => fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

/** 'on', 'off', 'blocked', 'install-first' (iPhone and iPad in a browser tab) or 'unsupported'. */
export async function pushState() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
    const apple = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    return apple && !navigator.standalone ? 'install-first' : 'unsupported';
  }
  if (Notification.permission === 'denied') return 'blocked';
  const registration = await navigator.serviceWorker.getRegistration();
  return registration && await registration.pushManager.getSubscription() ? 'on' : 'off';
}

export async function turnOn({ publicKey, url = '/api/push/subscriptions' }) {
  const permission = await Notification.requestPermission();   // first, while the click still counts
  if (permission !== 'granted') return pushState();
  const registration = await navigator.serviceWorker.ready;
  const old = await registration.pushManager.getSubscription();
  const subscription = old || await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toBytes(publicKey) });
  const response = await send(url, 'POST', subscription);
  if (!response.ok) { await subscription.unsubscribe(); throw new Error(`The server did not save the subscription (${response.status}).`); }
  return 'on';
}

/** Also call this when the person signs out, or the next person on this device gets their messages. */
export async function turnOff({ url = '/api/push/subscriptions' } = {}) {
  const registration = await navigator.serviceWorker.getRegistration();
  const subscription = registration && await registration.pushManager.getSubscription();
  if (!subscription) return 'off';
  await send(url, 'DELETE', { endpoint: subscription.endpoint }).catch(() => {});
  await subscription.unsubscribe();
  return 'off';
}
