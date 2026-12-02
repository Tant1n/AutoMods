const fs = require('node:fs');
const path = require('node:path');
const {
  ContainerBuilder, TextDisplayBuilder, SeparatorBuilder,
  SeparatorSpacingSize, MediaGalleryBuilder, MediaGalleryItemBuilder,
  AttachmentBuilder, SectionBuilder, ButtonBuilder, ButtonStyle,
  MessageFlags
} = require('discord.js');

const COLORS = Object.freeze({
  emerald: 0x00E85F, forest: 0x008F43, success: 0x00C853,
  warning: 0xD6A43B, danger: 0xD94B4B
});
const FOOTERS = Object.freeze({
  welcome: 'VALE ✧ GROW YOUR OWN STORY',
  rules: 'VALE ✧ COMMUNITY GUIDELINES',
  news: 'VALE ✧ DEVELOPMENT LOG',
  roles: 'VALE ✧ MAKE YOURSELF AT HOME',
  support: 'VALE ✧ WE ARE HERE TO HELP',
  tickets: 'VALE ✧ SUPPORT SYSTEM',
  moderation: 'VALE ✧ STAFF ACTIVITY',
  system: 'VALE ✧ SYSTEM NOTIFICATION'
});
function txt(value) { return new TextDisplayBuilder().setContent(value); }
function divider() {
  return new SeparatorBuilder().setDivider(true)
    .setSpacing(SeparatorSpacingSize.Small);
}
function section({ title, description, url, label = 'Открыть' }) {
  return new SectionBuilder()
    .addTextDisplayComponents(txt(`**${title}**\n${description}`))
    .setButtonAccessory(new ButtonBuilder()
      .setStyle(ButtonStyle.Link).setLabel(label).setURL(url));
}
function channelLink(guildId, envName) {
  const id = process.env[envName];
  if (!/^\d{17,20}$/.test(id || '')) return null;
  return `https://discord.com/channels/${guildId}/${id}`;
}
function panel({ type, heading, subtitle, intro, blocks = [], links = [],
  color = COLORS.emerald, footer }) {
  const container = new ContainerBuilder().setAccentColor(color);
  const files = [];
  container.addTextDisplayComponents(txt(
    `# ✦ VALE / ${heading}\n### 〔 ${subtitle} 〕\n${intro}`
  ));
  container.addSeparatorComponents(divider());
  const filePath = path.join(__dirname, '../../assets/banners', `${type}.png`);
  if (process.env.VALE_USE_BANNERS === 'true' && fs.existsSync(filePath)) {
    const filename = `${type}.png`;
    files.push(new AttachmentBuilder(filePath, { name: filename }));
    container.addMediaGalleryComponents(
      new MediaGalleryBuilder().addItems(
        new MediaGalleryItemBuilder()
          .setURL(`attachment://${filename}`)
          .setDescription(`VALE / ${heading}`)
      )
    );
  }
  for (const [index, block] of blocks.entries()) {
    if (index > 0) container.addSeparatorComponents(divider());
    container.addTextDisplayComponents(txt(block));
  }
  const validLinks = links.filter(item => item.url);
  if (validLinks.length) {
    container.addSeparatorComponents(divider());
    container.addTextDisplayComponents(txt(type === 'about' ? '### ◇ 03 / DISCOVER MORE' : '### ✧ ᴇxᴘʟᴏʀᴇ ᴠᴀʟᴇ'));
    for (const link of validLinks) {
      container.addSectionComponents(section(link));
    }
  }
  container.addSeparatorComponents(divider());
  container.addTextDisplayComponents(txt(`-# ${footer || FOOTERS[type] || FOOTERS.system}`));
  return { components: [container], files, flags: MessageFlags.IsComponentsV2 };
}
module.exports = { COLORS, panel, channelLink };
