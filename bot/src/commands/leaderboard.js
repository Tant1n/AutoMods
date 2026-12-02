const { SlashCommandBuilder, MessageFlags, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { panel, COLORS } = require('../utils/components');
const { getLeaderboard } = require('../growth/xp');
const { levelFromXp, rankForLevel } = require('../growth/levels');

const PAGE_SIZE = 10;

function buildLeaderboardPanel(guildId, page) {
  const offset = page * PAGE_SIZE;
  const { rows, total } = getLeaderboard(guildId, PAGE_SIZE, offset);
  const maxPage = Math.max(0, Math.ceil(total / PAGE_SIZE) - 1);
  const safePage = Math.min(page, maxPage);
  const safeOffset = safePage * PAGE_SIZE;
  const pageRows = safePage === page ? rows : getLeaderboard(guildId, PAGE_SIZE, safeOffset).rows;
  const lines = pageRows.length ? pageRows.map((row, i) => {
    const pos = safeOffset + i + 1;
    const level = levelFromXp(row.total_xp);
    const rank = rankForLevel(level);
    return `**#${pos}** <@${row.user_id}> — Lv. ${level} ${rank.emoji} • ${row.total_xp} XP`;
  }).join('\n') : 'Пока нет данных. Активность появится после первых начислений XP.';

  const data = panel({
    type: 'system',
    heading: 'LEADERBOARD',
    subtitle: 'COMMUNITY RANKING',
    intro: 'Рейтинг участников по общему XP.',
    blocks: [lines, `-# Страница ${safePage + 1}/${maxPage + 1} • Всего участников: ${total}`],
    color: COLORS.emerald,
    footer: 'VALE ✧ COMMUNITY RANKING'
  });

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(`vale:lb:${safePage - 1}`).setLabel('Назад').setStyle(ButtonStyle.Secondary).setDisabled(safePage <= 0),
    new ButtonBuilder().setCustomId(`vale:lb:${safePage + 1}`).setLabel('Вперёд').setStyle(ButtonStyle.Secondary).setDisabled(safePage >= maxPage)
  );
  data.components[0].addActionRowComponents(row);
  return { data, page: safePage };
}

module.exports = {
  PAGE_SIZE,
  buildLeaderboardPanel,
  data: new SlashCommandBuilder().setName('leaderboard').setDescription('Показать рейтинг участников по XP'),
  async execute(interaction) {
    if (!interaction.inGuild()) return interaction.reply({ content: 'Команда доступна только на сервере.', flags: MessageFlags.Ephemeral });
    await interaction.deferReply();
    const { data } = buildLeaderboardPanel(interaction.guildId, 0);
    await interaction.editReply({ ...data, allowedMentions: { parse: [] } });
  }
};
