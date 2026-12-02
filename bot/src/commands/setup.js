const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');
const { showPanel } = require('../utils/send');
const types = [
  ['about', 'О проекте'], ['welcome', 'Приветствие'], ['rules', 'Правила'], ['news', 'Новости'],
  ['roles', 'Роли'], ['support', 'Поддержка'],
  ['tickets', 'Тикеты (макет)'], ['moderation', 'Модерация (макет)'],
  ['system', 'Системные сообщения (макет)']
];
module.exports = {
  data: new SlashCommandBuilder()
    .setName('setup').setDescription('Опубликовать оформленную панель VALE')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addStringOption(option => option.setName('panel')
      .setDescription('Какую панель опубликовать?')
      .setRequired(false)
      .addChoices(...types.map(([value, name]) => ({ name, value })))),
  async execute(interaction) {
    await showPanel(interaction, interaction.options.getString('panel') || 'welcome');
  }
};
