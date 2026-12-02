const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

function withTempDb(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vale-db-'));
  const dbPath = path.join(dir, 'test.db');
  process.env.VALE_DB_PATH = dbPath;
  for (const k of Object.keys(require.cache)) {
    if (k.includes(`${path.sep}src${path.sep}db${path.sep}`) || k.includes(`${path.sep}src${path.sep}growth${path.sep}`)) delete require.cache[k];
  }
  const xp = require('../src/growth/xp');
  const { closeDb } = require('../src/db');
  try { return fn(xp); } finally { closeDb(); fs.rmSync(dir, { recursive: true, force: true }); }
}

test('message XP awards 15-25 and respects 60s cooldown', () => {
  withTempDb((xp) => {
    const g = 'g1', u = 'u1';
    const a = xp.awardMessageXp({ guildId: g, userId: u, ts: 1000, random: () => 0 });
    assert.equal(a.awarded, 15);
    const b = xp.awardMessageXp({ guildId: g, userId: u, ts: 2000, random: () => 0.999 });
    assert.equal(b.awarded, 0);
    assert.equal(b.reason, 'cooldown');
    const c = xp.awardMessageXp({ guildId: g, userId: u, ts: 61001, random: () => 0.999 });
    assert.equal(c.awarded, 25);
    const profile = xp.getProfile(g, u);
    assert.equal(profile.user.total_xp, 40);
    assert.equal(profile.user.messages, 2);
  });
});

test('daily can be claimed once per day key and grants 100 XP', () => {
  withTempDb((xp) => {
    const g='g1', u='u1';
    const a = xp.claimDaily({ guildId: g, userId: u, ts: Date.UTC(2026,0,1,10,0,0), tz: 'UTC' });
    assert.equal(a.awarded, 100);
    const b = xp.claimDaily({ guildId: g, userId: u, ts: Date.UTC(2026,0,1,23,59,0), tz: 'UTC' });
    assert.equal(b.awarded, 0);
    const c = xp.claimDaily({ guildId: g, userId: u, ts: Date.UTC(2026,0,2,0,0,0), tz: 'UTC' });
    assert.equal(c.awarded, 100);
    assert.equal(xp.getProfile(g,u).progress.totalXp, 200);
  });
});

test('admin remove/reset do not go below zero', () => {
  withTempDb((xp) => {
    const g='g1', u='u1';
    xp.adminAddXp({ guildId:g, userId:u, amount:50, actorId:'a' });
    const rem = xp.adminRemoveXp({ guildId:g, userId:u, amount:999, actorId:'a' });
    assert.equal(rem.after.total_xp, 0);
    xp.adminAddXp({ guildId:g, userId:u, amount:30, actorId:'a' });
    const reset = xp.adminResetXp({ guildId:g, userId:u, actorId:'a' });
    assert.equal(reset.after.total_xp, 0);
    assert.equal(reset.after.daily_claimed_at, null);
  });
});
