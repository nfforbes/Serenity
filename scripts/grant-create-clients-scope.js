const fs = require('fs');
const https = require('https');
const path = require('path');

const env = {};
for (const line of fs
  .readFileSync(path.join(__dirname, '..', '.env.local'), 'utf8')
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

(async () => {
  const domain = env.AUTH0_DOMAIN.replace(/^https?:\/\//, '').replace(
    /\/$/,
    ''
  );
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
  const grantId = 'cgr_C1o8Z1nNzgbj0KB7';
  const scopes = [
    'create:client_grants',
    'read:users',
    'update:users',
    'delete:users',
    'create:users',
    'read:users_app_metadata',
    'read:clients',
    'update:clients',
    'create:clients',
    'read:client_keys',
    'update:client_keys',
    'read:resource_servers',
    'update:resource_servers',
    'create:resource_servers',
    'read:roles',
    'read:client_grants',
    'update:client_grants',
  ];
  const patch = await req(
    'PATCH',
    `https://${domain}/api/v2/client-grants/${grantId}`,
    { Authorization: `Bearer ${token}` },
    JSON.stringify({ scope: scopes })
  );
  console.log('patch status', patch.status);
  console.log(String(patch.raw).slice(0, 800));
})();
