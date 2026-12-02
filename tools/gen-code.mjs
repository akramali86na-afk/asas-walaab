#!/usr/bin/env node
// Activation-code generator — keep this file private, never publish it.
//
//   node tools/gen-code.mjs 01012345678          -> code for one number
//   node tools/gen-code.mjs --csv out.csv < list  -> one line per phone number
//   node tools/gen-code.mjs --verify 0101.. CODE  -> check a code
//
// The algorithm must stay identical to src/license.ts (asboo-v1|<phone>, HMAC-SHA256,
// Crockford base32, first 10 chars, grouped 4-4-2).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const root = path.resolve(import.meta.dirname, '..');
const secret = fs.readFileSync(path.join(root, 'private', 'secret.txt'), 'utf8').trim();

const B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const AR = '٠١٢٣٤٥٦٧٨٩';

function normalizePhone(input) {
  let s = String(input).replace(/[٠-٩]/g, (c) => String(AR.indexOf(c))).replace(/[^\d]/g, '');
  if (s.startsWith('00')) s = s.slice(2);
  if (s.startsWith('20') && s.length === 12 && /^201[0125]\d{8}$/.test(s)) s = '0' + s.slice(2);
  if (s.length === 10 && /^1[0125]\d{8}$/.test(s)) s = '0' + s;
  if (/^01[0125]\d{8}$/.test(s)) return s;
  return /^\d{8,15}$/.test(s) ? s : null;
}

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

function codeFor(phone) {
  const mac = crypto.createHmac('sha256', secret).update('asboo-v1|' + phone, 'utf8').digest();
  const raw = base32(mac, 10);
  return raw.slice(0, 4) + '-' + raw.slice(4, 8) + '-' + raw.slice(8);
}

const args = process.argv.slice(2);
if (args[0] === '--verify') {
  const phone = normalizePhone(args[1]);
  const code = String(args[2] || '').toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/[IL]/g, '1').replace(/O/g, '0');
  if (!phone) { console.error('bad phone'); process.exit(2); }
  const expected = codeFor(phone).replace(/-/g, '');
  const ok = code === expected;
  console.log(ok ? 'VALID' : 'INVALID', ok ? '' : `(expected ${codeFor(phone)})`);
  process.exit(ok ? 0 : 1);
}

if (args[0] === '--csv') {
  const out = args[1] || 'codes.csv';
  const stdin = fs.readFileSync(0, 'utf8').split(/\r?\n/);
  const rows = ['phone,code'];
  for (const line of stdin) {
    const phone = normalizePhone(line);
    if (!phone) continue;
    rows.push(`${phone},${codeFor(phone)}`);
  }
  fs.writeFileSync(out, rows.join('\n') + '\n');
  console.log(`wrote ${rows.length - 1} codes to ${out}`);
  process.exit(0);
}

if (args.length === 1) {
  const phone = normalizePhone(args[0]);
  if (!phone) { console.error('رقم غير صحيح. اكتبه بالشكل 01xxxxxxxxx'); process.exit(2); }
  console.log(codeFor(phone));
  process.exit(0);
}

console.log(`usage:
  node tools/gen-code.mjs <phone>              print one activation code
  node tools/gen-code.mjs --verify <phone> <code>
  node tools/gen-code.mjs --csv codes.csv < phones.txt`);
