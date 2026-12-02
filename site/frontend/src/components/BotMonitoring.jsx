import {discordRequest} from '../discordApi.js'
import {useEffect,useState,useCallback} from 'react'
import {useMonitor} from './useMonitor'
import './Monitoring.css'
const mb=n=>(n/1048576).toFixed(1)+' РњРёР‘'
const status=v=>v?'Online':'РќРµРґРѕСЃС‚СѓРїРµРЅ'
export default function BotMonitoring(){
 const [history,setHistory]=useState([])
 const load=useCallback(async signal=>{const d=await discordRequest('/monitoring',{signal});if(!d.bot||!d.host)throw Error('Некорректный ответ');return d},[])
 const {data,error}=useMonitor(load)
 useEffect(()=>{if(data)setHistory(h=>h.at(-1)?.at===data.at?h:[...h.slice(-39),{at:data.at,rss:data.bot.rss}])},[data])
 const metric=(label,value,detail)=><div className="stat-card"><span className="stat-label">{label}</span><strong>{value}</strong><small>{detail}</small></div>
 return <section className="monitoring"><div className="panel"><h2>РњРѕРЅРёС‚РѕСЂРёРЅРі Discord-Р±РѕС‚Р°</h2><p>РњРµС‚СЂРёРєРё С…РѕСЃС‚Р° Р±РѕС‚Р° В· РїСЂРѕРІРµСЂРєР° API СЃ С…РѕСЃС‚Р° Р±РѕС‚Р° В· РѕР±РЅРѕРІР»РµРЅРёРµ РєР°Р¶РґС‹Рµ 15 СЃРµРєСѓРЅРґ</p>{error&&<p role="alert">{error}. РџРѕСЃР»РµРґРЅРёРµ РґР°РЅРЅС‹Рµ РјРѕРіСѓС‚ Р±С‹С‚СЊ СѓСЃС‚Р°СЂРµРІС€РёРјРё.</p>}{data&&<small>РџРѕСЃР»РµРґРЅРµРµ РѕР±РЅРѕРІР»РµРЅРёРµ: {new Date(data.at).toLocaleTimeString()}</small>}</div>{data&&<><div className="monitor-grid">{metric('RAM Р±РѕС‚Р°',mb(data.bot.rss),'RSS РїСЂРѕС†РµСЃСЃР°')}{metric('CPU Р±РѕС‚Р°',data.bot.cpu===null?'вЂ”':data.bot.cpu+'%','100% = РѕРґРЅРѕ СЏРґСЂРѕ')}{metric('Discord Gateway',data.bot.ping>=0&&data.bot.ping!==null?data.bot.ping+' РјСЃ':'вЂ”',status(data.bot.online))}{metric('Uptime',Math.floor(data.bot.uptime/60)+' РјРёРЅ','РџСЂРѕС†РµСЃСЃ Р±РѕС‚Р°')}{metric('RAM С…РѕСЃС‚Р°',mb(data.host.used),'Р’СЃРµРіРѕ '+mb(data.host.total)+' В· '+data.host.platform)}{metric('SQLite',status(data.sqlite),'SELECT 1')}</div><div className="panel"><h2>РСЃС‚РѕСЂРёСЏ RAM Р±РѕС‚Р°</h2><div className="monitor-bars" role="img" aria-label="РСЃС‚РѕСЂРёСЏ RSS РїСЂРѕС†РµСЃСЃР°">{history.map(x=><i key={x.at} title={new Date(x.at).toLocaleTimeString()+' В· '+mb(x.rss)} style={{height:Math.max(3,100*x.rss/Math.max(...history.map(y=>y.rss),1))+'%'}}/>)}</div><small>РџРѕСЃР»РµРґРЅРёРµ {history.length} РёР·РјРµСЂРµРЅРёР№ В· С‚РѕР»СЊРєРѕ С‚РµРєСѓС‰Р°СЏ СЃРµСЃСЃРёСЏ</small></div></>}</section>
}

