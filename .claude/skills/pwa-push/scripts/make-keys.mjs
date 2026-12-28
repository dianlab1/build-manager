#!/usr/bin/env node
/*
 * Makes VAPID keys on this computer and adds them to an env file. No packages, no network.
 *   node make-keys.mjs --subject mailto:you@example.com [--file .env]
 * Only the public key is printed, so the private key does not end up in a chat or a log.
 */
import { generateKeyPairSync } from 'node:crypto';
import { appendFileSync, existsSync, readFileSync } from 'node:fs';

const option = (name, fallback) => { const at = process.argv.indexOf(`--${name}`); return at > 0 ? process.argv[at + 1] : fallback; };
const stop = (text) => { console.error(text); process.exit(1); };
const file = option('file', '.env');
const subject = option('subject');
if (!subject || !/^(mailto:[^@\s]+@[^@\s]+\.[^@\s]+|https:\/\/\S+)$/.test(subject)) stop('Say who is responsible for the messages: --subject mailto:you@example.com');
const old = existsSync(file) ? readFileSync(file, 'utf8') : '';
if (/^\s*(export\s+)?VAPID_/m.test(old)) stop(`${file} already has VAPID keys. Keep them: new keys cut off everyone who subscribed with the old ones.`);

const key = generateKeyPairSync('ec', { namedCurve: 'prime256v1' }).privateKey.export({ format: 'jwk' });
const publicKey = Buffer.concat([Buffer.from([4]), Buffer.from(key.x, 'base64url'), Buffer.from(key.y, 'base64url')]).toString('base64url');
appendFileSync(file, `${old && !old.endsWith('\n') ? '\n' : ''}VAPID_SUBJECT=${subject}\nVAPID_PUBLIC_KEY=${publicKey}\nVAPID_PRIVATE_KEY=${key.d}\n`, { mode: 0o600 });
console.log(`Public key (goes in your page): ${publicKey}\nBoth keys are in ${file}. Keep that file on the server and out of git.`);
