import {useEffect,useState} from 'react'
export function useMonitor(load){
 const [state,setState]=useState({data:null,error:''})
 useEffect(()=>{
  let stopped=false,timer,active;
  async function poll(){
   if(stopped||document.hidden||active)return;
   const controller=new AbortController();active=controller;
   const timeout=setTimeout(()=>controller.abort(),9000);
   try{const data=await load(controller.signal);if(!stopped&&!document.hidden)setState({data,error:''})}
   catch(e){if(!stopped&&!document.hidden)setState(s=>({...s,error:e.message||'Нет связи'}))}
   finally{clearTimeout(timeout);active=null;if(!stopped&&!document.hidden)timer=setTimeout(poll,15000)}
  }
  function visibility(){clearTimeout(timer);if(document.hidden)active?.abort();else poll()}
  poll();document.addEventListener('visibilitychange',visibility);
  return()=>{stopped=true;clearTimeout(timer);active?.abort();document.removeEventListener('visibilitychange',visibility)}
 },[load]);return state
}
