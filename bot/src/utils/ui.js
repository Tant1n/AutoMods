const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { makePanel } = require('./panels');

const PAGES = Object.freeze({
  about: { type: 'about', label: 'О нас', emoji: '🌳' },
  welcome: { type: 'welcome', label: 'Главная', emoji: '🌿' },
  profile: { type: 'roles', label: 'Профиль', emoji: '🍃' },
  support: { type: 'support', label: 'Помощь', emoji: '🎫' }
});

// Возвращает Components V2 панель без Ephemeral: этот флаг
// устанавливается только при первоначальном ответе /hub.
function buildPage(pageId = 'welcome', guildId, publicMenu = false) {
  const page = PAGES[pageId];
  if (!page) throw new Error(`Неизвестная страница: ${pageId}`);
  const payload = makePanel(page.type, guildId);
  const row = new ActionRowBuilder().addComponents(
    ...Object.entries(PAGES).map(([id, item]) =>
      new ButtonBuilder()
        .setCustomId(`vale:${publicMenu ? 'open' : 'ui'}:${id}`)
        .setLabel(item.label)
        .setEmoji(item.emoji)
        .setStyle(id === pageId ? ButtonStyle.Success : ButtonStyle.Secondary)
        .setDisabled(!publicMenu && id === pageId)
    )
  );
  payload.components[0].addActionRowComponents(row);
  return payload;
}

module.exports = { PAGES, buildPage };
