import {levels} from './levels'
const $=id=>document.getElementById(id)
export const campaign=/^#campaign=([a-f0-9-]{72})$/.exec(location.hash)?.[1]
const prefix='nyCampaign:'+campaign+':'
export const gameStorage=campaign?new Proxy({},{
 get:(_,key)=>localStorage.getItem(prefix+key)??undefined,
 set:(_,key,value)=>{localStorage.setItem(prefix+key,value);return true}
}):localStorage
// Keep drafts for the previous routing puzzle separate from the new campaign task.
export const draftKey=i=>i===7?'nyTernaryAddresses':'nyCode'+i
const endpoint='https://severograd-class.ryabokon-niki08.workers.dev/'
let on=false,name='',key='',scene='Меню',last=null,active=null,clock=0,awards=0
let sending=false,timer,epoch=0
const queue=new Map()
const stats=campaign?JSON.parse(gameStorage.details||'null')||levels.map(()=>({seconds:0,errors:0,hints:0,status:'Не запущено',steps:0,hits:0,digs:0,actions:0})):[]
function message(text){$('campState').textContent=text}
function saveTime(){
 const now=Date.now()
 if(clock&&active!=null)stats[active].seconds+=Math.max(0,Math.min(30,(now-clock)/1000))
 clock=active!=null&&!document.hidden?now:0
 gameStorage.details=JSON.stringify(stats)
}
function summary(){
 const rows=JSON.parse(gameStorage.nyStats)
 return {scene,last,awards,stats:stats.map((v,i)=>({...rows[i],seconds:Math.round(v.seconds),errors:v.errors,hints:v.hints}))}
}
function snapshot(i){
 const r=JSON.parse(gameStorage.nyStats)[i]
 return {...stats[i],runs:r.runs,wins:r.wins,code:gameStorage[draftKey(i)]??levels[i].code}
}
function schedule(i,urgent=false,grade=0){
 if(!on)return
 const prev=queue.get(i)
 const data=i==null?null:snapshot(i)
 queue.set(i,{mission:i,data,solved:grade?data:prev?.solved,grade:grade||prev?.grade})
 if(urgent){clearTimeout(timer);timer=null;flush()}
 else if(!timer)timer=setTimeout(()=>{timer=null;flush()},700)
}
async function flush(){
 if(!on||sending||!queue.size)return
 const [i,entry]=queue.entries().next().value
 queue.delete(i)
 if(entry.data?.code.length>30000){message('Код длиннее 30 000 символов. Сократи его для передачи.');return}
 const run=epoch
 sending=true
 let wait=50
 try{
 const res=await fetch(endpoint+'sync',{method:'POST',headers:{'Content-Type':'application/json'},
 body:JSON.stringify({id:campaign,key,name,campaign:summary(),...entry}),keepalive:document.hidden&&JSON.stringify(entry).length<12000,signal:AbortSignal.timeout(10000)})
 if(run!==epoch)return
 if([404,410,409].includes(res.status)){pause('Приём закрыт или группа заполнена.');return}
 if(!res.ok)throw Error()
 message('● Передача включена · '+name+' · '+new Date().toLocaleTimeString('ru'))
 }catch{
 if(run!==epoch)return
 const next=queue.get(i)
 if(!next)queue.set(i,entry)
 else if(entry.solved&&!next.solved){next.solved=entry.solved;next.grade=entry.grade}
 message('Нет связи. Повтор через 5 секунд.');wait=5000
 }finally{
 sending=false
 if(on&&queue.size){clearTimeout(timer);timer=setTimeout(()=>{timer=null;flush()},wait)}
 }
}
function pause(text){
 on=false;epoch++;queue.clear();clearTimeout(timer);timer=null
 $('campToggle').textContent='Подключиться';message(text)
}
export function visit(i,where){
 if(!campaign)return
 saveTime()
 active=i;scene=where
 if(i!=null){last=i;clock=document.hidden?0:Date.now()}
 schedule(i,true)
}
export function report(status,events=[],grade=0,failed=false){
 if(!campaign||active==null)return
 const v=stats[active]
 v.status=status.slice(0,340)
 if(failed)v.errors++
 if(events.length||grade||failed){
 v.actions=events.filter(e=>!e.log&&!e.delay).length
 v.steps=events.filter(e=>e.pos).length;v.hits=events.filter(e=>e.hit).length;v.digs=events.filter(e=>e.dig).length
 }
 saveTime();schedule(active,!!grade||failed,grade)
}
export function hintUsed(){
 if(!campaign||active==null)return
 stats[active].hints++;saveTime();schedule(active)
}
export function setAwards(n){awards=n}
export function initCampaign(){
 if(!campaign)return
 document.body.classList.add('campaign')
 $('campaignBar').hidden=false
 $('campToggle').onclick=()=>on?pause('Передача остановлена'):$('campDialog').showModal()
 $('campLocal').onclick=()=>{$('campDialog').close();pause('Передача выключена')}
 $('campDialog').onkeydown=e=>e.stopPropagation()
 $('campJoin').onclick=async()=>{
 name=$('campName').value.trim()
 if(!name){$('campInfo').textContent='Укажи псевдоним.';return}
 $('campJoin').disabled=true
 try{
 const r=await fetch(endpoint+'task',{method:'POST',body:JSON.stringify({id:campaign}),headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(10000)})
 if(!r.ok||(await r.json()).task!=='campaign')throw Error()
 key=gameStorage.writer||Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('')
 gameStorage.writer=key
 on=true;epoch++
 $('campDialog').close();$('campToggle').textContent='Остановить передачу';message('Подключение…')
 schedule(active,true)
 }catch{$('campInfo').textContent='Урок недоступен. Проверь ссылку и подключение.'}
 finally{$('campJoin').disabled=false}
 }
 $('campDialog').showModal()
 $('help').addEventListener('toggle',()=>{if($('help').open)hintUsed()})
 setInterval(()=>{if(on&&!document.hidden){saveTime();schedule(active)}},15000)
 document.addEventListener('visibilitychange',()=>{saveTime();schedule(active,true)})
}
