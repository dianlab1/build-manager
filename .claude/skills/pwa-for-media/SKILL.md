---
name: pwa-for-media
description: PWA plan for music, podcast, radio, video and audiobook apps, covering playback in the background, lock screen controls, downloads, seeking and storage. Use when the project plays audio or video and should be installable or play offline.
license: MIT
metadata:
  author: pwa.live
  version: "1.2.0"
  category: app-types
---

# PWA for Audio and Video

Goal: plays on with the screen off, shows its name on the lock screen, and downloads really play offline.

## The service worker

- Leave range requests to the network, as the template in `pwa-service-worker` does. A saved complete file as the answer to a range request breaks seeking, above all in Safari.
- Never save media "when played". People do not expect it and it fills the phone.

## Downloads

1. A button per episode with its size, progress and a way to delete it.
2. Store the file in the private file system or as a Blob in the database, not in the shared cache.
3. Play it with `URL.createObjectURL(file)`. Seeking then works everywhere. Release the address when finished.
4. Check `navigator.storage.estimate()` before, ask for lasting storage after.
5. Large files in Chrome: Background Fetch as a bonus. On iPhone the app must stay open. Say so.

Download only what the rights allow. Protected streams (DRM) have their own offline rules.

## Lock screen and headphones

```js
if ('mediaSession' in navigator) {
  navigator.mediaSession.metadata = new MediaMetadata({ title, artist, album, artwork: [{ src: cover, sizes: '512x512', type: 'image/png' }] });
  const on = (name, run) => { try { navigator.mediaSession.setActionHandler(name, run); } catch { /* not supported here */ } };
  on('play', () => player.play());
  on('pause', () => player.pause());
  on('seekbackward', () => { player.currentTime -= 15; });
  on('seekforward', () => { player.currentTime += 30; });
}
```

## Playback

- Start sound only after a tap. `play()` returns a promise that can be refused.
- Use one `<audio>` element for the whole app. A new element for each track stops the background playback on iPhone.
- Test the change to the next track with the screen off.
- Save the position every few seconds and at `pagehide`.
- Do not use Web Audio for simple playback. It can fall silent in the background.

## Accessibility

Captions for video, a transcript for spoken audio, buttons with names, and no player that can only be dragged.

## Check

1. iPhone, installed app, screen off, 20 minutes, change of track.
2. A phone call in between.
3. Download, flight mode, seek to the middle.
4. Delete a download: the storage really gets smaller.

Look at real ones: [Music and video apps on pwa.live](https://www.pwa.live/directory/apps/music-video-and-tickets/)
