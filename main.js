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
let index=0,l,state,worker,ready=false,busy=false,timer,editor,record,ptr=0,playing=false,due=0,ac
const done=new Set(JSON.parse(localStorage.nyDone||'[]'))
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
 $('levels').replaceChildren(...levels.map((a,i)=>new Option((done.has(i)?'✓ ':'')+(i+1)+'. '+a.title,i)))
 $('levels').value=index;$('score').textContent=done.size+' / '+levels.length
}
function reset(){
 playing=false;ptr=0;due=0
 state={grid:l.grid?.map(r=>[...r]),pos:[0,0],steps:0,ms:1,at:0,bulbs:[],idx:0,boxes:[0,0,0,0],city:'A',fuel:l.fuel,fires:[],lights:JSON.parse(localStorage.nyLights||"[]")}
 $('log').textContent='';$('next').hidden=true;highlight(0)
}
function boot(){
 worker?.terminate();ready=false;busy=false;$('step').disabled=$('run').disabled=true
 const w=worker=new Worker('./worker.js')
 w.onerror=()=>status('Не удалось загрузить Python. Обнови страницу.')
 w.onmessage=({data})=>{
 if(w!==worker)return
 if(data==='ready'){ready=true;$('step').disabled=$('run').disabled=false;if($('status').textContent.startsWith('Загрузка'))status('Python готов · Ctrl / ⌘ + Enter');return}
 clearTimeout(timer);busy=false
 if(data.error){status(data.error);boot();return}
 record=data;playing=!single;status(single?'Нажми «Шаг» для продолжения':'Выполнение…')
 if(single)advance(performance.now())
 boot()
 }}
