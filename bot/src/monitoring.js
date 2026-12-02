const os = require('node:os');
const {performance} = require('node:perf_hooks');
const {openDb} = require('./db');
const endpoints = ['https://sync.valeverse.fun/health','https://sync-fallback.valeverse.fun/health'];
let previous = process.cpuUsage(), previousTime = performance.now(), cached, pending;
async function probe(url) {
 const start = performance.now();
 try {
  const r = await fetch(url,{signal:AbortSignal.timeout(5000),redirect:'error'});
  const data = await r.json();
  return {online:r.ok && data.status==='online',ms:Math.round(performance.now()-start),status:r.status};
 } catch {return {online:false,ms:null,status:null};}
}
async function monitoring(client){
 if(cached && Date.now()-cached.at<15000)return cached;
 if(pending)return pending;
 pending=(async()=>{
 const now=performance.now(), cpu=process.cpuUsage(previous), elapsed=now-previousTime;
 previous=process.cpuUsage();previousTime=now;
 let sqlite=false;try{sqlite=openDb().prepare('SELECT 1 AS ok').get().ok===1;}catch{}
 const [primary,fallback]=await Promise.all(endpoints.map(probe));
 return cached={at:Date.now(),host:{platform:os.platform(),total:os.totalmem(),used:os.totalmem()-os.freemem()},bot:{online:client.isReady(),ping:client.isReady()?client.ws.ping:null,uptime:process.uptime(),rss:process.memoryUsage().rss,cpu:elapsed>0?Math.round((cpu.user+cpu.system)/elapsed*10)/100:null},sqlite,primary,fallback};
 })();try{return await pending;}finally{pending=null;}
}
module.exports={monitoring};
