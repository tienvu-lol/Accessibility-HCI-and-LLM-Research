const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createApp } = require('../server');

test('PUBLIC_DEMO=1: no secrets needed, no login, static UI only, API refused', async () => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'console-'));
  const app = createApp({ dataDir, env: { NODE_ENV: 'production', PUBLIC_DEMO: '1' } });
  const base = `http://127.0.0.1:${await app.listen(0)}`;
  const get = (u, o = {}) => fetch(base + u, { redirect: 'manual', ...o });
  try {
    assert.equal((await get('/healthz')).status, 200);
    for (const u of ['/', '/login.html', '/login.html?demo=1']) assert.equal((await get(u)).headers.get('location'), '/?demo=1');
    assert.equal((await get('/?demo=1')).status, 200);
    assert.equal((await get('/demo-state.json')).status, 200);
    assert.equal((await get('/api/state')).status, 403);
    assert.equal((await get('/api/keys/openai', { method: 'PUT', body: '{"key":"x"}' })).status, 403);
    assert.equal((await get('/api/worker/claim', { method: 'POST', body: '{}' })).status, 403);
    assert.equal((await get('/api/launcher/poll', { method: 'POST', body: '{}' })).status, 403);
  } finally { await app.close(); fs.rmSync(dataDir, { recursive: true, force: true }); }
});
