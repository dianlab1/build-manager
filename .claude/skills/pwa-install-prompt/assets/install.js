/*! pwa-skills: pwa-install-prompt/install.js 1.0.0 (keep this line, then "npx github:pwalive/pwa-skills outdated" can compare) */
/*
 * An install button that appears only when it can do something.
 * From PWA Skills (MIT). https://www.pwa.live/projects/pwa-skills/
 *
 *   <button type="button" id="install" hidden>Install App</button>
 *   <p id="install-help" hidden>Tap Share, then Add to Home Screen.</p>
 *
 *   setupInstall({ button: document.querySelector('#install'), help: document.querySelector('#install-help') });
 *
 * Load it early: browsers send `beforeinstallprompt` once, soon after the page loads.
 */
export const isInstalledApp = () => navigator.standalone === true
  || ['standalone', 'minimal-ui', 'fullscreen', 'window-controls-overlay'].some((mode) => matchMedia(`(display-mode: ${mode})`).matches);

// iPadOS calls itself a Mac. A Mac has no touch screen.
export const isAppleMobile = () => /iphone|ipad|ipod/i.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export function setupInstall({ button, help, onEvent = () => {} }) {
  if (isInstalledApp()) return;
  let saved = null;

  addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    saved = event;
    button.hidden = false;
    onEvent('available');
  });

  button.addEventListener('click', async () => {
    if (!saved) return;
    const event = saved;
    saved = null;                              // each event works once
    button.hidden = true;                      // the browser sends a new event if it may be shown again
    await event.prompt();                      // must start inside the click
    const { outcome } = await event.userChoice;
    onEvent(outcome);                          // 'accepted' or 'dismissed'
  });

  addEventListener('appinstalled', () => {
    saved = null;
    button.hidden = true;
    onEvent('installed');
  });

  // Safari has no install event, so iPhone and iPad get one line of help instead.
  if (help && isAppleMobile()) help.hidden = false;
}
