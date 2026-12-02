const {getSettings}=require('./settings');
const { openDb } = require('../db');
const { progressForXp, rankForLevel, RANKS } = require('./levels');

const MESSAGE_COOLDOWN_MS = 60_000;
const MESSAGE_MIN_XP = 15;
const MESSAGE_MAX_XP = 25;
const VOICE_XP_PER_MINUTE = 5;
const DAILY_XP = 100;
const BANNER_THEMES = ['forest', 'midnight', 'autumn', 'emerald'];

function now() { return Date.now(); }

function ensureUser(db, guildId, userId, ts = now()) {
  db.prepare(`
    INSERT INTO users (guild_id, user_id, xp, total_xp, messages, voice_minutes, last_message_xp_at, daily_claimed_at, banner_theme, created_at, updated_at)
    VALUES (?, ?, 0, 0, 0, 0, 0, NULL, 'forest', ?, ?)
    ON CONFLICT(guild_id, user_id) DO NOTHING
  `).run(guildId, userId, ts, ts);
}

function getUser(guildId, userId) {
  const db = openDb();
  ensureUser(db, guildId, userId);
  return db.prepare('SELECT * FROM users WHERE guild_id = ? AND user_id = ?').get(guildId, userId);
}

function withUser(guildId, userId, fn) {
  const db = openDb();
  db.exec('BEGIN IMMEDIATE');
  try {
    ensureUser(db, guildId, userId);
    const before = db.prepare('SELECT * FROM users WHERE guild_id = ? AND user_id = ?').get(guildId, userId);
    const result = fn({ db, before });
    const after = db.prepare('SELECT * FROM users WHERE guild_id = ? AND user_id = ?').get(guildId, userId);
    db.exec('COMMIT');
    return { ...result, before, after };
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function logXp(db, guildId, userId, actorId, delta, reason, ts) {
  db.prepare('INSERT INTO xp_log (guild_id, user_id, actor_id, delta, reason, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(guildId, userId, actorId || null, delta, reason, ts);
}

function applyDelta({ guildId, userId, delta, reason, actorId = null, ts = now(), messageInc = 0, voiceMinutesInc = 0, setDailyClaimedAt }) {
  return withUser(guildId, userId, ({ db, before }) => {
    const nextTotal = Math.max(0, before.total_xp + delta);
    const actualDelta = nextTotal - before.total_xp;
    const dailyClaimedAt = setDailyClaimedAt === undefined ? before.daily_claimed_at : setDailyClaimedAt;
    db.prepare(`
      UPDATE users SET xp = ?, total_xp = ?, messages = messages + ?, voice_minutes = voice_minutes + ?, daily_claimed_at = ?, updated_at = ?
      WHERE guild_id = ? AND user_id = ?
    `).run(nextTotal, nextTotal, messageInc, voiceMinutesInc, dailyClaimedAt, ts, guildId, userId);
    if (actualDelta !== 0) logXp(db, guildId, userId, actorId, actualDelta, reason, ts);
    return { delta: actualDelta };
  });
}

function awardMessageXp({ guildId, userId, ts = now(), random = Math.random }) {
  return withUser(guildId, userId, ({ db, before }) => {
    const config=getSettings(db);
    if (before.last_message_xp_at && ts - before.last_message_xp_at < config.cooldown*1000) {
      return { awarded: 0, reason: 'cooldown' };
    }
    const roll = Math.min(0.999999, Math.max(0, Number(random())));
    const gain = config.min + Math.floor(roll * (config.max - config.min + 1));
    const nextTotal = before.total_xp + gain;
    db.prepare(`
      UPDATE users SET xp = ?, total_xp = ?, messages = messages + 1, last_message_xp_at = ?, updated_at = ?
      WHERE guild_id = ? AND user_id = ?
    `).run(nextTotal, nextTotal, ts, ts, guildId, userId);
    logXp(db, guildId, userId, null, gain, 'message', ts);
    return { awarded: gain, reason: 'ok' };
  });
}

function awardVoiceMinutes({ guildId, userId, minutes, ts = now() }) {
  const mins = Math.max(0, Math.floor(Number(minutes) || 0));
  if (!mins) return { before: getUser(guildId, userId), after: getUser(guildId, userId), awarded: 0 };
  const gain = mins * getSettings().voice;
  const res = applyDelta({ guildId, userId, delta: gain, reason: `voice:${mins}m`, ts, voiceMinutesInc: mins });
  return { ...res, awarded: res.delta };
}

function claimDaily({ guildId, userId, ts = now(), tz = process.env.VALE_DAILY_TZ || 'UTC' }) {
  return withUser(guildId, userId, ({ db, before }) => {
    const lastKey = before.daily_claimed_at ? dayKey(before.daily_claimed_at, tz) : null;
    const currentKey = dayKey(ts, tz);
    if (lastKey === currentKey) return { awarded: 0, reason: 'already_claimed', dayKey: currentKey };
    const reward=getSettings(db).daily;
    const nextTotal = before.total_xp + reward;
    db.prepare('UPDATE users SET xp = ?, total_xp = ?, daily_claimed_at = ?, updated_at = ? WHERE guild_id = ? AND user_id = ?')
      .run(nextTotal, nextTotal, ts, ts, guildId, userId);
    logXp(db, guildId, userId, null, reward, 'daily', ts);
    return { awarded: reward, reason: 'ok', dayKey: currentKey };
  });
}

function dayKey(ts, tz) {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(ts));
    const get = (t) => parts.find(p => p.type === t)?.value;
    return `${get('year')}-${get('month')}-${get('day')}`;
  } catch {
    return new Date(ts).toISOString().slice(0, 10);
  }
}

function setBannerTheme({ guildId, userId, theme, ts = now() }) {
  if (!BANNER_THEMES.includes(theme)) throw new Error('Неизвестная тема карточки.');
  return withUser(guildId, userId, ({ db }) => {
    db.prepare('UPDATE users SET banner_theme = ?, updated_at = ? WHERE guild_id = ? AND user_id = ?').run(theme, ts, guildId, userId);
    return { theme };
  });
}

function getLeaderboard(guildId, limit = 10, offset = 0) {
  const db = openDb();
  const safeLimit = Math.min(25, Math.max(1, Math.floor(Number(limit) || 10)));
  const safeOffset = Math.max(0, Math.floor(Number(offset) || 0));
  const rows = db.prepare(`
    SELECT user_id, xp, total_xp, messages, voice_minutes, banner_theme
    FROM users WHERE guild_id = ?
    ORDER BY total_xp DESC, user_id ASC
    LIMIT ? OFFSET ?
  `).all(guildId, safeLimit, safeOffset);
  const total = db.prepare('SELECT COUNT(*) AS count FROM users WHERE guild_id = ?').get(guildId).count;
  return { rows, total, limit: safeLimit, offset: safeOffset };
}

function getRank(guildId, userId) {
  const db = openDb();
  ensureUser(db, guildId, userId);
  const row = db.prepare('SELECT total_xp FROM users WHERE guild_id = ? AND user_id = ?').get(guildId, userId);
  const higher = db.prepare('SELECT COUNT(*) AS count FROM users WHERE guild_id = ? AND total_xp > ?').get(guildId, row.total_xp).count;
  return higher + 1;
}

function getProfile(guildId, userId) {
  const user = getUser(guildId, userId);
  const progress = progressForXp(user.total_xp);
  const rank = rankForLevel(progress.level);
  const position = getRank(guildId, userId);
  return { user, progress, rank, position };
}

function adminAddXp({ guildId, userId, amount, actorId }) { return applyDelta({ guildId, userId, delta: Math.max(0, Math.floor(amount)), reason: 'admin:add', actorId }); }
function adminRemoveXp({ guildId, userId, amount, actorId }) { return applyDelta({ guildId, userId, delta: -Math.max(0, Math.floor(amount)), reason: 'admin:remove', actorId }); }
function adminResetXp({ guildId, userId, actorId }) {
  const user = getUser(guildId, userId);
  return applyDelta({ guildId, userId, delta: -user.total_xp, reason: 'admin:reset', actorId, setDailyClaimedAt: null });
}

module.exports = {
  MESSAGE_COOLDOWN_MS, MESSAGE_MIN_XP, MESSAGE_MAX_XP, VOICE_XP_PER_MINUTE, DAILY_XP, BANNER_THEMES, RANKS,
  getUser, getProfile, getLeaderboard, getRank, awardMessageXp, awardVoiceMinutes, claimDaily,
  setBannerTheme, adminAddXp, adminRemoveXp, adminResetXp, dayKey
};