function stop(){
 playing=false;clearTimeout(timer);if(busy)boot()
 status('Остановлено. Код сохранён.')
}
function town(map){
 if(editor)stop()
 $('ending').hidden=done.size!==levels.length
 openTown(map,done,levels,choose,index,i=>{
  if(!done.size&&!localStorage.nyIntro)introduction(done,()=>{localStorage.nyIntro='1';choose(i)})
  else choose(i)
 })
}
$('opening').onclick=()=>introduction(done,()=>{localStorage.nyIntro='1'})
$('ending').onclick=()=>finale(done,()=>town(true))
$('talk').onclick=()=>talk(index,l,done)
$('toMap').onclick=()=>town(true)
function choose(i){
 closeTown()
 stop();index=i;l=levels[i];menu();record=null
 localStorage.nyLast=i;history.replaceState(null,'','#'+(i+1))
 $('city').textContent='СЕВЕРОГРАД   /   МИССИЯ '+(i+1)
 document.querySelector('h2').textContent=l.title
 for(const a of ['task','hint'])$(a).textContent=l[a]
 $('docs').textContent=docs[l.k];$('help').open=false
 editor?.destroy()
 editor=new EditorView({parent:$('editor'),doc:localStorage['nyCode'+i]??l.code,extensions:[basicSetup,python(),oneDark,lines,keymap.of([indentWithTab]),EditorView.updateListener.of(u=>{
 if(u.docChanged){localStorage['nyCode'+i]=u.state.doc.toString();if(busy||playing)stop();record=null;$('next').hidden=true;status('Изменения сохранены')}
 })]})
 reset();status(ready?'Python готов':'Загрузка Python…')
}
let single=false
function run(step=false){
 if(!ready||busy)return
 if($('audio').checked){ac??=new AudioContext();ac.resume()}
 reset();record=null;busy=true;single=step;status('Проверяем программу…')
 worker.postMessage({engine,level:l,code:editor.state.doc.toString()})
 timer=setTimeout(()=>{stop();status('Лимит 6 секунд. Проверь условие цикла.')},6000)
}
function advance(t){
 if(!record)return
 const e=record.events[ptr++]
 if(!e){
 playing=false;highlight(record.line, true)
 if(record.msg)return status(record.msg)
 const first=!done.has(index)
 if(l.k==='fire')saveShow(record.events)
 if(l.k==="tree")localStorage.nyLights=JSON.stringify(state.bulbs);done.add(index);localStorage.nyDone=JSON.stringify([...done]);menu()
 status(index===levels.length-1&&done.size===levels.length?'С Новым 2027 годом! Североград спасён.':'✓ Миссия выполнена! '+(l.alt?'Обе проверки пройдены.':''))
 $('next').hidden=false; $('next').textContent=index===levels.length-1||done.size===levels.length?'Увидеть город →':'Дальше →'
 if(first&&done.size===levels.length){
  if(document.body.classList.contains('portrait'))portrait(false)
  finale(done,()=>town(true))
 }else if(first&&!document.body.classList.contains('portrait'))talk(index,l,done,true)
 return}
 highlight(e.line)
 let s=state
 if(e.log){$('log').textContent+=e.log;$('log').scrollTop=1e7;return}
 s.at=t;s.ms=(e.delay?1000*e.delay:e.fire?0:e.dig?520:e.pos?350:e.tick?2400:e.city?950:e.box?570:e.report?1800:280)/+$('speed').value
 due=t+($('speed').value==='9999'?0:s.ms)
 s.dig=e.dig;s.hit=e.hit;s.prev=null
 if(e.pos){s.face=e.face;s.prev=s.pos;s.pos=e.pos;s.steps++}
 if(e.dig){let [x,y,d]=e.dig;s.old=s.grid[y][x];s.grid[y][x]=String(d)}
 if(e.bulb){s.bulbs[e.bulb[0]]=e.bulb[1];s.lastLamp=e.bulb[0]}
 if(e.report)s.report=e.report
 if(e.star){s.star=true;s.starTime=t}
 if(e.box){s.bin=e.box;s.idx++;s.boxes[e.box]++}
 if(e.city){(s.visited??=new Set(["A"])).add(e.city);s.from=s.city;s.city=e.city;s.fuel=e.fuel}
 if(e.tick)s.tick=true
 if(e.fire){s.fires=s.fires.filter(f=>t-f[4]<2300).slice(-79);s.fires.push([...e.fire,t])}
 if(ac&&$('audio').checked&&!e.log&&!e.delay&&+$('speed').value<=2){
 let o=ac.createOscillator(),g=ac.createGain()
 o.frequency.value=e.dig?120:e.pos?175:390+ptr%6*55;g.gain.value=.036;g.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+.12)
 o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+.13)}
}
let last=0
function frame(t){
 if($('story').open){if(t-last>40){paintStory(t);last=t}}else if(!$('town').hidden){if(t-last>48){renderTown(t);last=t}}else if(t-last>32){
 last=t
 for(let j=0;j<20&&playing&&t>=due;j++)advance(t)
 draw(l,state,t)}
 requestAnimationFrame(frame)}
$('levels').onchange=e=>choose(+e.target.value)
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
$('next').onclick=()=>index===levels.length-1||done.size===levels.length?town(true):choose(index+1)
window.onkeydown=e=>{
 if($('story').open)return
 if(!$('town').hidden){if(e.key==='Escape')town(false);return}
 if(e.key==='Escape'){if(document.body.classList.contains('portrait'))portrait(false);else stop()}
 if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();run()}
 if(e.key==='F10'){e.preventDefault();$('step').click()}}
const start=Number(location.hash.slice(1))-1
index=levels[localStorage.nyLast]?Number(localStorage.nyLast):0
if(levels[start])choose(start);else town(location.hash==='#map')
boot();requestAnimationFrame(frame)
window.addEventListener('hashchange',()=>{
 if($('story').open)$('story').close()
 if(document.body.classList.contains('portrait'))portrait(false)
 const id=Number(location.hash.slice(1))-1
 if(levels[id])choose(id)
 else town(location.hash==='#map')
})
