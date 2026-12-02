const { panel } = require('./components');
function resolveChannel(guild, env, name){
 if(!guild) return null;
 const normalize = s => s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'');
 const matches = guild.channels.cache.filter(c => !c.isThread() && (normalize(c.name)===name || normalize(c.name).endsWith('-'+name)));
 const channel = guild.channels.cache.get(process.env[env]) || (matches.size===1 ? matches.first() : null);
 return channel ? `https://discord.com/channels/${guild.id}/${channel.id}` : null;
}
const entries=[['ABOUT_CHANNEL_ID','о-сервере','🌳 О проекте','Узнай больше о мире VALE.','О нас'],['RULES_CHANNEL_ID','правила','📜 Правила','Основы нашего сообщества.','Читать'],['ROLES_CHANNEL_ID','получить-роли','🍃 Роли','Настрой свой профиль.','Получить'],['NEWS_CHANNEL_ID','новости','📢 Новости','Следи за развитием проекта.','Перейти'],['CREATIVE_CHANNEL_ID','творчество','🎨 Творчество','Делись своими работами.','Перейти'],['CHAT_CHANNEL_ID','общий-чат','💬 Общение','Стань частью сообщества.','Перейти'],['SUPPORT_CHANNEL_ID','центр-поддержки','🎫 Центр поддержки','Поможем разобраться с вопросами.','Помощь']];
function buildNavigation(guild){
 const links=entries.map(([env,name,title,description,label])=>({title,description,label,url:resolveChannel(guild,env,name)}));
 const missing=links.filter(l=>!l.url); if(missing.length) throw new Error('Не найдены каналы: '+missing.map(l=>l.title).join(', '));
 return panel({type:'welcome',heading:'WELCOME',subtitle:'RESPECT · CREATIVITY · COMMUNITY',intro:'## ❧ Добро пожаловать в VALE!\nТвоя история начинается здесь. Познакомься с нашим проектом, сообществом и его возможностями.',links});
}
module.exports={resolveChannel,buildNavigation};
