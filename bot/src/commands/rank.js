const { SlashCommandBuilder, AttachmentBuilder, MessageFlags } = require('discord.js');
const { getProfile } = require('../growth/xp');
const { renderRankCard } = require('../render/rankCard');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('rank')
    .setDescription('Показать карточку уровня участника')
    .addUserOption(o => o.setName('user').setDescription('Участник').setRequired(false)),
  async execute(interaction) {
    if (!interaction.inGuild()) return interaction.reply({ content: 'Команда доступна только на сервере.', flags: MessageFlags.Ephemeral });
    const target = interaction.options.getUser('user') || interaction.user;
    await interaction.deferReply();
    const profile = getProfile(interaction.guildId, target.id);
    const member = await interaction.guild.members.fetch(target.id).catch(() => null);
    const displayName = member?.displayName || target.globalName || target.username;
    const avatarUrl = target.displayAvatarURL({ extension: 'png', size: 256, forceStatic: true });
    try {
      const png = await renderRankCard({
        username: displayName,
        avatarUrl,
        level: profile.progress.level,
        rankName: profile.rank.name,
        rankEmoji: profile.rank.emoji,
        totalXp: profile.progress.totalXp,
        inLevel: profile.progress.inLevel,
        needed: profile.progress.needed,
        progress: profile.progress.progress,
        position: profile.position,
        messages: profile.user.messages,
        themeName: profile.user.banner_theme
      });
      const file = new AttachmentBuilder(png, { name: `rank-${target.id}.png` });
      await interaction.editReply({ files: [file], allowedMentions: { parse: [] } });
    } catch (error) {
      await interaction.editReply(`Не удалось построить карточку: ${error.message}`);
    }
  }
};
