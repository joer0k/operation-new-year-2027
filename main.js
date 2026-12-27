import {gameStorage,campaign,draftKey,visit,initCampaign,report} from './campaign'
import {teacher,custom,loadLesson,clearLesson,changeCode,track} from './teacher'
import {attempt,award,display,extra} from './progress'
import {locationSound,quiet,actionSound,cue} from './sound'
import {introduction,finale,talk,paintStory,saveShow} from './story'
import {openTown,closeTown,renderTown} from './town'
import {EditorView,basicSetup} from 'codemirror'
import {python} from '@codemirror/lang-python'
import {oneDark} from '@codemirror/theme-one-dark'
import {keymap,Decoration} from '@codemirror/view'
import {indentWithTab} from '@codemirror/commands'
import {StateEffect,StateField} from '@codemirror/state'
import {levels,docs} from './levels'
import {draw} from './world'
import engine from './engine.py?raw'
const $=id=>document.getElementById(id)
let index=0,l,state,worker,ready=false,busy=false,timer,editor,record,ptr=0,playing=false,due=0
const done=new Set(JSON.parse(gameStorage.nyDone||'[]'))
const mark=StateEffect.define()
const lines=StateField.define({create:()=>Decoration.none,update:(d,tr)=>{
 if(tr.docChanged)return Decoration.none
 for(const e of tr.effects)if(e.is(mark)){
 let [n,err]=e.value
 return n>0&&n<=tr.state.doc.lines?Decoration.set([Decoration.line({class:err?'bad':'lit'}).range(tr.state.doc.line(n).from)]):Decoration.none}
 return d},provide:f=>EditorView.decorations.from(f)})
function highlight(n,err=false){
 editor.dispatch({effects:[mark.of([n,err]),...(n>0&&n<=editor.state.doc.lines?[EditorView.scrollIntoView(editor.state.doc.line(n).from)]:[])]})
}
function status(s){$('status').textContent=s}
function menu(){

 display(index)
}
function reset(){
 quiet()
 playing=false;ptr=0;due=0
 state={addresses:[],grid:l.grid?.map(r=>[...r]),pos:[0,0],steps:0,ms:1,at:0,bulbs:[],idx:0,boxes:[0,0,0,0],city:'A',fuel:l.fuel,fires:[],lights:JSON.parse(gameStorage.nyLights||"[]")}
 $('log').textContent='';$('next').hidden=true;highlight(0)
}
function boot(){
 worker?.terminate();ready=false;busy=false;$('step').disabled=$('run').disabled=true
 const w=worker=new Worker('./worker.js?v=stars1')
 w.onerror=()=>status('Не удалось загрузить Python. Обнови страницу.')
 w.onmessage=({data})=>{
 if(w!==worker)return
 if(data==='ready'){ready=true;$('step').disabled=$('run').disabled=false;if($('status').textContent.startsWith('Загрузка'))status('Python готов · Ctrl / ⌘ + Enter');return}
 if(data.base){pending=data.base;return}
 clearTimeout(timer);busy=false
 if(data.error){track('Ошибка выполнения');report('Ошибка выполнения',[],0,true);status(data.error);boot();return}
 record=data;playing=!single;status(single?'Нажми «Шаг» для продолжения':'Выполнение…')
 if(single)advance(performance.now())
 boot()
 }}
