const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const { panel, COLORS } = require('../utils/components');

module.exports = {
  data: new SlashCommandBuilder().setName('help').setDescription('Команды VALE'),
  async execute(interaction) {
    const data = panel({
      type: 'system',
      heading: 'HELP',
      subtitle: 'КОМАНДЫ И ВОЗМОЖНОСТИ',
      intro: 'Краткий список доступных команд VALE.',
      blocks: [
        '**Личные команды**\n`/help` — показать эту справку\n`/ping` — проверить задержку бота\n`/rank [user]` — карточка уровня\n`/profile [user]` — расширенный профиль\n`/leaderboard` — рейтинг участников\n`/daily` — ежедневная награда\n`/banner` — выбрать тему карточки',
        '**Публикация (Manage Server)**\n`/about`, `/hub`, `/rules`, `/news`, `/roles`, `/support`, `/ticket`, `/setup`, `/moderation`',
        '**Администрирование XP (Manage Server)**\n`/xp add` — начислить XP\n`/xp remove` — снять XP\n`/xp reset` — сбросить XP участника',
        '-# Новые функции 2.5 требуют проверки на тестовом сервере. Deploy команд выполняется только с согласия владельца.'
      ],
      color: COLORS.forest
    });
    await interaction.reply({ ...data });
  }
};
