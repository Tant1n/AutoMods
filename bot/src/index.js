require('dotenv').config();
const fs = require('node:fs');
const path = require('node:path');
const { Client, Collection, GatewayIntentBits, Events, MessageFlags, Partials } = require('discord.js');
const { PAGES, buildPage } = require('./utils/ui');
const { openDb } = require('./db');
const { awardMessageXp, awardVoiceMinutes } = require('./growth/xp');
const { syncRankRole } = require('./growth/roles');
const { levelFromXp } = require('./growth/levels');
const { buildLeaderboardPanel } = require('./commands/leaderboard');

if (!process.env.DISCORD_TOKEN) throw new Error('DISCORD_TOKEN отсутствует в .env');
const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.GuildVoiceStates, GatewayIntentBits.GuildMembers],
  partials: [Partials.Channel]
});
client.commands = new Collection();
openDb();

for (const file of fs.readdirSync(path.join(__dirname, 'commands')).filter(f => f.endsWith('.js'))) {
  const command = require(path.join(__dirname, 'commands', file));
  if (!command.data || typeof command.execute !== 'function') throw new Error(`Неправильная команда: ${file}`);
  if (client.commands.has(command.data.name)) throw new Error(`Дубликат /${command.data.name} (${file})`);
  client.commands.set(command.data.name, command);
}

client.once(Events.ClientReady, ready => {
  console.log(`🌿 VALE BOT ONLINE: ${ready.user.tag}`);
  console.log(`🟢 Загружено команд: ${client.commands.size}`);
});

// Не выводим URL запросов и токены взаимодействий в журнал.
function logError(label, error) {
  console.error(label, { name: error?.name, code: error?.code, status: error?.status });
}
const seen = new Set();
const voiceSessions = new Map(); // guildId:userId -> startedAt

function voiceKey(guildId, userId) { return `${guildId}:${userId}`; }
function isVoiceCounted(state) {
  if (!state?.channelId) return false;
  if (state.channel?.isVoiceBased?.() === false) return false;
  if (state.member?.user?.bot) return false;
  const afkId = state.guild?.afkChannelId;
  if (afkId && state.channelId === afkId) return false;
  return true;
}
function activeHumans(channel) {
  if (!channel?.members) return 0;
  return channel.members.filter(m => !m.user.bot && !m.voice?.channelId ? false : true).filter(m => !m.user.bot && m.voice.channelId !== m.guild.afkChannelId).size;
}
async function flushVoiceSession(guildId, userId, endedAt = Date.now()) {
  const key = voiceKey(guildId, userId);
  const startedAt = voiceSessions.get(key);
  if (!startedAt) return;
  voiceSessions.delete(key);
  const minutes = Math.floor((endedAt - startedAt) / 60000);
  if (minutes <= 0) return;
  const res = awardVoiceMinutes({ guildId, userId, minutes, ts: endedAt });
  const level = levelFromXp(res.after.total_xp);
  const guild = client.guilds.cache.get(guildId);
  const member = guild ? await guild.members.fetch(userId).catch(() => null) : null;
  if (member) await syncRankRole(member, level).catch((error) => logError('[VALE VOICE ROLE]', error));
}
async function syncVoiceChannel(channel, ts = Date.now()) {
  if (!channel?.isVoiceBased?.()) return;
  const humans = channel.members.filter(m => !m.user.bot && channel.id !== channel.guild.afkChannelId);
  const eligible = humans.size >= 2;
  for (const [userId, member] of humans) {
    const key = voiceKey(channel.guild.id, userId);
    if (eligible) {
      if (!voiceSessions.has(key)) voiceSessions.set(key, ts);
    } else if (voiceSessions.has(key)) {
      await flushVoiceSession(channel.guild.id, userId, ts);
    }
  }
}

