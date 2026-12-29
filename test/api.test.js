'use strict';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const net = require('net');
const path = require('path');
const { spawn } = require('child_process');

const root = path.join(__dirname, '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'paisaroast-test-'));
const preload = path.join(tmp, 'offline.js');
const children = new Set();
const auditFiles = [];
let server;

// Every test server is offline. Rate-limit tests use an in-memory mock.
fs.writeFileSync(preload, [
  "'use strict';",
  "const fs = require('fs');",
  "const net = require('net');",
  "function audit(kind) { fs.appendFileSync(process.env.TEST_AUDIT_FILE, kind + '\\n'); }",
  "net.Socket.prototype.connect = function () { audit('blocked'); throw new Error('Outbound network disabled in tests'); };",
  "globalThis.fetch = async function (url) {",
  "  const u = String(url);",
  "  if (process.env.TEST_MOCK_SARVAM === '1') {",
  "    let data = null;",
  "    if (u === 'https://api.sarvam.ai/translate') data = { translated_text: 'mock translation' };",
  "    if (u === 'https://api.sarvam.ai/text-to-speech') data = { audios: ['bW9jaw=='] };",
  "    if (data) {",
  "      audit('mock');",
  "      return new Response(JSON.stringify(data), { status: 200, headers: { 'Content-Type': 'application/json' } });",
  "    }",
  "  }",
  "  audit('blocked');",
  "  throw new Error('Outbound network disabled in tests');",
  "};",
].join('\n'));

function freePort() {
  return new Promise((resolve, reject) => {
    const s = net.createServer();
    s.once('error', reject);
    s.listen(0, '127.0.0.1', () => {
      const port = s.address().port;
      s.close((err) => err ? reject(err) : resolve(port));
    });
  });
}

function audit(s) {
  return fs.readFileSync(s.auditFile, 'utf8').split('\n').filter(Boolean);
}

async function startServer(overrides = {}) {
  const port = await freePort();
  const id = auditFiles.length;
  const auditFile = path.join(tmp, 'audit-' + id + '.log');
  fs.writeFileSync(auditFile, '');
  auditFiles.push(auditFile);
  // Do not pass real credentials or other environment settings to the test server.
  const env = {
    PORT: String(port),
    SARVAM_API_KEY: '',
    SARVAM_LLM_MODEL: 'sarvam-105b',
    SARVAM_STT_MODEL: 'saaras:v4',
    SARVAM_TTS_MODEL: 'bulbul:v3',
    SARVAM_TRANSLATE_MODEL: 'mayura:v1',
    RATE_LIMIT_PER_IP_HOURLY: '15',
    RATE_LIMIT_GLOBAL_DAILY: '150',
    TRUST_PROXY_HOPS: '1',
    TEST_AUDIT_FILE: auditFile,
    TEST_MOCK_SARVAM: '0',
  };
  for (const name of ['PATH', 'Path', 'SystemRoot', 'TEMP', 'TMP', 'TMPDIR']) {
    if (process.env[name] !== undefined) env[name] = process.env[name];
  }
  Object.assign(env, overrides);

  const child = spawn(process.execPath, ['--require', preload, path.join(root, 'server.js')], {
    cwd: root,
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });
  children.add(child);
  let logs = '';
  const exited = new Promise((resolve) => {
    child.once('error', (err) => { logs += err.message; children.delete(child); resolve(); });
    child.once('close', () => { children.delete(child); resolve(); });
  });

  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => finish(new Error('Server startup timed out.\n' + logs)), 10000);
    function finish(err) {
      clearTimeout(timer);
      if (err) reject(err); else resolve();
    }
    function collect(chunk) {
      logs += chunk.toString();
      if (logs.includes('PaisaRoast running on')) finish();
    }
    child.stdout.on('data', collect);
    child.stderr.on('data', collect);
    exited.then(() => finish(new Error('Server exited during startup.\n' + logs)));
  });

  const base = 'http://127.0.0.1:' + port;
  const s = {
    auditFile,
    get(route) {
      return fetch(base + route, { signal: AbortSignal.timeout(10000) });
    },
    post(route, body, ip) {
      const headers = { 'Content-Type': 'application/json' };
      if (ip) headers['X-Forwarded-For'] = ip;
      return fetch(base + route, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(10000),
      });
    },
    async json(route, body, ip) {
      const res = body === undefined ? await s.get(route) : await s.post(route, body, ip);
      return { status: res.status, headers: res.headers, body: await res.json() };
    },
    raw(route, options) {
      return fetch(base + route, { method: 'POST', ...options, signal: AbortSignal.timeout(10000) });
    },
    async stop() {
      if (!children.has(child)) return;
      const timer = setTimeout(() => child.kill('SIGKILL'), 3000);
      child.kill();
      await exited;
      clearTimeout(timer);
    },
  };
  return s;
}

