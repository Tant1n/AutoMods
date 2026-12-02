const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { buildNavigation } = require('../utils/navigation');
const { publish } = require('../utils/send');
module.exports = {
  data: new SlashCommandBuilder().setName('hub')
    .setDescription('Опубликовать центр VALE')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  async execute(interaction) {
    await publish(interaction, () => buildNavigation(interaction.guild));
  }
};
