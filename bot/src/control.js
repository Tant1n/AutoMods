const {monitoring}=require('./monitoring');
const {messageControl}=require('./messageControl');
const {getGuildSettings,saveGuildSettings}=require('./growth/guildSettings');
const {RANKS}=require('./growth/levels');
const {ChannelType}=require('discord.js');
const http=require('node:http');
const {timingSafeEqual}=require('node:crypto');
const {getSettings,saveSettings}=require('./growth/settings');
const {openDb}=require('./db');
const {getProfile,adminAddXp,adminRemoveXp}=require('./growth/xp');
const {syncRankRole}=require('./growth/roles');
const {progressForXp}=require('./growth/levels');
function startControl(client){
 const key=process.env.VALE_CONTROL_KEY;
 if(!key||key.length<32){console.log('[Control] Disabled: set VALE_CONTROL_KEY');return;}
 // Shared bounded rate limit: the local proxy uses a single trusted key.
 let tokens=120,last=Date.now(),active=0;
 const cache=new Map();
 function cached(guild,kind,load){
  const id=guild.id+':'+kind, now=Date.now(), old=cache.get(id);
  if(old&&(old.pending||old.until>now))return old.promise;
  if(cache.size>=128)cache.delete(cache.keys().next().value);
  const entry={pending:true,until:0};
  entry.promise=Promise.resolve().then(load).then(value=>{entry.pending=false;entry.until=Date.now()+15000;return value;},error=>{if(cache.get(id)===entry)cache.delete(id);throw error;});
  cache.set(id,entry);return entry.promise;
 }
 const server=http.createServer(async(req,res)=>{
 const send=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
 const actual=Buffer.from(req.headers.authorization||''), expected=Buffer.from('Bearer '+key);
 if(actual.length!==expected.length||!timingSafeEqual(actual,expected))return send(401,{message:'Unauthorized'});
 const now=Date.now();tokens=Math.min(120,tokens+Math.max(0,now-last)/500);last=now;
 if(tokens<1||active>=12){res.setHeader('Retry-After','2');return send(429,{message:'Too many requests'});}
 tokens--;active++;try{
 if(req.method==='GET'&&req.url==='/monitoring')return send(200,await monitoring(client));
 if(req.method==='GET'&&req.url==='/status')return send(200,{online:client.isReady(),avatar:client.user?.displayAvatarURL(),name:client.user?.username||'VALE Bot',ping:client.isReady()?client.ws.ping:null,uptime:client.uptime,commands:client.commands.size,guilds:client.guilds.cache.size});
 const url=new URL(req.url,'http://localhost');
 if(req.method==='GET'&&url.pathname==='/guilds')return send(200,client.guilds.cache.map(g=>({id:g.id,name:g.name,count:g.memberCount})));
 const match=url.pathname.match(/^\/guilds\/(\d{17,20})\/(members|roles|channels|xp|configuration|panels|news)$/);
 if(match){
 const guild=client.guilds.cache.get(match[1]);if(!client.isReady()||!guild)return send(404,{message:'Server unavailable'});
 const kind=match[2];
 if(kind==='panels'||kind==='news')return await messageControl(req,res,send,guild,kind);
 if(kind==='configuration'){
 const roles=await guild.roles.fetch(), channels=await guild.channels.fetch();
 const me=await guild.members.fetchMe();
 const allowed=roles.filter(r=>r.id!==guild.id&&!r.managed&&r.editable&&r.permissions.bitfield===0n);
 const text=channels.filter(c=>c&&[ChannelType.GuildText,ChannelType.GuildAnnouncement].includes(c.type));
 const saved=getGuildSettings(guild.id);
 const config=saved||{ranks:Object.fromEntries(RANKS.map(r=>[r.level,roles.has(process.env[r.env])?process.env[r.env]:''])),channels:{logs:'',notifications:''}};
 if(req.method==='GET'&&kind==='configuration')return send(200,{config,ranks:RANKS.map(({level,name})=>({level,name})),roles:allowed.map(r=>({id:r.id,name:r.name})),channels:text.map(c=>({id:c.id,name:c.name}))});
 if(req.method==='PUT'&&kind==='configuration'){
 let size=0;const chunks=[];for await(const chunk of req){size+=chunk.length;if(size>8192)return send(413,{message:'Too large'});chunks.push(chunk);}
 let v;try{v=JSON.parse(Buffer.concat(chunks));}catch{return send(400,{message:'Invalid JSON'});}
 if(!v?.ranks||!v?.channels)return send(400,{message:'Invalid configuration'});
 const ranks={},dest={};for(const r of RANKS){const id=v.ranks[r.level]||'';if(id&&!allowed.has(id))return send(400,{message:'Role must be editable and have no explicit permissions'});ranks[r.level]=id;}
 const ids=Object.values(ranks).filter(Boolean);if(new Set(ids).size!==ids.length)return send(400,{message:'Duplicate rank role'});
 for(const k of ['logs','notifications']){const id=v.channels[k]||'';if(id&&(!text.has(id)||!text.get(id).permissionsFor(me)?.has(['ViewChannel','SendMessages'])))return send(400,{message:'Channel unavailable'});dest[k]=id;}
 return send(200,saveGuildSettings(guild.id,{ranks,channels:dest}));
 }

 }
 if(req.method==='GET'&&kind==='roles')return send(200,(await cached(guild,'roles',()=>guild.roles.fetch())).map(r=>({id:r.id,name:r.name,position:r.position,color:r.hexColor})).sort((a,b)=>b.position-a.position));
 if(req.method==='GET'&&kind==='channels')return send(200,(await cached(guild,'channels',()=>guild.channels.fetch())).filter(Boolean).map(c=>({id:c.id,name:c.name,type:c.type,parentId:c.parentId,position:c.rawPosition})));
 if(req.method==='GET'&&kind==='members'){
 const q=(url.searchParams.get('q')||'').trim().slice(0,100);
 const members=q?await guild.members.search({query:q,limit:100}):await guild.members.list({limit:100,after:url.searchParams.get('after')||undefined});
 const db=openDb(),ids=[...members.keys()];
 const xpById=new Map(ids.length?db.prepare('SELECT user_id,total_xp FROM users WHERE guild_id=? AND user_id IN ('+ids.map(()=>'?').join(',')+')').all(guild.id,...ids).map(r=>[r.user_id,r.total_xp]):[]);
 return send(200,{items:members.map(m=>{const xp=xpById.get(m.id)||0;return {id:m.id,name:m.displayName,username:m.user.username,avatar:m.displayAvatarURL(),bot:m.user.bot,xp,level:progressForXp(xp).level};}),next:!q&&members.size===100?[...members.keys()].reduce((a,b)=>BigInt(a)>BigInt(b)?a:b):null});
 }
 if(req.method==='PUT'&&kind==='xp'){
 let size=0;const chunks=[];for await(const chunk of req){size+=chunk.length;if(size>4096)return send(413,{message:'Too large'});chunks.push(chunk);}
 let v;try{v=JSON.parse(Buffer.concat(chunks));}catch{return send(400,{message:'Invalid JSON'});}
 if(!v||!/^\d{17,20}$/.test(v.id)||!Number.isSafeInteger(v.xp)||v.xp<0||v.xp>10000000)return send(400,{message:'Invalid XP'});
 const member=await guild.members.fetch(v.id).catch(()=>null);if(!member||member.user.bot)return send(404,{message:'Member unavailable'});
 const before=getProfile(guild.id,member.id).user.total_xp;
 const args={guildId:guild.id,userId:member.id,amount:Math.abs(v.xp-before),actorId:null};
 if(v.xp>before)adminAddXp(args);else if(v.xp<before)adminRemoveXp(args);
 const profile=getProfile(guild.id,member.id);let roleSync;try{roleSync=await syncRankRole(member,profile.progress.level);}catch{roleSync={reason:'failed'};}
 return send(200,{xp:profile.user.total_xp,level:profile.progress.level,roleSync:roleSync.reason||'updated'});
 }
 }
 if(req.method==='GET'&&req.url==='/xp')return send(200,getSettings());
 if(req.method==='PUT'&&req.url==='/xp'){
 let size=0;const chunks=[];for await(const chunk of req){size+=chunk.length;if(size>4096){return send(413,{message:'Too large'});}chunks.push(chunk);}
 let value;try{value=JSON.parse(Buffer.concat(chunks));}catch{return send(400,{message:'Invalid JSON'});}
 try{return send(200,saveSettings(value));}catch(e){if(e.message==='Invalid XP settings')return send(400,{message:e.message});throw e;}
 }
 return send(404,{message:'Not found'});
 }catch(e){console.error("[Control API]",e.code||e.name,e.message);return send(e.status===400?400:500,{message:e.status===400?e.message:'Control API error'});}finally{active--;}
 });server.on('error',e=>console.error('[Control]',e.code));server.listen(1490,'127.0.0.1',()=>console.log('[Control] 127.0.0.1:1490'));server.requestTimeout=10000;
}
module.exports={startControl};
