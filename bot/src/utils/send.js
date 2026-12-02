const { MessageFlags, PermissionFlagsBits } = require('discord.js');
const { makePanel } = require('./panels');
async function publish(interaction, build) {
  if (!interaction.inGuild() || !interaction.channel?.isSendable()) {
    return interaction.reply({ content: 'Публикация доступна только в канале сервера.', flags: MessageFlags.Ephemeral });
  }
  if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
    return interaction.reply({ content: 'Для публикации необходимо право «Управление сервером».', flags: MessageFlags.Ephemeral });
  }
  await interaction.deferReply();
  let result;
  try { result = build(); } catch (error) {
    await interaction.editReply(error.message.startsWith('Не найдены каналы:') ? error.message : 'Не удалось подготовить панель.');
    return;
  }
  const payloads = Array.isArray(result) ? result : [result];
  const messages = [];
  try {
    for (const payload of payloads) messages.push(await interaction.channel.send({ ...payload, allowedMentions: { parse: [] } }));
  } catch (error) {
    await interaction.editReply(`Публикация прервана. Отправлено ${messages.length}/${payloads.length}. Проверь права бота и удали неполную публикацию перед повтором.`);
    return;
  }
  await interaction.editReply(`✧ Опубликовано сообщений: ${messages.length}. ${messages[0].url}`);
}
async function showPanel(interaction, type) {
  return publish(interaction, () => type === 'rules' ? require('./guidelines').buildGuidelines(interaction.guild) : type === 'welcome' ? require('./navigation').buildNavigation(interaction.guild) : makePanel(type, interaction.guildId));
}
module.exports = { showPanel, publish };