function stop(){
 if((busy||playing)&&!record?.counted){track('Остановлено');report('Остановлено')}
 quiet()
 playing=false;clearTimeout(timer);if(busy)boot()
 status('Остановлено. Код сохранён.')
}
function town(map){
 if(editor)stop()
 visit(null,map?'Карта':'Меню')
 clearLesson()
 $('ending').hidden=done.size!==levels.length
 locationSound("town")
 openTown(map,done,levels,choose,index,i=>{
  if(!done.size&&!gameStorage.nyIntro)introduction(done,()=>{gameStorage.nyIntro='1';choose(i)})
  else choose(i)
 })
}
$('opening').onclick=()=>introduction(done,()=>{gameStorage.nyIntro='1'})
$('ending').onclick=()=>finale(done,()=>town(true))
$('talk').onclick=()=>talk(index,l,done)
$('toMap').onclick=()=>town(true)
function choose(i,assignment,source){
 closeTown()
 stop()
 if(!assignment){
 clearLesson();index=i;menu();visit(i,(i+1)+'. '+levels[i].title)
 gameStorage.nyLast=i;if(!campaign)history.replaceState(null,'','#'+(i+1))
 }
 l=assignment??levels[i];locationSound(l.k==='delivery'?'road':l.k);record=null
 $('city').textContent=assignment?'СЕВЕРОГРАД   /   ЗАДАНИЕ ПРЕПОДАВАТЕЛЯ':'СЕВЕРОГРАД   /   МИССИЯ '+(i+1)
 document.querySelector('article h2').textContent=l.title
 for(const a of ['task','hint'])$(a).textContent=l[a]
 $('docs').textContent=docs[l.k];$('help').hidden=!l.hint;$('help').open=false
 editor?.destroy()
 editor=new EditorView({parent:$('editor'),doc:source??gameStorage[draftKey(i)]??l.code,extensions:[basicSetup,python(),oneDark,lines,keymap.of([indentWithTab]),EditorView.updateListener.of(u=>{
 if(u.docChanged){if(busy||playing)stop();if(assignment)changeCode(u.state.doc.toString());else {gameStorage[draftKey(i)]=u.state.doc.toString();report('Редактирует код')};record=null;$('next').hidden=true;status('Изменения сохранены')}
 })]})
 reset();status(ready?'Python готов':'Загрузка Python…')
}
let single=false,pending=null
function run(step=false){
 if(!ready||busy)return

 reset();record=null;busy=true;single=step;status('Проверяем программу…')
 pending=null;if(custom())track('В процессе',[],true);else {attempt(index);report('Запуск программы')}
 worker.postMessage({engine,level:l,extra:custom()?[]:extra[index],code:editor.state.doc.toString()})
 timer=setTimeout(()=>{
 if(pending){worker.onmessage({data:{...pending,incomplete:true}});return}
 stop();track('Лимит 6 секунд');report('Лимит 6 секунд',[],0,true);status('Лимит 6 секунд. Проверь условие цикла.')
 },6000)
}
function advance(t){
 if(!record)return
 // Let the final burst bloom before the story dialog covers the river.
 if(playing&&ptr===record.events.length&&state.fires.length&&$('speed').value!=='9999'){
  due=state.fires.at(-1)[4]+1550
  if(t<due)return
 }
 const e=record.events[ptr++]
 if(!e){
 playing=false;highlight(record.line, true)
 if(custom()){
 if(!record.counted){track(record.msg||'Выполнено',record.events);record.counted=true}
 if(!record.msg)cue('win')
 return status(record.msg||'✓ Задание выполнено!')
 }
 if(record.msg){if(!record.counted)report(record.msg,record.events,0,true);record.counted=true;return status(record.msg)}
 cue("win")
 const first=!done.has(index)
 const result=award(index,record)
 if(!record.counted)report('Выполнено · '+record.grade+' ★',record.events,record.grade)
 record.counted=true
 if(l.k==='fire')saveShow(record.events)
 if(l.k==="tree")gameStorage.nyLights=JSON.stringify(state.bulbs);done.add(index);gameStorage.nyDone=JSON.stringify([...done]);menu()
 status('✓ Миссия выполнена! '+result)
 $('next').hidden=false;
 if(first&&done.size===levels.length){
  if(document.body.classList.contains('portrait'))portrait(false)
  visit(null,'Финал');finale(done,()=>town(true),result)
 }else if(first&&!document.body.classList.contains('portrait'))talk(index,l,done,true,result)
 return}
 highlight(e.line)
 let s=state
 if(e.log){$('log').textContent+=e.log;$('log').scrollTop=1e7;return}
 s.at=t;s.ms=(e.delay?1000*e.delay:e.fire?0:e.dig?520:e.pos?350:e.tick?2400:e.address?145:e.city?950:e.box?570:e.report?1800:280)/+$('speed').value
 due=t+($('speed').value==='9999'?0:s.ms)
 s.dig=e.dig;s.hit=e.hit;s.prev=null
 if(e.pos){s.face=e.face;s.prev=s.pos;s.pos=e.pos;s.steps++}
 if(e.dig){let [x,y,d]=e.dig;s.old=s.grid[y][x];s.grid[y][x]=String(d)}
 if(e.bulb){s.bulbs[e.bulb[0]]=e.bulb[1];s.lastLamp=e.bulb[0]}
 if(e.report)s.report=e.report
 if(e.star){s.star=true;s.starTime=t}
 if(e.box){s.bin=e.box;s.idx++;s.boxes[e.box]++}
 if(e.address){
  if(e.invalid)s.invalid=e.address
  else s.addresses.push(e.address)
 }
 if(e.city){(s.visited??=new Set(["A"])).add(e.city);s.from=s.city;s.city=e.city;s.fuel=e.fuel}
 if(e.tick)s.tick=true
 if(e.fire){s.fires=s.fires.filter(f=>t-f[4]<2300).slice(-79);s.fires.push([...e.fire,t])}
 actionSound(e,+$('speed').value)

}
let last=0
function frame(t){
 if($('stats').open||$('desk').open||$('shareBox').open){requestAnimationFrame(frame);return}
 if($('story').open){if(t-last>40){paintStory(t);last=t}}else if(!$('town').hidden){if(t-last>30){renderTown(t);last=t}}else if(t-last>32){
 last=t
 for(let j=0;j<20&&playing&&t>=due;j++)advance(t)
 draw(l,state,t)}
 requestAnimationFrame(frame)}