async function withServer(overrides, fn) {
  const s = await startServer(overrides);
  try {
    await fn(s);
  } finally {
    await s.stop();
  }
}

before(async () => { server = await startServer(); });

after(async () => {
  try {
    if (server) await server.stop();
    for (const child of children) child.kill('SIGKILL');
    for (const file of auditFiles) {
      const events = fs.readFileSync(file, 'utf8');
      assert.ok(!events.includes('blocked'), 'A test attempted an unexpected outbound request');
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('serves the app and its offline assets', async () => {
  const files = [
    ['/', '/index.html', /text\/html/],
    ['/index.html', '/index.html', /text\/html/],
    ['/styles.css', '/styles.css', /text\/css/],
    ['/app.js', '/app.js', /javascript/],
    ['/i18n.js', '/i18n.js', /javascript/],
    ['/local-engine.js', '/local-engine.js', /javascript/],
    ['/sw.js', '/sw.js', /javascript/],
    ['/manifest.json', '/manifest.json', /json/],
    ['/icons/icon.svg', '/icons/icon.svg', /image\/svg\+xml/],
    ['/icons/icon-192.png', '/icons/icon-192.png', /image\/png/],
    ['/icons/icon-512.png', '/icons/icon-512.png', /image\/png/],
  ];
  for (const [route, file, type] of files) {
    const res = await server.get(route);
    assert.equal(res.status, 200, route);
    assert.match(res.headers.get('content-type') || '', type, route);
    const received = Buffer.from(await res.arrayBuffer());
    const expected = fs.readFileSync(path.join(root, 'public', file));
    assert.ok(received.equals(expected), route + ' content');
  }
  const html = await (await server.get('/')).text();
  for (const view of ['home', 'check', 'insights']) {
    assert.ok(html.includes('id="main-tab-' + view + '"'), view + ' tab');
  }
});

test('does not serve server files and returns JSON for unknown API routes', async () => {
  for (const route of ['/server.js', '/package.json', '/.env', '/.env.example', '/api/does-not-exist']) {
    const res = await server.get(route);
    assert.equal(res.status, 404, route);
    if (route.startsWith('/api/')) assert.equal((await res.json()).error, 'Not found');
    else await res.arrayBuffer();
  }
});

test('reports offline health, language support and local storage', async () => {
  const health = await server.json('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.body.ok, true);
  assert.equal(health.body.storage, 'browser-localStorage');
  assert.equal(health.body.timeZone, 'Asia/Kolkata');
  assert.equal(health.body.sarvam.configured, false);
  assert.deepEqual(health.body.sarvam.models, {
    llm: 'sarvam-105b', stt: 'saaras:v4', tts: 'bulbul:v3', translate: 'mayura:v1',
  });
  const config = await server.json('/api/config');
  assert.equal(config.status, 200);
  assert.equal(Object.keys(config.body.languages).length, 11);
  for (const lang of ['en-IN', 'hi-IN', 'mr-IN']) assert.ok(config.body.languages[lang]);
});

test('rejects empty or invalid input on API routes', async () => {
  const cases = [
    ['/api/log-expense', {}, 400],
    ['/api/log-expense', { text: '   ', amount: -10 }, 400],
    ['/api/should-i-buy', {}, 400],
    ['/api/should-i-buy', { item: 'Headphones', price: 0 }, 400],
    ['/api/bought-anyway', { item: 'Headphones', price: -1 }, 400],
    ['/api/translate', { text: 'Hello', target: 'xx-XX' }, 400],
    ['/api/translate', { text: '', target: 'hi-IN' }, 400],
    ['/api/translate', { texts: [], target: 'mr-IN' }, 400],
    ['/api/tts', {}, 400],
    ['/api/tts', { text: '   ' }, 400],
    ['/api/stt', {}, 400],
    ['/api/parse-sms', {}, 422],
  ];
  for (const [route, body, status] of cases) {
    const res = await server.json(route, body);
    assert.equal(res.status, status, route + ' ' + JSON.stringify(body));
    assert.equal(typeof res.body.error, 'string', route);
  }
});

test('rejects malformed JSON and missing audio uploads', async () => {
  const malformed = await server.raw('/api/log-expense', {
    headers: { 'Content-Type': 'application/json' },
    body: '{invalid',
  });
  assert.equal(malformed.status, 400);
  assert.equal(typeof (await malformed.json()).error, 'string');

  const emptyUpload = await server.raw('/api/stt', { body: new FormData() });
  assert.equal(emptyUpload.status, 400);
  assert.equal((await emptyUpload.json()).error, 'No audio received.');

  const form = new FormData();
  form.append('file', new Blob([], { type: 'audio/wav' }), 'empty.wav');
  const emptyFile = await server.raw('/api/stt', { body: form });
  assert.equal(emptyFile.status, 400);
});

test('handles expenses, SMS and purchase checks without an API key', async () => {
  const expense = await server.json('/api/log-expense', { text: 'Chai 120', language: 'hi-IN' });
  assert.equal(expense.status, 200);
  assert.equal(expense.body.expense.amount, 120);
  assert.notEqual(expense.body.engine, 'sarvam');

  const sms = await server.json('/api/parse-sms', { text: 'Rs.250 debited from your account to UBER on 28-12-2026.' });
  assert.equal(sms.status, 200);

  const purchase = await server.json('/api/should-i-buy', { item: 'Headphones', price: 1500 });
  assert.equal(purchase.status, 200);
  assert.equal(purchase.body.check.price, 1500);

  for (const route of ['/api/tts', '/api/translate']) {
    const res = await server.json(route, { text: 'Save money', target: 'hi-IN', source: 'en-IN' });
    assert.equal(res.status, 503, route);
    assert.equal(res.body.code, 'no_key', route);
  }
  const same = await server.json('/api/translate', { text: 'Save money', source: 'en-IN', target: 'en-IN' });
  assert.equal(same.status, 200);
  assert.equal(same.body.translated_text, 'Save money');

  const health = await server.json('/api/health');
  assert.equal(health.body.rateLimit.globalUsedToday, 0);
  assert.deepEqual(audit(server), []);
});

test('enforces mocked per-IP and global rate limits', async () => {
  await withServer({
    SARVAM_API_KEY: 'test-placeholder',
    TEST_MOCK_SARVAM: '1',
    RATE_LIMIT_PER_IP_HOURLY: '1',
    RATE_LIMIT_GLOBAL_DAILY: '2',
  }, async (s) => {
    const first = '192.0.2.1';
    const second = '192.0.2.2';
    const third = '192.0.2.3';

    const invalid = await s.json('/api/tts', { text: '' }, first);
    assert.equal(invalid.status, 400);
    assert.deepEqual(audit(s), []);

    const ok = await s.json('/api/tts', { text: 'Save money' }, first);
    assert.equal(ok.status, 200);
    assert.equal(ok.body.engine, 'sarvam');

    const ipLimited = await s.json('/api/tts', { text: 'Save more money' }, first);
    assert.equal(ipLimited.status, 429);
    assert.equal(ipLimited.body.code, 'rate_limited');
    assert.ok(Number(ipLimited.headers.get('retry-after')) > 0);

    const other = await s.json('/api/translate', { text: 'Hello', source: 'en-IN', target: 'hi-IN' }, second);
    assert.equal(other.status, 200);
    assert.equal(other.body.engine, 'sarvam');

    const globalLimited = await s.json('/api/tts', { text: 'Save money' }, third);
    assert.equal(globalLimited.status, 429);
    assert.equal(globalLimited.body.code, 'rate_limited');

    const fallback = await s.json('/api/translate', { text: 'Hello', source: 'en-IN', target: 'mr-IN' }, third);
    assert.equal(fallback.status, 200);
    assert.equal(fallback.body.engine, 'fallback');
    assert.equal(fallback.body.rateLimited, true);
    assert.equal(fallback.body.translated_text, 'Hello');

    const health = await s.json('/api/health');
    assert.equal(health.body.rateLimit.globalUsedToday, 2);
    assert.equal(health.body.rateLimit.globalRemainingToday, 0);
    assert.equal(health.body.rateLimit.blocked.ip, 1);
    assert.equal(health.body.rateLimit.blocked.global, 2);
    assert.deepEqual(audit(s), ['mock', 'mock']);
  });
});

test('a zero rate limit disables Sarvam calls', async () => {
  await withServer({
    SARVAM_API_KEY: 'test-placeholder',
    TEST_MOCK_SARVAM: '1',
    RATE_LIMIT_PER_IP_HOURLY: '0',
  }, async (s) => {
    const res = await s.json('/api/tts', { text: 'Save money' });
    assert.equal(res.status, 429);
    assert.deepEqual(audit(s), []);
  });
});
