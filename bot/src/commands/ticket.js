const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { showPanel } = require('../utils/send');
module.exports = {
  data: new SlashCommandBuilder().setName('ticket').setDescription('Посмотреть макет обращения').setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  async execute(interaction) { await showPanel(interaction, 'tickets'); }
};
