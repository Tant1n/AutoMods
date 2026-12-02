const RANKS = [
  { level: 1, name: 'Росток', emoji: '🌱', env: 'VALE_RANK_ROLE_1' },
  { level: 5, name: 'Путник', emoji: '🍃', env: 'VALE_RANK_ROLE_5' },
  { level: 10, name: 'Лесной странник', emoji: '🌿', env: 'VALE_RANK_ROLE_10' },
  { level: 20, name: 'Хранитель рощи', emoji: '🌳', env: 'VALE_RANK_ROLE_20' },
  { level: 30, name: 'Дух леса', emoji: '🍀', env: 'VALE_RANK_ROLE_30' },
  { level: 50, name: 'Сердце VALE', emoji: '💎', env: 'VALE_RANK_ROLE_50' },
  { level: 75, name: 'Древний хранитель', emoji: '🌌', env: 'VALE_RANK_ROLE_75' },
  { level: 100, name: 'Легенда VALE', emoji: '👑', env: 'VALE_RANK_ROLE_100' }
];

const LEVEL_BASE = 150;
const LEVEL_GROWTH = 50;

function xpForLevel(level) {
  if (level <= 1) return 0;
  let total = 0;
  for (let l = 1; l < level; l++) total += LEVEL_BASE + LEVEL_GROWTH * (l - 1);
  return total;
}

function levelFromXp(totalXp) {
  const xp = Math.max(0, Math.floor(Number(totalXp) || 0));
  let level = 1;
  while (xp >= xpForLevel(level + 1)) level += 1;
  return level;
}

function progressForXp(totalXp) {
  const xp = Math.max(0, Math.floor(Number(totalXp) || 0));
  const level = levelFromXp(xp);
  const currentLevelXp = xpForLevel(level);
  const nextLevelXp = xpForLevel(level + 1);
  const inLevel = xp - currentLevelXp;
  const needed = Math.max(1, nextLevelXp - currentLevelXp);
  return {
    level,
    totalXp: xp,
    currentLevelXp,
    nextLevelXp,
    inLevel,
    needed,
    progress: Math.min(1, Math.max(0, inLevel / needed))
  };
}

function rankForLevel(level) {
  let current = RANKS[0];
  for (const rank of RANKS) if (level >= rank.level) current = rank;
  return current;
}

module.exports = { RANKS, LEVEL_BASE, LEVEL_GROWTH, xpForLevel, levelFromXp, progressForXp, rankForLevel };
