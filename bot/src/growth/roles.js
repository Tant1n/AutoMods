const { PermissionFlagsBits } = require('discord.js');
const {getGuildSettings}=require('./guildSettings');
const { RANKS } = require('./levels');

function configuredRankRoles(guildId) {
  const saved=guildId&&getGuildSettings(guildId);
  if(saved) return RANKS.map(r=>({...r,roleId:saved.ranks[r.level]})).filter(r=>r.roleId);
  return RANKS.map(r => ({ ...r, roleId: process.env[r.env] })).filter(r => /^\d{17,20}$/.test(r.roleId || ''));
}

async function syncRankRole(member, level) {
  if (!member?.guild) return { changed: false, reason: 'no_member' };
  const configured = configuredRankRoles(member.guild.id);
  if (!configured.length) return { changed: false, reason: 'not_configured' };

  const me = member.guild.members.me || await member.guild.members.fetchMe().catch(() => null);
  if (!me?.permissions.has(PermissionFlagsBits.ManageRoles)) return { changed: false, reason: 'missing_permission' };

  const target = [...configured].reverse().find(r => level >= r.level) || null;
  const configuredIds = new Set(configured.map(r => r.roleId));
  const currentRankRoles = [...member.roles.cache.keys()].filter(id => configuredIds.has(id));
  const desiredIds = target ? [target.roleId] : [];

  const toRemove = currentRankRoles.filter(id => !desiredIds.includes(id));
  const toAdd = desiredIds.filter(id => !member.roles.cache.has(id));
  if (!toRemove.length && !toAdd.length) return { changed: false, reason: 'noop', target };

  const highest = me.roles.highest?.position ?? 0;
  for (const id of [...toRemove, ...toAdd]) {
    const role = member.guild.roles.cache.get(id);
    if (!role) return { changed: false, reason: 'role_missing', roleId: id };
    if (role.id===member.guild.id || role.managed || role.permissions.bitfield !== 0n || role.position >= highest) return { changed: false, reason: 'hierarchy', roleId: id };
  }

  for(const id of toRemove) await member.roles.remove(id, `VALE XP rank sync (level ${level})`);
  for(const id of toAdd) await member.roles.add(id, `VALE XP rank sync (level ${level})`);
  return { changed: true, target, added: toAdd, removed: toRemove };
}

module.exports = { syncRankRole, configuredRankRoles };
