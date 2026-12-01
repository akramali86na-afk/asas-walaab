#!/usr/bin/env node
// Admin link generator — binds admin panel access to your laptop's current public IP
// and a short-lived HMAC signature derived from private/secret.txt.
//
//   node tools/admin-link.mjs              -> uses current public IP, valid 2 hours
//   node tools/admin-link.mjs --hours 6    -> valid 6 hours
//   node tools/admin-link.mjs --ip 1.2.3.4 -> bind to a specific public IP
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const root = path.resolve(import.meta.dirname, '..');
const secret = fs.readFileSync(path.join(root, 'private', 'secret.txt'), 'utf8').trim();
const SITE_URL = 'https://akramali86na-afk.github.io/asas-walaab/';
const B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

function base32(buf, chars) {
  let bits = 0, value = 0, out = '';
  for (let i = 0; i < buf.length && out.length < chars; i++) {
    value = (value << 8) | buf[i];
    bits += 8;
    while (bits >= 5 && out.length < chars) {
      out += B32[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (out.length < chars && bits > 0) out += B32[(value << (5 - bits)) & 31];
  return out;
}

const args = process.argv.slice(2);
let hours = 2;
let ip = '';
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--hours' && args[i + 1]) hours = Number(args[++i]) || 2;
  if (args[i] === '--ip' && args[i + 1]) ip = args[++i].trim();
}

if (!ip) {
  const res = await fetch('https://api.ipify.org?format=json');
  if (!res.ok) throw new Error('Failed to fetch public IP');
  const data = await res.json();
  ip = String(data.ip || '').trim();
}
if (!ip) throw new Error('No IP resolved');

const exp = Date.now() + Math.round(hours * 3600 * 1000);
const sig = base32(crypto.createHmac('sha256', secret).update(`admin-v1|${ip}|${exp}`, 'utf8').digest(), 16);
const url = `${SITE_URL}#admin=${ip}~${exp}~${sig}`;

console.log(`IP:      ${ip}`);
console.log(`Valid:   ${hours} hour(s)`);
console.log(`Admin:   ${url}`);
