// A very small driver for an installed Chrome, Edge or Chromium (Node 22 or newer, no packages).
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const env = process.env;
const PLACES = [env.CHROME_PATH,
  ...[env.PROGRAMFILES, env['PROGRAMFILES(X86)'], env.LOCALAPPDATA].filter(Boolean).flatMap((dir) => [join(dir, 'Google/Chrome/Application/chrome.exe'), join(dir, 'Microsoft/Edge/Application/msedge.exe')]),
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge', '/snap/bin/chromium'];

export const findChrome = () => PLACES.find((path) => path && existsSync(path));

export async function launch(flags = []) {
  if (typeof WebSocket === 'undefined') throw new Error('This script needs Node 22 or newer.');
  const chrome = findChrome();
  if (!chrome) throw new Error('No Chrome, Edge or Chromium found. Install one, or set CHROME_PATH to its program file.');
  const dir = mkdtempSync(join(tmpdir(), 'pwa-skills-'));
  // The sandbox stays on. In a container without one, set PWA_SKILLS_NO_SANDBOX=1.
  const proc = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--no-default-browser-check', '--disable-component-update', '--hide-scrollbars',
    ...(env.PWA_SKILLS_NO_SANDBOX ? ['--no-sandbox'] : []), ...flags, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const clean = () => { try { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch { /* Windows may still hold a file */ } };
  let address;
  try {
    address = await new Promise((ok, no) => {
      let text = '';
      const timer = setTimeout(() => { proc.kill(); no(new Error('Chrome did not start in 30 seconds.')); }, 30000);
      proc.stderr.on('data', (data) => { text += data; const found = text.match(/ws:\/\/\S+/); if (found) { clearTimeout(timer); ok(found[0]); } });
      proc.on('error', no);
      proc.on('exit', () => { clearTimeout(timer); no(new Error(`Chrome did not start.\n${text.slice(-500)}`)); });
    });
  } catch (error) { clean(); throw error; }
  const socket = new WebSocket(address);
  await new Promise((ok, no) => { socket.onopen = ok; socket.onerror = () => no(new Error('No connection to Chrome.')); });

  let id = 0;
  const waiting = new Map();
  const listeners = new Set();
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (!message.id) { listeners.forEach((listener) => listener(message)); return; }
    const { ok, no, method } = waiting.get(message.id);
    waiting.delete(message.id);
    if (message.error) no(new Error(`${method}: ${message.error.message}`)); else ok(message.result);
  };
  const send = (method, params = {}, sessionId) => new Promise((ok, no) => { id += 1; waiting.set(id, { ok, no, method }); socket.send(JSON.stringify({ id, method, params, sessionId })); });

  async function page({ width = 412, height = 915 } = {}) {
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const call = (method, params) => send(method, params, sessionId);
    await Promise.all(['Page.enable', 'Runtime.enable'].map((method) => call(method)));
    await call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    return {
      call,
      /** Waits for the load event. Returns the browser's error text, or null when the page opened. */
      async goto(url, limit = 20000) {
        let listener;
        const loaded = new Promise((ok) => {
          listener = (message) => { if (message.sessionId === sessionId && message.method === 'Page.loadEventFired') ok(null); };
          listeners.add(listener);
          setTimeout(() => ok(null), limit).unref();
        });
        const { errorText } = await call('Page.navigate', { url });
        if (!errorText) await loaded;
        listeners.delete(listener);
        return errorText || null;
      },
      async run(code) {
        const { result, exceptionDetails } = await call('Runtime.evaluate', { expression: code, awaitPromise: true, returnByValue: true });
        if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
        return result.value;
      },
      async picture({ transparent = false, clip } = {}) {
        await call('Emulation.setDefaultBackgroundColorOverride', transparent ? { color: { r: 0, g: 0, b: 0, a: 0 } } : {});
        return Buffer.from((await call('Page.captureScreenshot', { format: 'png', clip })).data, 'base64');
      },
      close: () => send('Target.closeTarget', { targetId }),
    };
  }

  return {
    page,
    async close() {
      const gone = new Promise((ok) => { proc.on('exit', ok); });
      if (proc.exitCode === null) { send('Browser.close').catch(() => {}); await Promise.race([gone, new Promise((ok) => { setTimeout(ok, 5000).unref(); })]); proc.kill(); }
      clean();
    },
  };
}
