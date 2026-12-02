import {useCallback} from 'react'
import {apiFetch} from '../api'
import {useMonitor} from './useMonitor'
import './Monitoring.css'
const mib=n=>(n/1048576).toFixed(1)+' МиБ'
const gib=n=>(n/1073741824).toFixed(2)+' ГиБ'
const percent=(n,t)=>t>0?100*n/t:0
const labels={'nginx.service':'Nginx','pm2-valeverse.service':'PM2','fail2ban.service':'Fail2Ban','ufw.service':'UFW','certbot.timer':'Certbot Timer'}
export default function Monitoring({token}){
 const load=useCallback(async signal=>{
  const r=await apiFetch('/admin/infrastructure',token,{signal,cache:'no-store'});
  const d=await r.json();
  if(!Number.isFinite(d.cpuPercent)||!Number.isFinite(d.uptimeSeconds)||!Number.isFinite(Date.parse(d.timestamp))||!Array.isArray(d.services)||!['memory','swap','disk'].every(k=>Number.isFinite(d[k]?.total)&&Number.isFinite(d[k]?.used)))throw Error('Некорректный ответ ValeMonitor');
  return d
 },[token]);
 const {data:d,error}=useMonitor(load);
 const metric=(label,value,detail,p)=><div className="stat-card"><span className="stat-label">{label}</span><strong>{value}</strong><small>{detail}</small>{Number.isFinite(p)&&<progress className="monitor-progress" max="100" value={Math.max(0,Math.min(100,p))} aria-label={label}/>}</div>;
 return <section className="monitoring"><div className="panel"><h2>Infrastructure Center</h2><p>ValeVerse VPS · ValeMonitor · обновление каждые 15 секунд</p>{error&&<p role="alert">{error}. {d?'Показан последний успешный замер.':'Метрики недоступны на текущем API.'}</p>}{d?<small>Замер: {new Date(d.timestamp).toLocaleString()}</small>:!error&&<p>Загрузка метрик…</p>}</div>{d&&<><div className="monitor-grid">{metric('CPU',d.cpuPercent.toFixed(2)+'%',d.cores+' vCPU',d.cpuPercent)}{metric('RAM',mib(d.memory.used),'Всего '+gib(d.memory.total),percent(d.memory.used,d.memory.total))}{metric('Диск',gib(d.disk.used),'Доступно '+gib(d.disk.available),percent(d.disk.used,d.disk.total))}{metric('Swap',mib(d.swap.used),'Всего '+gib(d.swap.total),percent(d.swap.used,d.swap.total))}{metric('Uptime',Math.floor(d.uptimeSeconds/3600)+' ч '+Math.floor(d.uptimeSeconds%3600/60)+' мин','Время работы VPS')}</div><div className="panel"><h3>Системные службы</h3>{d.services.map(s=><div className="monitor-service" key={s.unit}><span>{labels[s.unit]||s.unit}</span><strong className={s.state==='active'?'monitor-active':''}>{s.state}</strong></div>)}<small>Статус systemd не подтверждает доступность MongoDB, приложения или срок действия TLS.</small></div></>}</section>
}
