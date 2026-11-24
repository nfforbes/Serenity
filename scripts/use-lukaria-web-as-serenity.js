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

  // Original Lukaria regular_web (has longstanding client secret)
  const lukariaWebId = 'vnQ9ksQEBfHYMpSW6z0g0EkLjtl4EgFz';
  // Converted former SPA
  const convertedId = 'W764VrLtYRDEM12J9U2aRRkT9tZ2xGAh';

  const callbacks = [
    'https://serenity-phi-green.vercel.app/api/auth/callback',
    'https://serenity-n4solutions-1981-projects.vercel.app/api/auth/callback',
    'https://localhost:3500/api/auth/callback',
    'http://localhost:3000/api/auth/callback',
  ];
  const logouts = [
    'https://serenity-phi-green.vercel.app',
    'https://serenity-n4solutions-1981-projects.vercel.app',
    'https://localhost:3500',
    'http://localhost:3000',
  ];

  const upd = await req(
    'PATCH',
    `https://${domain}/api/v2/clients/${lukariaWebId}`,
    { Authorization: `Bearer ${token}` },
    JSON.stringify({
      name: 'Serenitì',
      description: 'Serenitì by LuKaria Next.js application',
      callbacks,
      allowed_logout_urls: logouts,
      web_origins: logouts,
      allowed_origins: logouts,
      oidc_conformant: true,
      token_endpoint_auth_method: 'client_secret_post',
      grant_types: ['authorization_code', 'refresh_token'],
      jwt_configuration: { alg: 'RS256' },
    })
  );
  console.log('Lukaria→Serenitì configure', upd.status, upd.body?.name);

  const ren = await req(
    'PATCH',
    `https://${domain}/api/v2/clients/${convertedId}`,
    { Authorization: `Bearer ${token}` },
    JSON.stringify({ name: 'Serenitì (converted SPA — unused)' })
  );
  console.log('Converted SPA rename', ren.status, ren.body?.name);

  const updates = {
    AUTH0_CLIENT_ID: lukariaWebId,
    AUTH0_CLIENT_SECRET: env.AUTH0_CLIENT_SECRET,
    AUTH0_DOMAIN: domain,
    AUTH0_ISSUER_BASE_URL: env.AUTH0_ISSUER_BASE_URL || `https://${domain}`,
    AUTH0_BASE_URL: 'https://serenity-phi-green.vercel.app',
    NEXT_PUBLIC_AUTH0_BASE_URL: 'https://serenity-phi-green.vercel.app',
  };
  upsertEnvFile(path.join(root, '.env.local'), updates);
  fs.writeFileSync(
    path.join(root, '.auth0-serenity-creds.json'),
    JSON.stringify(updates, null, 2)
  );
  console.log('Pointed .env.local AUTH0_CLIENT_ID at Serenitì regular_web (former Lukaria)');
})();
