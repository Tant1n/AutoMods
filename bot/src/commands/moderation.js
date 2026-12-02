const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { showPanel } = require('../utils/send');
module.exports = {
  data: new SlashCommandBuilder().setName('moderation')
    .setDescription('Показать макет журнала модерации')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  async execute(interaction) { await showPanel(interaction, 'moderation'); }
};
