const fs = require('fs');
const path = require('path');
const https = require('https');

const root = path.resolve(__dirname, '..');
const envPath = path.join(root, '.env.local');

function parseEnv(file) {
  const env = {};
  if (!fs.existsSync(file)) return env;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const i = t.indexOf('=');
    if (i <= 0) continue;
    let v = t.slice(i + 1).trim();
    if (
      (v.startsWith('"') && v.endsWith('"')) ||
      (v.startsWith("'") && v.endsWith("'"))
    ) {
      v = v.slice(1, -1);
    }
    env[t.slice(0, i).trim()] = v;
  }
  return env;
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
          ...(body
            ? {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(body),
              }
            : {}),
        },
      },
      (res) => {
        let data = '';
        res.on('data', (c) => (data += c));
        res.on('end', () => {
          let parsed = data;
          try {
            parsed = data ? JSON.parse(data) : null;
          } catch {
            /* keep string */
          }
          resolve({ status: res.statusCode, body: parsed, raw: data });
        });
      }
    );
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

async function main() {
  const env = parseEnv(envPath);
  const domain = (env.AUTH0_DOMAIN || '')
    .replace(/^https?:\/\//, '')
    .replace(/\/$/, '');
  const mgmtId = env.MANAGEMENT_AUTH0_CLIENT_ID;
  const mgmtSecret = env.MANAGEMENT_AUTH0_CLIENT_SECRET;
  if (!domain || !mgmtId || !mgmtSecret) {
    console.error(
      'Missing AUTH0_DOMAIN or MANAGEMENT_AUTH0_CLIENT_ID/SECRET in .env.local'
    );
    process.exit(1);
  }

  console.log('Auth0 domain:', domain);
  console.log('Getting management token...');

  const tokenRes = await request(
    'POST',
    `https://${domain}/oauth/token`,
    {},
    JSON.stringify({
      client_id: mgmtId,
      client_secret: mgmtSecret,
      audience: `https://${domain}/api/v2/`,
      grant_type: 'client_credentials',
    })
  );
  if (tokenRes.status >= 300 || !tokenRes.body?.access_token) {
    console.error('Token error', tokenRes.status, tokenRes.raw?.slice?.(0, 300));
    process.exit(1);
  }
  const token = tokenRes.body.access_token;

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
  const origins = [
    'https://serenity-phi-green.vercel.app',
    'https://serenity-n4solutions-1981-projects.vercel.app',
    'https://localhost:3500',
    'http://localhost:3000',
  ];

  // Find existing Serenitì app
  console.log('Listing applications...');
  const listRes = await request(
    'GET',
    `https://${domain}/api/v2/clients?fields=client_id,name,app_type&include_fields=true&per_page=100`,
    { Authorization: `Bearer ${token}` }
  );
  if (listRes.status >= 300) {
    console.error('List clients failed', listRes.status, listRes.raw?.slice?.(0, 400));
    process.exit(1);
  }
  const clients = Array.isArray(listRes.body) ? listRes.body : [];
  let app = clients.find(
    (c) =>
      String(c.name || '').toLowerCase() === 'serenity' ||
      String(c.name || '').toLowerCase() === 'serenitì' ||
      String(c.name || '').toLowerCase().includes('serenit') ||
      String(c.name || '').toLowerCase() === 'serentity'
  );

  if (app) {
    console.log('Found existing app:', app.name, app.client_id);
    const patchBody = JSON.stringify({
      name: 'Serenitì',
      callbacks,
      allowed_logout_urls: logouts,
      web_origins: origins,
      allowed_origins: origins,
      oidc_conformant: true,
      grant_types: ['authorization_code', 'refresh_token'],
      jwt_configuration: { alg: 'RS256' },
    });
    const upd = await request(
      'PATCH',
      `https://${domain}/api/v2/clients/${app.client_id}`,
      { Authorization: `Bearer ${token}` },
      patchBody
    );
    if (upd.status >= 300) {
      console.error('Update failed', upd.status, upd.raw?.slice?.(0, 400));
      process.exit(1);
    }
    app = upd.body;
    // secret not returned on update — rotate to get a new one
    console.log('Rotating client secret...');
    const rot = await request(
      'POST',
      `https://${domain}/api/v2/clients/${app.client_id}/rotate-secret`,
      { Authorization: `Bearer ${token}` }
    );
    if (rot.status >= 300 || !rot.body?.client_secret) {
      console.error('Rotate secret failed', rot.status, rot.raw?.slice?.(0, 400));
      process.exit(1);
    }
    app = rot.body;
  } else {
    console.log('Creating Serenitì regular web application...');
    const createBody = JSON.stringify({
      name: 'Serenitì',
      description: 'Serenitì by LuKaria Next.js app',
      app_type: 'regular_web',
      callbacks,
      allowed_logout_urls: logouts,
      web_origins: origins,
      allowed_origins: origins,
      oidc_conformant: true,
      token_endpoint_auth_method: 'client_secret_post',
      grant_types: ['authorization_code', 'refresh_token'],
      jwt_configuration: { alg: 'RS256' },
    });
    const created = await request(
      'POST',
      `https://${domain}/api/v2/clients`,
      { Authorization: `Bearer ${token}` },
      createBody
    );
    if (created.status >= 300 || !created.body?.client_id) {
      console.error('Create failed', created.status, created.raw?.slice?.(0, 500));
      process.exit(1);
    }
    app = created.body;
  }

  if (!app.client_id || !app.client_secret) {
    console.error('Missing client_id or client_secret in Auth0 response');
    process.exit(1);
  }

  // Write credentials to a temp file for the updater (not printed)
  const out = {
    AUTH0_CLIENT_ID: app.client_id,
    AUTH0_CLIENT_SECRET: app.client_secret,
    AUTH0_DOMAIN: domain,
    AUTH0_ISSUER_BASE_URL: env.AUTH0_ISSUER_BASE_URL || `https://${domain}`,
    AUTH0_BASE_URL: 'https://serenity-phi-green.vercel.app',
    NEXT_PUBLIC_AUTH0_BASE_URL: 'https://serenity-phi-green.vercel.app',
  };
  fs.writeFileSync(
    path.join(root, '.auth0-serenity-creds.json'),
    JSON.stringify(out),
    { mode: 0o600 }
  );
  console.log('Created/updated Auth0 app name=Serenitì');
  console.log('client_id length=', app.client_id.length);
  console.log('Wrote .auth0-serenity-creds.json (gitignored)');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
