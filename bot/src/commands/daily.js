const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const { claimDaily } = require('../growth/xp');
const { syncRankRole } = require('../growth/roles');
const { levelFromXp } = require('../growth/levels');

module.exports = {
  data: new SlashCommandBuilder().setName('daily').setDescription('Получить ежедневную награду XP'),
  async execute(interaction) {
    if (!interaction.inGuild()) return interaction.reply({ content: 'Команда доступна только на сервере.', flags: MessageFlags.Ephemeral });
    await interaction.deferReply();
    const res = claimDaily({ guildId: interaction.guildId, userId: interaction.user.id });
    const level = levelFromXp(res.after.total_xp);
    const role = await syncRankRole(interaction.member, level).catch(() => ({ changed: false, reason: 'error' }));
    if (res.awarded > 0) {
      await interaction.editReply(`✧ Ежедневная награда получена: **+${res.awarded} XP**. Всего: **${res.after.total_xp} XP**. Уровень: **${level}**.${role.changed ? ' Роль ранга обновлена.' : ''}`);
    } else {
      await interaction.editReply(`Ежедневная награда уже получена за текущий день (${res.dayKey}, TZ: ${process.env.VALE_DAILY_TZ || 'UTC'}). Попробуй позже.`);
    }
  }
};
