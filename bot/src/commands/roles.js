const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { showPanel } = require('../utils/send');
module.exports = {
  data: new SlashCommandBuilder().setName('roles').setDescription('Посмотреть панель ролей').setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  async execute(interaction) { await showPanel(interaction, 'roles'); }
};
