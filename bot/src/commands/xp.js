const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');
const { adminAddXp, adminRemoveXp, adminResetXp } = require('../growth/xp');
const { syncRankRole } = require('../growth/roles');
const { levelFromXp } = require('../growth/levels');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('xp')
    .setDescription('Административные операции XP')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand(sc => sc.setName('add').setDescription('Начислить XP')
      .addUserOption(o => o.setName('user').setDescription('Участник').setRequired(true))
      .addIntegerOption(o => o.setName('amount').setDescription('Количество XP').setRequired(true).setMinValue(1).setMaxValue(100000)))
    .addSubcommand(sc => sc.setName('remove').setDescription('Снять XP')
      .addUserOption(o => o.setName('user').setDescription('Участник').setRequired(true))
      .addIntegerOption(o => o.setName('amount').setDescription('Количество XP').setRequired(true).setMinValue(1).setMaxValue(100000)))
    .addSubcommand(sc => sc.setName('reset').setDescription('Сбросить XP участника')
      .addUserOption(o => o.setName('user').setDescription('Участник').setRequired(true))
      .addBooleanOption(o => o.setName('confirm').setDescription('Подтвердить сброс').setRequired(true))),
  async execute(interaction) {
    if (!interaction.inGuild()) return interaction.reply({ content: 'Команда доступна только на сервере.', flags: MessageFlags.Ephemeral });
    if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
      return interaction.reply({ content: 'Нужно право «Управление сервером».', flags: MessageFlags.Ephemeral });
    }
    await interaction.deferReply();
    const sub = interaction.options.getSubcommand();
    const user = interaction.options.getUser('user', true);
    let res;
    if (sub === 'add') {
      const amount = interaction.options.getInteger('amount', true);
      res = adminAddXp({ guildId: interaction.guildId, userId: user.id, amount, actorId: interaction.user.id });
    } else if (sub === 'remove') {
      const amount = interaction.options.getInteger('amount', true);
      res = adminRemoveXp({ guildId: interaction.guildId, userId: user.id, amount, actorId: interaction.user.id });
    } else {
      const confirm = interaction.options.getBoolean('confirm', true);
      if (!confirm) return interaction.editReply('Сброс не выполнен: установи confirm=true.');
      res = adminResetXp({ guildId: interaction.guildId, userId: user.id, actorId: interaction.user.id });
    }
    const level = levelFromXp(res.after.total_xp);
    const member = await interaction.guild.members.fetch(user.id).catch(() => null);
    const role = member ? await syncRankRole(member, level).catch(() => ({ changed: false, reason: 'error' })) : { changed: false, reason: 'no_member' };
    await interaction.editReply(`XP обновлён для <@${user.id}>. Дельта: **${res.delta >= 0 ? '+' : ''}${res.delta}**. Всего: **${res.after.total_xp} XP**. Уровень: **${level}**.${role.changed ? ' Роль ранга обновлена.' : ''}`);
  }
};
