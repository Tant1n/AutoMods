const { createCanvas, loadImage, GlobalFonts } = require('@napi-rs/canvas');

const THEMES = {
  forest:   { bg1: '#14291c', bg2: '#0b1711', accent: '#7ebc7a', soft: '#d7ead2', panel: 'rgba(255,255,255,0.06)' },
  midnight: { bg1: '#171c32', bg2: '#0d1020', accent: '#a39bdc', soft: '#ddd8f7', panel: 'rgba(255,255,255,0.06)' },
  autumn:   { bg1: '#38251c', bg2: '#20130f', accent: '#dfac69', soft: '#f3dfc2', panel: 'rgba(255,255,255,0.06)' },
  emerald:  { bg1: '#0d3029', bg2: '#071c18', accent: '#4be6ac', soft: '#caf7e5', panel: 'rgba(255,255,255,0.06)' }
};

function pickTheme(name) { return THEMES[name] || THEMES.forest; }

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function fitText(ctx, text, maxWidth) {
  let t = String(text || '');
  if (ctx.measureText(t).width <= maxWidth) return t;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > maxWidth) t = t.slice(0, -1);
  return `${t}…`;
}

async function loadAvatar(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`avatar ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > 2_000_000) throw new Error('avatar too large');
    return await loadImage(buf);
  } finally { clearTimeout(timer); }
}

async function renderRankCard({ username, avatarUrl, level, rankName, rankEmoji, totalXp, inLevel, needed, progress, position, messages, themeName }) {
  const theme = pickTheme(themeName);
  const width = 1200, height = 420;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, theme.bg1); bg.addColorStop(1, theme.bg2);
  ctx.fillStyle = bg; ctx.fillRect(0, 0, width, height);

  ctx.globalAlpha = 0.12; ctx.fillStyle = theme.accent;
  for (let i = 0; i < 120; i++) { const x = (i * 97) % width; const y = (i * 53) % height; ctx.fillRect(x, y, 4, 4); }
  ctx.globalAlpha = 1;

  roundRect(ctx, 28, 28, width - 56, height - 56, 28); ctx.fillStyle = theme.panel; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 2; ctx.stroke();

  const avatarX = 90, avatarY = 90, avatarSize = 180;
  ctx.save();
  ctx.beginPath(); ctx.arc(avatarX + avatarSize / 2, avatarY + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2); ctx.closePath(); ctx.clip();
  try {
    const avatar = await loadAvatar(avatarUrl);
    ctx.drawImage(avatar, avatarX, avatarY, avatarSize, avatarSize);
  } catch {
    ctx.fillStyle = '#22372b'; ctx.fillRect(avatarX, avatarY, avatarSize, avatarSize);
    ctx.fillStyle = theme.soft; ctx.font = 'bold 64px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText((username || '?').slice(0, 1).toUpperCase(), avatarX + avatarSize / 2, avatarY + avatarSize / 2 + 4);
  }
  ctx.restore();
  ctx.strokeStyle = theme.accent; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(avatarX + avatarSize / 2, avatarY + avatarSize / 2, avatarSize / 2 + 2, 0, Math.PI * 2); ctx.stroke();

  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = theme.soft; ctx.font = 'bold 52px sans-serif';
  ctx.fillText(fitText(ctx, username || 'Unknown', 560), 320, 120);
  ctx.fillStyle = theme.accent; ctx.font = '28px sans-serif';
  ctx.fillText(`${rankEmoji || '✧'} ${rankName || 'Росток'}`, 320, 160);

  const stat = (label, value, x) => {
    ctx.fillStyle = 'rgba(255,255,255,0.62)'; ctx.font = '22px sans-serif'; ctx.fillText(label, x, 220);
    ctx.fillStyle = theme.soft; ctx.font = 'bold 34px sans-serif'; ctx.fillText(String(value), x, 260);
  };
  stat('LEVEL', level, 320);
  stat('RANK', `#${position}`, 500);
  stat('TOTAL XP', totalXp, 660);
  stat('MESSAGES', messages, 910);

  ctx.fillStyle = 'rgba(255,255,255,0.62)'; ctx.font = '22px sans-serif';
  ctx.fillText('EXPERIENCE', 320, 315);
  ctx.textAlign = 'right'; ctx.fillStyle = theme.soft;
  ctx.fillText(`${inLevel} / ${needed} XP`, 1110, 315);
  ctx.textAlign = 'left';

  roundRect(ctx, 320, 334, 790, 34, 17); ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fill();
  const fillW = Math.max(18, Math.floor(790 * Math.min(1, Math.max(0, progress))));
  roundRect(ctx, 320, 334, fillW, 34, 17);
  const bar = ctx.createLinearGradient(320, 0, 1110, 0); bar.addColorStop(0, theme.accent); bar.addColorStop(1, theme.soft);
  ctx.fillStyle = bar; ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.font = '20px sans-serif';
  ctx.fillText('VALE ✧ GROW YOUR OWN STORY', 320, 392);

  return canvas.toBuffer('image/png');
}

module.exports = { renderRankCard, THEMES, pickTheme };
