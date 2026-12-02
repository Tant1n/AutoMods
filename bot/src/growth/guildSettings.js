const {openDb}=require('../db');
function table(){const db=openDb();db.exec('CREATE TABLE IF NOT EXISTS control_guild_settings (guild_id TEXT PRIMARY KEY, config TEXT NOT NULL)');return db;}
function getGuildSettings(id){const row=table().prepare('SELECT config FROM control_guild_settings WHERE guild_id=?').get(id);return row?JSON.parse(row.config):null;}
function saveGuildSettings(id,value){table().prepare('INSERT INTO control_guild_settings VALUES (?,?) ON CONFLICT(guild_id) DO UPDATE SET config=excluded.config').run(id,JSON.stringify(value));return value;}
module.exports={getGuildSettings,saveGuildSettings};
