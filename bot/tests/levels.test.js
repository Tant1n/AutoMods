const test = require('node:test');
const assert = require('node:assert/strict');
const { xpForLevel, levelFromXp, progressForXp, rankForLevel } = require('../src/growth/levels');

test('level thresholds are monotonic and level 1 starts at 0', () => {
  assert.equal(xpForLevel(1), 0);
  assert.equal(levelFromXp(0), 1);
  for (let l=2;l<=120;l++) assert.ok(xpForLevel(l) > xpForLevel(l-1));
});

test('rank mapping matches roadmap', () => {
  assert.equal(rankForLevel(1).name, 'Росток');
  assert.equal(rankForLevel(5).name, 'Путник');
  assert.equal(rankForLevel(10).name, 'Лесной странник');
  assert.equal(rankForLevel(20).name, 'Хранитель рощи');
  assert.equal(rankForLevel(30).name, 'Дух леса');
  assert.equal(rankForLevel(50).name, 'Сердце VALE');
  assert.equal(rankForLevel(75).name, 'Древний хранитель');
  assert.equal(rankForLevel(100).name, 'Легенда VALE');
});

test('progress reports in-level XP and needed XP', () => {
  const p = progressForXp(xpForLevel(2) + 10);
  assert.equal(p.level, 2);
  assert.equal(p.inLevel, 10);
  assert.ok(p.needed > 0);
  assert.ok(p.progress >= 0 && p.progress <= 1);
});
