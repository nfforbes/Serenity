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
  const clientId = env.AUTH0_CLIENT_ID;

  const get = await req(
    'GET',
    `https://${domain}/api/v2/clients/${clientId}?fields=name,app_type,token_endpoint_auth_method,callbacks,allowed_logout_urls&include_fields=true`,
    { Authorization: `Bearer ${token}` }
  );
  console.log('Before:', JSON.stringify(get.body, null, 2));

  const patch = await req(
    'PATCH',
    `https://${domain}/api/v2/clients/${clientId}`,
    { Authorization: `Bearer ${token}` },
    JSON.stringify({
      name: 'Serenitì',
      app_type: 'regular_web',
      token_endpoint_auth_method: 'client_secret_post',
    })
  );
  console.log('Convert status', patch.status);
  console.log(String(patch.raw).slice(0, 600));
})();
