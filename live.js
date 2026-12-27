const $=id=>document.getElementById(id)
const host='https://severograd-class.ryabokon-niki08.workers.dev'
let room=null
export function teacherURL(hash,title){
 return host+'/#create='+hash.slice(6)+'.'+encodeURIComponent(title).replaceAll('.','%2E')
}
export async function onlineTask(id){
 const res=await fetch(host+'/task',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id}),signal:AbortSignal.timeout(10000)})
 if(!res.ok)throw Error('Приём работ закрыт или ссылка устарела.')
 return (await res.json()).task
}
function note(msg){$('liveState').textContent=msg}
export function leave(){
 if(room){room.enabled=false;clearTimeout(room.timer);room=null}
 $('livePanel').hidden=true
}
function snapshot(s){
 const {code,runs,wins,status,steps,hits,digs,actions}=s
 return {code,runs,wins,status,steps,hits,digs,actions}
}
async function push(r,keepalive=false){
 if(!r.enabled||r.busy||!r.dirty||room!==r)return
 clearTimeout(r.timer);r.timer=null
 const data=snapshot(r.state),solved=r.solved
 if(data.code.length>30000){note('Передача приостановлена: больше 30 000 символов.');return}
 r.busy=true;r.dirty=false
 try{
 const res=await fetch(host+'/sync',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:r.id,key:r.key,name:r.name,data,solved}),keepalive,signal:AbortSignal.timeout(10000)})
 if(room!==r||!r.enabled)return
 if(res.status===410||res.status===404||res.status===409){pause('Приём закрыт или группа заполнена. Код сохраняется здесь.');return}
 if(!res.ok)throw Error()
 if(r.solved===solved)r.solved=null
 note('● Передача включена · '+r.name+' · сохранено '+new Date().toLocaleTimeString('ru'))
 }catch{
 if(room===r&&r.enabled){
 note('Нет связи. Повтор через 5 секунд. Код сохранён в браузере.')
 r.dirty=true;r.timer=setTimeout(()=>push(r),5000)
 }
 }finally{
 r.busy=false
 if(room===r&&r.enabled&&r.dirty&&!r.timer)r.timer=setTimeout(()=>push(r),600)
 }
}
export function sync(success=false){
 const r=room
 if(!r?.enabled)return
 if(success&&r.state.code.length<=30000)r.solved=snapshot(r.state)
 r.dirty=true
 if(success&&!r.busy){push(r);return}
 if(!r.timer&&!r.busy)r.timer=setTimeout(()=>{r.timer=null;push(r)},750)
}
function pause(msg){
 if(!room)return
 room.enabled=false;clearTimeout(room.timer);room.timer=null;room.solved=null
 $('liveStart').hidden=false;$('liveStop').hidden=true
 note(msg)
}
export function connect(id,state){
 const keyName='nyWrite:'+id
 room={id,state,enabled:false}
 $('livePanel').hidden=false
 $('liveName').value=''
 pause('Передача выключена. Можно решать локально.')
 $('joinLive').onclick=()=>{
 const name=$('liveName').value.trim()
 if(!name){note('Введи псевдоним для урока.');return}
 let key=localStorage[keyName]
 if(!key){key=Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');localStorage[keyName]=key}
 room={state,id,name,key,enabled:true,dirty:true}
 $('liveStart').hidden=true;$('liveStop').hidden=false
 note('Передаём код преподавателю…');push(room)
 }
 $('liveStop').onclick=()=>pause('Передача остановлена. Уже отправленные работы остались у преподавателя.')
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&room)push(room,true)})
window.addEventListener('online',()=>{if(room)push(room)})
