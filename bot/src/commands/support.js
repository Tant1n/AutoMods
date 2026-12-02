const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { showPanel } = require('../utils/send');
module.exports = {
  data: new SlashCommandBuilder().setName('support').setDescription('Открыть центр поддержки').setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  async execute(interaction) { await showPanel(interaction, 'support'); }
};
