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

  const listRes = await req(
    'GET',
    `https://${domain}/api/v2/clients?fields=client_id,name,app_type&include_fields=true&per_page=100`,
    { Authorization: `Bearer ${token}` }
  );
  const clients = listRes.body || [];
  for (const c of clients) {
    console.log(`- ${c.name} [${c.app_type}]`);
  }

  // Restore SPA if we renamed it to Serenitì earlier
  const wrongSpa = clients.find(
    (c) =>
      c.app_type === 'spa' &&
      (String(c.name).toLowerCase() === 'serenity' ||
        String(c.name).toLowerCase() === 'serenitì' ||
        String(c.name).toLowerCase().includes('serenit') ||
        c.client_id === 'W764VrLtYRDEM12J9U2aRRkT9tZ2xGAh')
  );
  if (wrongSpa) {
    const restore = await req(
      'PATCH',
      `https://${domain}/api/v2/clients/${wrongSpa.client_id}`,
      { Authorization: `Bearer ${token}` },
      JSON.stringify({ name: 'Svelte by Lukaria' })
    );
    console.log('Restored SPA name status', restore.status, restore.body?.name);
  }

  const currentId = env.AUTH0_CLIENT_ID;
  const target =
    clients.find((c) => c.client_id === currentId) ||
    clients.find((c) => c.app_type === 'regular_web' && /lukaria/i.test(c.name)) ||
    clients.find((c) => c.app_type === 'regular_web');

  if (!target) {
    console.error('No regular_web Auth0 app found to configure');
    process.exit(1);
  }
  console.log('Target app:', target.name, target.client_id, target.app_type);
  console.log(
    'Matches current AUTH0_CLIENT_ID?',
    target.client_id === currentId
  );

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
    `https://${domain}/api/v2/clients/${target.client_id}`,
    { Authorization: `Bearer ${token}` },
    JSON.stringify({
      name: 'Serenitì',
      description: 'Serenitì by LuKaria Next.js application',
      callbacks,
      allowed_logout_urls: logouts,
      web_origins: logouts,
      allowed_origins: logouts,
      oidc_conformant: true,
      grant_types: ['authorization_code', 'refresh_token'],
      jwt_configuration: { alg: 'RS256' },
    })
  );
  if (upd.status >= 300) {
    console.error('Update failed', upd.status, String(upd.raw).slice(0, 500));
    process.exit(1);
  }
  console.log('Configured Auth0 app as Serenitì with Vercel + localhost URLs');

  if (!env.AUTH0_CLIENT_SECRET) {
    console.error('AUTH0_CLIENT_SECRET missing in .env.local (cannot rotate without update:client_keys)');
    process.exit(1);
  }

  const updates = {
    AUTH0_CLIENT_ID: target.client_id,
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
  console.log('Updated .env.local (base URLs + client id). Secret unchanged (no rotate scope).');
  console.log('client_id length=', target.client_id.length);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
