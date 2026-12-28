/*! pwa-skills: pwa-push/send.mjs 1.0.0 (keep this line, then "npx github:pwalive/pwa-skills outdated" can compare) */
/*
 * The server's side of web push for Node 20 or newer: npm install web-push
 * From PWA Skills (MIT). https://www.pwa.live/projects/pwa-skills/
 */
import webpush from 'web-push';

webpush.setVapidDetails(process.env.VAPID_SUBJECT, process.env.VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);

/**
 * Sends one message to many devices. `remove(endpoint)` must delete that subscription from your database.
 * Returns { sent, removed, failed }. "Sent" means the push service took it, not that a person saw it.
 */
export async function notify(subscriptions, message, { remove, ttl = 86400, urgency = 'normal' }) {
  const count = { sent: 0, removed: 0, failed: 0 };
  const queue = [...subscriptions];
  const work = async () => {
    for (let subscription = queue.pop(); subscription; subscription = queue.pop()) {
      try {
        await webpush.sendNotification(subscription, JSON.stringify(message), { TTL: ttl, urgency });
        count.sent += 1;
      } catch (error) {
        if (error.statusCode === 404 || error.statusCode === 410) { await remove(subscription.endpoint); count.removed += 1; } else count.failed += 1;
      }
    }
  };
  await Promise.all(Array.from({ length: 10 }, work));
  return count;
}
