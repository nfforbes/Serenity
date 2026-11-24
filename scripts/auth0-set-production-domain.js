const fs = require('fs');
const https = require('https');
const path = require('path');

const root = path.resolve(__dirname, '..');
const env = {};
for (const line of fs
  .readFileSync(path.join(root, '.env.local'), 'utf8')
  .split(/\r?\n/)) {
  const t = line.trim();
  if (!t || t.startsWith('#')) continue;
  const i = t.indexOf('=');
  if (i <= 0) continue;
  let v = t.slice(i + 1).trim();
  if (
    (v.startsWith('"') && v.endsWith('"')) ||
    (v.startsWith("'") && v.endsWith("'"))
  )
    v = v.slice(1, -1);
  env[t.slice(0, i).trim()] = v;
}

function req(method, url, headers, body) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const r = https.request(
      {
        method,
        hostname: u.hostname,
        path: u.pathname + u.search,
        headers: {
          ...headers,
          ...(body
            ? {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(body),
              }
            : {}),
        },
      },
      (res) => {
        let d = '';
        res.on('data', (c) => (d += c));
        res.on('end', () => {
          let p = d;
          try {
            p = JSON.parse(d);
          } catch {}
          resolve({ status: res.statusCode, body: p, raw: d });
        });
      }
    );
    r.on('error', reject);
    if (body) r.write(body);
    r.end();
  });
}

function upsertEnvFile(filePath, updates) {
  let text = fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : '';
  const lines = text.split(/\r?\n/);
  const pending = new Set(Object.keys(updates));
  const out = lines.map((line) => {
    const t = line.trim();
    if (!t || t.startsWith('#')) return line;
    const i = t.indexOf('=');
    if (i <= 0) return line;
    const key = t.slice(0, i).trim();
    if (pending.has(key)) {
      pending.delete(key);
      return `${key}=${updates[key]}`;
    }
    return line;
  });
  for (const key of pending) out.push(`${key}=${updates[key]}`);
  while (out.length && out[out.length - 1] === '') out.pop();
  fs.writeFileSync(filePath, out.join('\n') + '\n');
}

(async () => {
  const domain = env.AUTH0_DOMAIN.replace(/^https?:\/\//, '').replace(/\/$/, '');
  const clientId = env.AUTH0_CLIENT_ID;
  const site = 'https://serenity.lukariagroup.com';

  const tokenRes = await req(
    'POST',
    `https://${domain}/oauth/token`,
    {},
    JSON.stringify({
      client_id: env.MANAGEMENT_AUTH0_CLIENT_ID,
      client_secret: env.MANAGEMENT_AUTH0_CLIENT_SECRET,
      audience: `https://${domain}/api/v2/`,
      grant_type: 'client_credentials',
    })
  );
  const token = tokenRes.body.access_token;

  const callbacks = [
    `${site}/api/auth/callback`,
    'https://serenity-phi-green.vercel.app/api/auth/callback',
    'https://serenity-n4solutions-1981-projects.vercel.app/api/auth/callback',
    'https://localhost:3500/api/auth/callback',
    'http://localhost:3000/api/auth/callback',
  ];
  const logouts = [
    site,
    'https://serenity-phi-green.vercel.app',
    'https://serenity-n4solutions-1981-projects.vercel.app',
    'https://localhost:3500',
    'http://localhost:3000',
  ];

  const upd = await req(
    'PATCH',
    `https://${domain}/api/v2/clients/${clientId}`,
    { Authorization: `Bearer ${token}` },
    JSON.stringify({
      name: 'Serenitì',
      callbacks,
      allowed_logout_urls: logouts,
      web_origins: logouts,
      allowed_origins: logouts,
    })
  );
  console.log('Auth0 URLs update', upd.status, upd.body?.name);

  const updates = {
    AUTH0_BASE_URL: site,
    NEXT_PUBLIC_AUTH0_BASE_URL: site,
    APP_BASE_URL: site,
  };
  upsertEnvFile(path.join(root, '.env.local'), updates);
  console.log('Updated local base URLs to', site);
})();
