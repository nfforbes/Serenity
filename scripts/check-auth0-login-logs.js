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
  if (!tokenRes.body?.access_token) {
    console.error('token failed', tokenRes.status, String(tokenRes.raw).slice(0, 300));
    process.exit(1);
  }
  const token = tokenRes.body.access_token;
  const payload = JSON.parse(
    Buffer.from(token.split('.')[1], 'base64url').toString()
  );
  console.log('mgmt scopes include read:logs?', /\bread:logs\b/.test(payload.scope || ''));
  console.log('scopes:', payload.scope || '(none)');

  // Recent logs
  const logs = await req(
    'GET',
    `https://${domain}/api/v2/logs?per_page=30&sort=date:-1&fields=date,type,description,client_name,client_id,ip,user_name,user_id,details,hostname&include_fields=true`,
    { Authorization: `Bearer ${token}` }
  );
  console.log('logs status', logs.status);
  if (logs.status >= 300) {
    console.log(String(logs.raw).slice(0, 500));
    process.exit(1);
  }

  const typeMap = {
    s: 'Success Login',
    f: 'Failed Login',
    fp: 'Failed Login (Wrong Password)',
    fu: 'Failed Login (Invalid Email/Username)',
    sepft: 'Success Exchange (Password)',
    fepft: 'Failed Exchange',
    seacft: 'Success Exchange (Auth Code)',
    feacft: 'Failed Exchange (Auth Code)',
    fsa: 'Failed Silent Auth',
    scoa: 'Success CORS',
    fcoa: 'Failed CORS',
    ss: 'Success Signup',
    fs: 'Failed Signup',
  };

  for (const log of logs.body || []) {
    const label = typeMap[log.type] || log.type;
    console.log(
      [
        log.date,
        label,
        log.client_name || '',
        log.description || '',
        log.user_name || log.user_id || '',
      ].join(' | ')
    );
    if (log.type && String(log.type).startsWith('f') && log.details) {
      const err =
        log.details.error ||
        log.details.errorMessage ||
        log.details.reason ||
        log.details;
      console.log('  detail:', JSON.stringify(err).slice(0, 400));
    }
  }

  // Current Serenitì app config (safe fields)
  const client = await req(
    'GET',
    `https://${domain}/api/v2/clients/${encodeURIComponent(env.AUTH0_CLIENT_ID)}?fields=name,app_type,callbacks,allowed_logout_urls,web_origins,token_endpoint_auth_method,oidc_conformant&include_fields=true`,
    { Authorization: `Bearer ${token}` }
  );
  console.log('\nSerenitì app config status', client.status);
  console.log(JSON.stringify(client.body, null, 2));

  console.log('\nLocal AUTH0_BASE_URL=', env.AUTH0_BASE_URL);
  console.log('Local AUTH0_CLIENT_ID ends with', String(env.AUTH0_CLIENT_ID).slice(-6));
})();
