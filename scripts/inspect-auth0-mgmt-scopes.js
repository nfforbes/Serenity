const fs = require('fs');
const path = require('path');
const https = require('https');

const root = path.resolve(__dirname, '..');
const env = {};
for (const line of fs.readFileSync(path.join(root, '.env.local'), 'utf8').split(/\r?\n/)) {
  const t = line.trim();
  if (!t || t.startsWith('#')) continue;
  const i = t.indexOf('=');
  if (i <= 0) continue;
  let v = t.slice(i + 1).trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
  env[t.slice(0, i).trim()] = v;
}

function request(method, url, headers, body) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const req = https.request(
      {
        method,
        hostname: u.hostname,
        path: u.pathname + u.search,
        headers: {
          ...headers,
          ...(body ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) } : {}),
        },
      },
      (res) => {
        let data = '';
        res.on('data', (c) => (data += c));
        res.on('end', () => {
          let parsed = data;
          try { parsed = data ? JSON.parse(data) : null; } catch {}
          resolve({ status: res.statusCode, body: parsed, raw: data });
        });
      }
    );
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

(async () => {
  const domain = env.AUTH0_DOMAIN.replace(/^https?:\/\//, '').replace(/\/$/, '');
  const tokenRes = await request('POST', `https://${domain}/oauth/token`, {}, JSON.stringify({
    client_id: env.MANAGEMENT_AUTH0_CLIENT_ID,
    client_secret: env.MANAGEMENT_AUTH0_CLIENT_SECRET,
    audience: `https://${domain}/api/v2/`,
    grant_type: 'client_credentials',
  }));
  const token = tokenRes.body.access_token;
  // Inspect token scopes
  const parts = token.split('.');
  const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString());
  console.log('Management token scopes:');
  console.log(payload.scope || '(none)');
  console.log('sub:', payload.sub || payload.azp || '');

  // Try list client grants for this M2M app
  const grants = await request(
    'GET',
    `https://${domain}/api/v2/client-grants?client_id=${encodeURIComponent(env.MANAGEMENT_AUTH0_CLIENT_ID)}`,
    { Authorization: `Bearer ${token}` }
  );
  console.log('client-grants status', grants.status);
  if (grants.status < 300) {
    console.log(JSON.stringify(grants.body, null, 2).slice(0, 1500));
  } else {
    console.log(grants.raw.slice(0, 300));
  }
})();
