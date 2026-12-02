// Cloudflare Worker: Single-device activation verifier for asas-walaab.
// Bindings required:
//   - KV Namespace: ACTIVATIONS
//   - Secret: APP_SECRET (exact 64-hex string from private/secret.txt)
//   - Optional Secret: ADMIN_KEY (for resetting a customer's device via POST /admin/reset)

const ALLOWED_ORIGIN = 'https://akramali86na-afk.github.io';
const B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

function corsHeaders(origin) {
  const allow = origin === ALLOWED_ORIGIN || origin?.startsWith('http://localhost') || origin?.startsWith('http://127.0.0.1')
    ? origin
    : ALLOWED_ORIGIN;
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Content-Type': 'application/json; charset=utf-8',
  };
}

function base32(bytes, chars) {
  let bits = 0, value = 0, out = '';
  for (let i = 0; i < bytes.length && out.length < chars; i++) {
    value = (value << 8) | bytes[i];
    bits += 8;
    while (bits >= 5 && out.length < chars) {
      out += B32[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (out.length < chars && bits > 0) out += B32[(value << (5 - bits)) & 31];
  return out;
}

async function expectedCode(secret, phone) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(`asboo-v1|${phone}`));
  const raw = base32(new Uint8Array(sig), 10);
  return `${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8)}`;
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const headers = corsHeaders(origin);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers });
    }

    const url = new URL(request.url);

    if (request.method === 'GET' && url.pathname === '/stats') {
      let count = 0;
      let cursor;
      do {
        const res = await env.ACTIVATIONS.list({ cursor });
        count += res.keys.length;
        cursor = res.list_complete ? undefined : res.cursor;
      } while (cursor);
      return new Response(JSON.stringify({ ok: true, count }), { status: 200, headers });
    }

    if (request.method !== 'POST') {
      return new Response(JSON.stringify({ valid: false, reason: 'method_not_allowed' }), { status: 405, headers });
    }

    if (url.pathname === '/check') {
      const body = await request.json().catch(() => ({}));
      const phone = String(body.phone || '').trim();
      const device = String(body.device || '').trim();
      if (!/^01[0125]\d{8}$/.test(phone) || !device) {
        return new Response(JSON.stringify({ valid: false, reason: 'invalid_input' }), { status: 200, headers });
      }
      const existing = await env.ACTIVATIONS.get(phone, 'json');
      if (!existing || existing.device !== device) {
        return new Response(JSON.stringify({ valid: false, reason: 'revoked' }), { status: 200, headers });
      }
      return new Response(JSON.stringify({ valid: true }), { status: 200, headers });
    }

    // Optional admin reset: POST /admin/reset with { phone } and Authorization: Bearer <APP_SECRET>
    if (url.pathname === '/admin/reset') {
      const auth = request.headers.get('Authorization') || '';
      const adminSecret = env.ADMIN_KEY || env.APP_SECRET;
      if (!adminSecret || auth !== `Bearer ${adminSecret}`) {
        return new Response(JSON.stringify({ ok: false, error: 'unauthorized' }), { status: 401, headers });
      }
      const body = await request.json().catch(() => ({}));
      const phone = String(body.phone || '').trim();
      if (!/^01[0125]\d{8}$/.test(phone)) {
        return new Response(JSON.stringify({ ok: false, error: 'bad_phone' }), { status: 400, headers });
      }
      await env.ACTIVATIONS.delete(phone);
      return new Response(JSON.stringify({ ok: true, reset: phone }), { status: 200, headers });
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return new Response(JSON.stringify({ valid: false, reason: 'bad_json' }), { status: 400, headers });
    }

    const phone = String(body.phone || '').trim();
    const code = String(body.code || '').trim().toUpperCase();
    const device = String(body.device || '').trim();

    if (!/^01[0125]\d{8}$/.test(phone) || !device || device.length < 8) {
      return new Response(JSON.stringify({ valid: false, reason: 'invalid_input' }), { status: 400, headers });
    }

    const expected = await expectedCode(env.APP_SECRET, phone);
    if (code !== expected) {
      return new Response(JSON.stringify({ valid: false, reason: 'invalid_code' }), { status: 200, headers });
    }

    const existing = await env.ACTIVATIONS.get(phone, 'json');
    if (existing) {
      if (existing.device === device) {
        return new Response(JSON.stringify({ valid: true }), { status: 200, headers });
      }
      return new Response(JSON.stringify({ valid: false, reason: 'used_on_another_device' }), { status: 200, headers });
    }

    await env.ACTIVATIONS.put(phone, JSON.stringify({ device, code, at: new Date().toISOString() }));
    return new Response(JSON.stringify({ valid: true }), { status: 200, headers });
  },
};
