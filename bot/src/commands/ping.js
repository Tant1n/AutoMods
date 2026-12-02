const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const { panel, COLORS } = require('../utils/components');
module.exports = {
  data: new SlashCommandBuilder().setName('ping').setDescription('Проверить соединение VALE'),
  async execute(interaction) {
    const data = panel({
      type: 'system', heading: 'SYSTEM', subtitle: 'CONNECTION CHECK',
      intro: '✧ Соединение с Discord активно.',
      blocks: [`◇ Gateway latency: **${interaction.client.ws.ping} ms**`],
      color: COLORS.success
    });
    await interaction.reply({ ...data });
  }
};
