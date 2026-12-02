const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const { panel, COLORS } = require('../utils/components');
const { getProfile } = require('../growth/xp');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('profile')
    .setDescription('Показать расширенный профиль участника')
    .addUserOption(o => o.setName('user').setDescription('Участник').setRequired(false)),
  async execute(interaction) {
    if (!interaction.inGuild()) return interaction.reply({ content: 'Команда доступна только на сервере.', flags: MessageFlags.Ephemeral });
    const target = interaction.options.getUser('user') || interaction.user;
    await interaction.deferReply();
    const profile = getProfile(interaction.guildId, target.id);
    const member = await interaction.guild.members.fetch(target.id).catch(() => null);
    const name = member?.displayName || target.globalName || target.username;
    const p = profile.progress;
    const data = panel({
      type: 'system',
      heading: 'PROFILE',
      subtitle: 'GROWTH & IDENTITY',
      intro: `Профиль участника **${name}**.`,
      blocks: [
        `**${profile.rank.emoji} ${profile.rank.name}**\nУровень: **${p.level}**\nРанг: **#${profile.position}**\nОпыт: **${p.inLevel} / ${p.needed} XP**\nВсего XP: **${p.totalXp}**`,
        `**Активность**\nСообщения: **${profile.user.messages}**\nГолосовые минуты: **${profile.user.voice_minutes}**\nТема карточки: **${profile.user.banner_theme}**`,
        '-# Карточку PNG можно получить командой `/rank`.'
      ],
      color: COLORS.forest,
      footer: 'VALE ✧ GROWTH PROFILE'
    });
    await interaction.editReply({ ...data, allowedMentions: { parse: [] } });
  }
};
