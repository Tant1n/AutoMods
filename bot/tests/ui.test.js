const test = require('node:test');
const assert = require('node:assert/strict');
const { panel } = require('../src/utils/components');
const { buildLeaderboardPanel } = require('../src/commands/leaderboard');

test('panel returns Components V2 payload', () => {
  const payload = panel({ type: 'system', heading: 'TEST', subtitle: 'S', intro: 'intro', blocks: ['b'] });
  assert.ok(Array.isArray(payload.components));
  assert.equal(payload.components.length, 1);
  assert.equal(payload.flags, 1 << 15); // IsComponentsV2
});

test('leaderboard panel adds navigation row', () => {
  process.env.VALE_DB_PATH = require('node:path').join(require('node:os').tmpdir(), 'vale-lb-nonexistent.db');
  for (const k of Object.keys(require.cache)) if (k.includes('src\\db') || k.includes('src\\growth')) delete require.cache[k];
  const { data } = buildLeaderboardPanel('guild', 0);
  assert.equal(data.flags, 1 << 15);
  assert.ok(data.components[0]);
  const { closeDb } = require('../src/db');
  closeDb();
});