client.on(Events.InteractionCreate, async interaction => {
  if (seen.has(interaction.id)) return;
  seen.add(interaction.id);
  setTimeout(() => seen.delete(interaction.id), 60000).unref();
  const started = Date.now();
  let updating = false;
  try {
    if (interaction.isButton()) {
      const lb = /^vale:lb:(-?\d+)$/.exec(interaction.customId);
      if (lb && interaction.inGuild()) {
        updating = interaction.message.flags.has(MessageFlags.Ephemeral);
        if (updating) await interaction.deferUpdate();
        else await interaction.deferReply();
        const page = Math.max(0, Number(lb[1]));
        const { data } = buildLeaderboardPanel(interaction.guildId, page);
        await interaction.editReply({ ...data, attachments: [], allowedMentions: { parse: [] } });
        return;
      }
      const match = /^vale:(open|ui):([a-z]+)$/.exec(interaction.customId);
      if (!match) return;
      const [, mode, pageId] = match;
      // Даже старые публичные панели не должны меняться для всех.
      updating = mode === 'ui' && interaction.message.flags.has(MessageFlags.Ephemeral);
      if (updating) await interaction.deferUpdate();
      else await interaction.deferReply();
      console.log(`[VALE ACK] ${mode}:${pageId} age=${Date.now() - interaction.createdTimestamp}ms local=${Date.now() - started}ms`);
      if (!Object.hasOwn(PAGES, pageId)) {
        const msg = 'Страница не найдена.';
        if (updating) await interaction.followUp({ content: msg, flags: MessageFlags.Ephemeral });
        else await interaction.editReply(msg);
        return;
      }
      await interaction.editReply({
        ...buildPage(pageId, interaction.guildId),
        attachments: [],
        allowedMentions: { parse: [] }
      });
      return;
    }
    if (!interaction.isChatInputCommand()) return;
    const command = client.commands.get(interaction.commandName);
    if (command) await command.execute(interaction);
  } catch (error) {
    logError('[VALE INTERACTION ERROR]', error);
    if ([10062, 40060].includes(Number(error?.code))) return;
    const content = '✦ Не удалось выполнить действие. Подробности в терминале.';
    try {
      if (updating || interaction.replied) await interaction.followUp({ content, flags: MessageFlags.Ephemeral });
      else if (interaction.deferred) await interaction.editReply({ content });
      else await interaction.reply({ content, flags: MessageFlags.Ephemeral });
    } catch (replyError) { logError('[VALE REPLY ERROR]', replyError); }
  }
});
client.on(Events.MessageCreate, async (message) => {
  try {
    if (!message.inGuild()) return;
    if (message.author?.bot || message.webhookId) return;
    if (message.interactionMetadata) return; // slash command invocation message, no XP
    if (message.content?.startsWith('/')) return;
    const res = awardMessageXp({ guildId: message.guildId, userId: message.author.id, ts: message.createdTimestamp });
    if (res.awarded > 0) {
      const level = levelFromXp(res.after.total_xp);
      await syncRankRole(message.member, level).catch((error) => logError('[VALE MSG ROLE]', error));
    }
  } catch (error) {
    logError('[VALE MESSAGE XP]', error);
  }
});

client.on(Events.VoiceStateUpdate, async (oldState, newState) => {
  try {
    const guildId = newState.guild.id || oldState.guild.id;
    const userId = newState.id || oldState.id;
    const nowTs = Date.now();
    const oldCounted = isVoiceCounted(oldState);
    const newCounted = isVoiceCounted(newState);
    if (oldState.channelId && oldState.channelId !== newState.channelId) await flushVoiceSession(guildId, userId, nowTs).catch((e) => logError('[VALE VOICE FLUSH]', e));
    if (!newCounted) await flushVoiceSession(guildId, userId, nowTs).catch((e) => logError('[VALE VOICE FLUSH]', e));
    if (oldState.channel && oldState.channelId !== newState.channelId) await syncVoiceChannel(oldState.channel, nowTs);
    if (newState.channel) await syncVoiceChannel(newState.channel, nowTs);
    if (newCounted && activeHumans(newState.channel) < 2) await flushVoiceSession(guildId, userId, nowTs).catch((e) => logError('[VALE VOICE FLUSH]', e));
  } catch (error) {
    logError('[VALE VOICE XP]', error);
  }
});

client.on(Events.Error, error => logError('[VALE CLIENT]', error));
process.on('unhandledRejection', error => logError('[VALE PROMISE]', error));
process.on('SIGINT', async () => { for (const key of [...voiceSessions.keys()]) { const [guildId, userId] = key.split(':'); await flushVoiceSession(guildId, userId).catch(() => {}); } process.exit(0); });
require('./control').startControl(client);
client.login(process.env.DISCORD_TOKEN).catch(error => {
  logError('[VALE LOGIN]', error);
  process.exitCode = 1;
});

