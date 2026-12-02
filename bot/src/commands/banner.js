const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const { BANNER_THEMES, setBannerTheme } = require('../growth/xp');

const labels = { forest: 'Forest', midnight: 'Midnight', autumn: 'Autumn', emerald: 'Emerald' };

module.exports = {
  data: new SlashCommandBuilder()
    .setName('banner')
    .setDescription('Выбрать тему карточки профиля')
    .addStringOption(o => o.setName('theme').setDescription('Тема').setRequired(true)
      .addChoices(...BANNER_THEMES.map(t => ({ name: labels[t], value: t })))),
  async execute(interaction) {
    if (!interaction.inGuild()) return interaction.reply({ content: 'Команда доступна только на сервере.', flags: MessageFlags.Ephemeral });
    await interaction.deferReply();
    const theme = interaction.options.getString('theme', true);
    setBannerTheme({ guildId: interaction.guildId, userId: interaction.user.id, theme });
    await interaction.editReply(`Тема карточки обновлена: **${labels[theme]}**. Проверь командой /rank.`);
  }
};
