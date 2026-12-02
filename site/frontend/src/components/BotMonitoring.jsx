import {discordRequest} from '../discordApi.js'
import {useEffect,useState,useCallback} from 'react'
import {useMonitor} from './useMonitor'
import './Monitoring.css'
const mb=n=>(n/1048576).toFixed(1)+' МиБ'
const status=v=>v?'Online':'Недоступен'
export default function BotMonitoring(){
 const [history,setHistory]=useState([])
 const load=useCallback(async signal=>{const d=await discordRequest('/monitoring',{signal});if(!d.bot||!d.host)throw Error('Некорректный ответ');return d},[])
 const {data,error}=useMonitor(load)
 useEffect(()=>{if(data)setHistory(h=>h.at(-1)?.at===data.at?h:[...h.slice(-39),{at:data.at,rss:data.bot.rss}])},[data])
 const metric=(label,value,detail)=><div className="stat-card"><span className="stat-label">{label}</span><strong>{value}</strong><small>{detail}</small></div>
 return <section className="monitoring"><div className="panel"><h2>Мониторинг Discord-бота</h2><p>Метрики хоста бота · проверка API с хоста бота · обновление каждые 15 секунд</p>{error&&<p role="alert">{error}. Последние данные могут быть устаревшими.</p>}{data&&<small>Последнее обновление: {new Date(data.at).toLocaleTimeString()}</small>}</div>{data&&<><div className="monitor-grid">{metric('RAM бота',mb(data.bot.rss),'RSS процесса')}{metric('CPU бота',data.bot.cpu===null?'—':data.bot.cpu+'%','100% = одно ядро')}{metric('Discord Gateway',data.bot.ping>=0&&data.bot.ping!==null?data.bot.ping+' мс':'—',status(data.bot.online))}{metric('Uptime',Math.floor(data.bot.uptime/60)+' мин','Процесс бота')}{metric('RAM хоста',mb(data.host.used),'Всего '+mb(data.host.total)+' · '+data.host.platform)}{metric('SQLite',status(data.sqlite),'SELECT 1')}</div><div className="panel"><h2>История RAM бота</h2><div className="monitor-bars" role="img" aria-label="История RSS процесса">{history.map(x=><i key={x.at} title={new Date(x.at).toLocaleTimeString()+' · '+mb(x.rss)} style={{height:Math.max(3,100*x.rss/Math.max(...history.map(y=>y.rss),1))+'%'}}/>)}</div><small>Последние {history.length} измерений · только текущая сессия</small></div></>}</section>
}

