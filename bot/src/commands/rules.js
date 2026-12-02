const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { showPanel } = require('../utils/send');
module.exports = {
  data: new SlashCommandBuilder().setName('rules').setDescription('Показать правила VALE').setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  async execute(interaction) { await showPanel(interaction, 'rules'); }
};