$('run').onclick=()=>run()
$('stop').onclick=stop
$('step').onclick=()=>{if(busy)return;if(!record)return run(true);playing=false;if(ptr<=record.events.length){advance(performance.now());if(ptr===record.events.length)advance(performance.now())}}
$('field').onclick=()=>{stop();reset();status('Поле восстановлено')}
$('replay').onclick=()=>{if(record){reset();playing=true;status('Повтор…')}else status('Сначала запусти код')}
$('reset').onclick=()=>{if(confirm('Вернуть исходный код?'))editor.dispatch({changes:{from:0,to:editor.state.doc.length,insert:l.code}})}
function portrait(on){
 document.body.classList.toggle('portrait',on)
 $('vertical').textContent=on?'← Выйти из 9:16 · Esc':'Режим 9:16'
 $('vertical').setAttribute('aria-pressed',String(on))
 editor.requestMeasure()
}
$('vertical').onclick=()=>portrait(!document.body.classList.contains('portrait'))
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
$('next').onclick=()=>town(true)
function expand(value){
 $('scene').classList.toggle('expanded',value)
 $('expand').textContent=value?'×':'⤢'
 $('expand').title=value?'Свернуть сцену':'Развернуть сцену'
 $('expand').setAttribute('aria-label',$('expand').title)
}
$('expand').onclick=()=>expand(!$('scene').classList.contains('expanded'))
window.onkeydown=e=>{
 if($('story').open||$('mixer').open||$('campDialog').open)return
 if(document.querySelector('dialog[open]'))return
 if(e.key==='Escape'&&$('scene').classList.contains('expanded'))return expand(false)
 if(!$('town').hidden){if(e.key==='Escape'){if(!$('tray').hidden)$('dismiss').click();else town(false)}return}
 if(e.key==='Escape'){if(document.body.classList.contains('portrait'))portrait(false);else stop()}
 if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();run()}
 if(e.key==='F10'){e.preventDefault();$('step').click()}}
const cabinet=teacher((level,code)=>choose(index,level,code))
function route(){
 const id=Number(location.hash.slice(1))-1
 if(/^#(answer|task|live)=/.test(location.hash)){
 if(editor)stop()
 clearLesson()
 if(!l){const h=location.hash;town(false);history.replaceState(null,'',h)}
 return loadLesson(location.hash)
 }
 if(levels[id])choose(id)
 else {const h=location.hash;town(h==='#map');if(h==='#teacher')cabinet('create')}
}
index=levels[gameStorage.nyLast]?Number(gameStorage.nyLast):0
route()
initCampaign()
boot();requestAnimationFrame(frame)
window.addEventListener('hashchange',()=>{
 if(campaign||location.hash.startsWith('#campaign=')){location.reload();return}
 if($('story').open)$('story').close()
 if(document.body.classList.contains('portrait'))portrait(false)
 route()
})
