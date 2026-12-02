require('dotenv').config();
const fs = require('node:fs');
const path = require('node:path');
const { REST, Routes } = require('discord.js');
for (const key of ['DISCORD_TOKEN', 'CLIENT_ID', 'GUILD_ID']) {
  if (!process.env[key]) throw new Error(`Отсутствует ${key} в .env`);
}
const seen = new Map();
const commands = [];
for (const file of fs.readdirSync(path.join(__dirname, 'commands')).filter(f => f.endsWith('.js')).sort()) {
  const command = require(path.join(__dirname, 'commands', file));
  if (!command.data || typeof command.execute !== 'function') throw new Error(`Неверная структура ${file}`);
  if (seen.has(command.data.name)) throw new Error(`Дубликат /${command.data.name}: ${seen.get(command.data.name)} и ${file}`);
  seen.set(command.data.name, file);
  commands.push(command.data.toJSON());
  console.log(`[OK] /${command.data.name} ← ${file}`);
}
const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);
rest.put(Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID), { body: commands })
  .then(() => console.log(`[VALE] Зарегистрировано команд: ${commands.length}`))
  .catch(error => { console.error('[VALE DEPLOY ERROR]', error); process.exitCode = 1; });
