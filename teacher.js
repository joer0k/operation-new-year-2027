import {teacherURL,onlineTask,leave,connect,sync} from './live'
import {levels,legacyRoads} from './levels'
const $=id=>document.getElementById(id)
const base=()=>location.origin+location.pathname
const names=['snow','tree','factory','pairs','road','clock','fire']
const labels=['Уборка снега','Гирлянда','Сортировка подарков','Соседние пары','Доставка','Часовая башня','Салют']
const samples=[2,0,5,6,7,8,9]
const str=(v,n)=>{check(typeof v==='string'&&v.length<=n,'Проверь длину текста.');return v}
function check(v,msg='Файл или ссылка повреждены.'){if(!v)throw Error(msg)}
function num(v,min,max){check(Number.isInteger(v)&&v>=min&&v<=max,'Нужно целое число от '+min+' до '+max+'.');return v}
function build(d){
 check(d?.v===1&&names.includes(d.type))
 const i=names.indexOf(d.type),l={...levels[samples[i]],alt:null,title:str(d.title,70),code:str(d.code,5000),hint:str(d.hint,400)}
 check(l.title.trim(),'Укажи название задания.')
 const note=str(d.note,800)
 let text
 if(i===0){
 const n=num(d.grid?.length,3,10)
 check(Array.isArray(d.grid)&&d.grid.every(v=>typeof v==='string'&&v.length===n&&/^[0123#]+$/.test(v)))
 check(d.grid[0][0]!=='#','Нельзя ставить дерево на старте.')
 const seen=new Set([0]),queue=[[0,0]]
 let far=0,total=0
 for(let j=0;j<queue.length;j++){
 const [p,dist]=queue[j],x=p%n,y=Math.floor(p/n)
 if(+d.grid[y][x]>0){far=dist;total++}
 for(const [a,b] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){
 const q=b*n+a
 if(a>=0&&b>=0&&a<n&&b<n&&d.grid[b][a]!=='#'&&!seen.has(q)){queue.push([q,dist+1]);seen.add(q)}
 }}
 check(total===d.grid.join('').match(/[123]/g)?.length,'Добавь снег и проверь, что до всех сугробов есть проход.')
 l.grid=d.grid;l.home=!!d.home;l.limit=num(d.limit,1,1000)
 check(l.limit>=Math.max(far*(l.home?2:1),total-(+d.grid[0][0]>0?1:0)),'Слишком мало шагов даже для достижения обязательных клеток.')
 text='Очисти все сугробы за '+l.limit+' попыток шага.'+(l.home?' Вернись в (0, 0).':'')+' Старт в (0, 0).'
 }else if(i===1){
 const seq=str(d.seq,110).trim().split(/[ ,]+/)
 check(seq.length<=14&&seq.every(v=>['red','blue','gold','green'].includes(v)),'Укажи до 14 цветов через пробел: red, gold, green, blue.')
 l.target=Array.from({length:6*num(d.rows,1,4)},(_,j)=>seq[j%seq.length])
 text='Повторяй узор от индекса 0 до конца гирлянды: '+seq.join(' → ')+'. Зажги звезду.'
 }else if(i<=3){
 const a=str(d.weights,100).trim().split(/[ ,]+/)
 check(a.length>=2&&a.length<=10&&a.every(v=>/^\d{1,4}$/.test(v)),'Укажи от 2 до 10 целых весов в диапазоне 0–9999.')
 l.a=a.map(Number);l.threshold=num(d.threshold,1,9999)
 text=l.task.split(' Две партии.')[0].replace('1500',l.threshold)
 }else if(i===4){
 check(Array.isArray(d.costs)&&d.costs.length===8)
 l.k='road';l.roads=legacyRoads.map(([a,b],j)=>[a,b,num(d.costs[j],1,99)]);l.fuel=num(d.fuel,1,999)
 const dist={A:0}
 for(let j=0;j<6;j++)for(const [a,b,c] of l.roads){dist[b]=Math.min(dist[b]??Infinity,dist[a]+c||Infinity);dist[a]=Math.min(dist[a]??Infinity,dist[b]+c||Infinity)}
 check(l.fuel>=dist.F,'Для кратчайшего пути нужно хотя бы '+dist.F+' топлива.')
 text='Доставь груз из A в F. Запас топлива: '+l.fuel+'.'
 }else if(i===5){
 l.t=num(d.t,0,999999999)
 text='Реализуй clock(t) для целого неотрицательного числа секунд. Верни кортеж (часы, минуты, секунды) в пределах суток. Проверь t = '+l.t+'. Учитывай переход через полночь.'
 }else{
 l.waves=num(d.waves,1,20);l.colors=num(d.colors,1,4)
 text='Минимум волн: '+l.waves+'. Разных цветов за всё шоу: от '+l.colors+'. Между волнами ставь паузы. Запускай одновременно зеркальные пары одинакового размера, высоты и цвета по обе стороны от x = 50.'
 }
 l.task=text+(note?' '+note:'')
 return l
}
const keys=['runs','wins','actions','steps','hits','digs']
function validate(p){
 check(p?.task);build(p.task)
 if(p.answer!==undefined){
 const a=p.answer;str(a.name,32);str(a.code,30000);str(a.status,350)
 for(const k of keys)num(a[k],0,1e8)
 check(a.wins<=a.runs)
 }
 return p
}
async function transform(data,stream){
 const reader=new Blob([data]).stream().pipeThrough(stream).getReader()
 let chunks=[],length=0
 for(;;){const {done,value}=await reader.read();if(done)break
 length+=value.length
 if(length>160000){reader.cancel();throw Error('Превышен размер файла.')}
 chunks.push(value)}
 return new Uint8Array(await new Blob(chunks).arrayBuffer())
}
async function encode(p){
 const raw=new TextEncoder().encode(JSON.stringify(p))
 const zip=await transform(raw,new CompressionStream('gzip'))
 let s='';for(const byte of zip)s+=String.fromCharCode(byte)
 return '#'+(p.answer?'answer':'task')+'='+btoa(s).replaceAll('/','_').replaceAll('+','-').replace(/=+$/,'')
}
async function decode(hash){
 check(hash.length<=220000&&/^#(task|answer)=[\w-]+$/.test(hash),'Нужна полная ссылка на задание или ответ.')
 const bytes=Uint8Array.from(atob(hash.split('=')[1].replaceAll('_','/').replaceAll('-','+')),v=>v.charCodeAt(0))
 const p=validate(JSON.parse(new TextDecoder().decode(await transform(bytes,new DecompressionStream('gzip')))))
 check(!!p.answer===hash.startsWith('#answer='))
 return p
}
function button(label,fn){
 const b=document.createElement('button');b.textContent=label;b.onclick=fn;return b
}
function guard(fn,where='deskError'){
 return async()=>{try{$(where).textContent='';await fn()}catch(e){$(where).textContent=e.message.slice(0,200)}}
}
const defaults={
 snow:[['limit','Лимит шагов',24],['home','Вернуться к старту',false]],
 tree:[['rows','Ярусы по 6 ламп',3],['seq','Цвета узора', 'red gold blue']],
 factory:[['threshold','Порог веса, г',1500],['weights','Веса по порядку, г','1500 420 125 3000 999 1300']],
 road:[['fuel','Топливо',11],...legacyRoads.map(([a,b,c],i)=>['edge'+i,a+' — '+b,c])],
 clock:[['t','Дополнительная проверка, секунд',86401]],
 fire:[['waves','Минимум волн',4],['colors','Минимум цветов',3]]
}
defaults.pairs=defaults.factory
let grid,brush='1',openGame,payload,link,view='builder'
function board(){
 const el=$('board'),n=grid.length
 el.style.gridTemplateColumns='repeat('+n+',1fr)';el.replaceChildren()
 for(let y=n-1;y>=0;y--)for(let x=0;x<n;x++){
 const v=grid[y][x]
 const b=button(v==='#'?'▲':v,()=>{if(!x&&!y&&brush==='#')return;grid[y][x]=brush;board();objective()})
 b.title='('+x+', '+y+')';b.className=(v==='#'?'treeCell':'depth'+v)+(!x&&!y?' origin':'')
 el.append(b)
 }}
function fields(d){
 const type=$('template').value
 $('params').replaceChildren();$('yardTools').hidden=type!=='snow'
 const list=type==='snow'?[['size','Сторона двора, 3–10',5],...defaults.snow]:defaults[type]
 for(const [key,title,v] of list){
 const input=document.createElement('input'),label=document.createElement('label')
 label.textContent=title;input.id='param'+key
 input.type=typeof v==='boolean'?'checkbox':typeof v==='number'?'number':'text'
 const initial=key==='size'?d?.grid?.length:key.startsWith('edge')?d?.costs?.[Number(key.slice(4))]:d?.[key]
 if(input.type==='checkbox')input.checked=initial??v
 else input.value=initial??v
 label.append(input);$('params').append(label)
 input.oninput=objective
 if(key==='size')input.onchange=()=>{
 const n=Number(input.value)
 if(Number.isInteger(n)&&n>=3&&n<=10){
 grid=Array.from({length:n},(_,y)=>Array.from({length:n},(_,x)=>grid[y]?.[x]??'1'))
 $('paramlimit').value=2*n*n;board();objective()}}
 }
 if(type==='snow'){
 grid=d?d.grid.map(row=>[...row]):Array.from({length:5},()=>Array(5).fill('1'))
 $('brush').replaceChildren(...['0','1','2','3','#'].map((v,i)=>{
 const b=button(['Путь','1 слой','2 слоя','3 слоя','Ель'][i],()=>{brush=v;for(let el of $('brush').children)el.classList.toggle('accent',el===b)})
 b.classList.toggle('accent',brush===v);return b
 }));board()
 }
 $('lessonName').value=d?.title??labels[names.indexOf(type)]
 $('starter').value=d?.code??(type==='clock'?levels[8].code:'')
 $('clue').value=d?.hint??'';$('comment').value=d?.note??''
 objective()
}
function draft(){
 const type=$('template').value
 const d={v:1,type,title:$('lessonName').value.trim(),code:$('starter').value,hint:$('clue').value,note:$('comment').value}
 for(const [key,,v] of defaults[type]){
 const el=$('param'+key),value=typeof v==='boolean'?el.checked:typeof v==='number'?Number(el.value):el.value
 if(key.startsWith('edge'))(d.costs??=[]).push(value);else d[key]=value
 }
 if(type==='snow'){check(grid.length===+$('paramsize').value,'Укажи размер от 3 до 10.');d.grid=grid.map(row=>row.join(''))}
 build(d);return {task:d}
}
function objective(){try{$('objective').textContent=build(draft().task).task}catch(e){$('objective').textContent=e.message}}
function summary(a){
 return 'Запуски: '+a.runs+' · Успехи: '+a.wins+' · Действия: '+a.actions+(a.steps||a.digs?' · Шаги: '+a.steps+' · Столкновения: '+a.hits+' · Взмахи: '+a.digs:'')+' · '+a.status
}
function catalog(key){return JSON.parse(localStorage['nyDesk'+key]||'[]')}
function storeItem(p){
 const key=p.answer?'answers':'saved',list=catalog(key)
 const json=JSON.stringify(p)
 if(!list.some(row=>JSON.stringify(row.p)===json)){
 list.unshift({p,date:new Date().toLocaleString('ru')})
 localStorage['nyDesk'+key]=JSON.stringify(list)}
}
function tab(name){
 if(view!==name)$('findWork').value=''
 view=name;$('deskError').textContent=''
 for(const id of ['create','saved','answers'])$(id).classList.toggle('accent',name===id)
 $('builder').hidden=name!=='create';$('catalog').hidden=name==='create'
 if(name==='create')return
 $('receive').hidden=name!=='answers'
 const list=catalog(name)
 const query=$('findWork').value.trim().toLowerCase()
 let shown=0,runs=0,wins=0
 $('library').replaceChildren()
 list.forEach(({p,date},i)=>{
 if(!(p.task.title+' '+(p.answer?.name||'')).toLowerCase().includes(query))return
 shown++;runs+=p.answer?.runs||0;wins+=p.answer?.wins||0
 const title=document.createElement('b'),row=document.createElement('div')
 title.textContent=(p.answer?p.answer.name+' · ':'')+p.task.title
 const info=document.createElement('p');info.textContent=date+(p.answer?' · '+summary(p.answer):'')
 row.append(title,info,button('Открыть',guard(()=>go(p))),button('Ссылка / файл',guard(()=>share(p))))
 if(!p.answer)row.append(button('Провести онлайн ↗',guard(()=>online(p))),button('Изменить копию',()=>{tab('create');$('template').value=p.task.type;fields(p.task)}))
 row.append(button('Удалить',()=>{if(confirm('Удалить запись из этого браузера?')){list.splice(i,1);localStorage['nyDesk'+name]=JSON.stringify(list);tab(name)}}))
 $('library').append(row)
 })
 $('caption').textContent=shown?'Показано: '+shown+' из '+list.length+(name==='answers'?' · Запуски: '+runs+' · Успехи: '+wins+' (по всем показанным отчётам)':''):query?'Ничего не найдено.':'Здесь пока пусто.'
}
function desk(name){
 if(!$('desk').open)$('desk').showModal()
 tab(name)
}
async function online(p){
 const url=teacherURL(await encode(p),p.task.title)
 const a=document.createElement('a');a.target='_blank';a.rel='noopener noreferrer';a.href=url
 a.click()
}
async function go(p){
 const hash=await encode(validate(p))
 $('desk').close()
 history.replaceState(null,'',hash)
 await loadLesson(hash)
}
async function outgoing(p){
 payload=validate(p);link=base()+await encode(p)
 $('outgoing').hidden=false;$('outLink').value=link
 $('sendHelp').textContent=(p.answer?'Отправь ответ преподавателю в личном чате.':'Отправь эту ссылку ученику. Она откроет задание сразу.')+(link.length>1900?' Ссылка длинная, надёжнее отправить JSON.':'')
}
async function share(p){
 $('studentForm').hidden=true;$('sendTitle').textContent=p.answer?'Работа ученика':'Задание готово'
 $('shareNote').textContent='';await outgoing(p);$('shareBox').showModal()
}
let current=null
export function clearLesson(){
 leave();current=null;document.body.classList.remove('lesson','review')
 $('workInfo').hidden=true;$('help').hidden=false
}
export function loadLesson(hash){
 const id=hash.startsWith('#live=')?hash.slice(6):null
 return (id?onlineTask(id).then(decode):decode(hash)).then(p=>{
 if(location.hash!==hash)return
 clearLesson()
 const answer=p.answer,task=p.task
 const original=build(task)
 const key='nyLesson:'+hash
 const state=answer?null:JSON.parse(localStorage[key]||'null')??{runs:0,wins:0,steps:0,hits:0,digs:0,actions:0,status:'Ещё не запускалось',code:original.code}
 const save=()=>{try{localStorage[key]=JSON.stringify(state)}catch{$('workNote').textContent='Не удалось сохранить черновик. Скачай ответ файлом.'}}
 current={p,state,save}
 document.body.classList.add('lesson')
 document.body.classList.toggle('review',!!answer)
 $('workInfo').hidden=false;$('help').hidden=!task.hint
 if(state?.status==='В процессе')state.status='Прервано'
 $('workNote').textContent=answer?'Ответ · '+answer.name+' · '+summary(answer)+'\nСтатистика указана учеником. Проверь код перед запуском. Изменения в редакторе не меняют оригинал.':summary(state)
 openGame(original,answer?.code??state.code)
 if(id&&state)connect(id,state)
 }).catch(e=>{desk('answers');$('deskError').textContent='Не удалось открыть ссылку. '+e.message.slice(0,120)})
}
export function custom(){return !!current}
export function changeCode(code){
 if(current?.state){const {state,save}=current;state.code=code;state.status='Код изменён, запусти снова';state.actions=state.steps=state.hits=state.digs=0;save();sync();$('workNote').textContent=summary(state)}
}
export function track(status,events=[],start=false){
 if(!current?.state)return
 const {state,save}=current
 if(start)state.runs++
 if(status==='Выполнено')state.wins++
 state.status=status.slice(0,340)
 state.actions=events.filter(e=>!e.log&&!e.delay).length
 state.steps=events.filter(e=>e.pos).length;state.hits=events.filter(e=>e.hit).length;state.digs=events.filter(e=>e.dig).length
 save();sync(status==='Выполнено');$('workNote').textContent=summary(state)
}
export function teacher(open){
 openGame=open
 $('template').replaceChildren(...names.map((n,i)=>new Option(labels[i],n)))
 $('findWork').oninput=()=>tab(view)
 $('template').onchange=()=>fields()
 $('comment').oninput=objective;fields()
 for(const id of ['create','saved','answers'])$(id).onclick=()=>tab(id)
 $('teach').onclick=()=>desk('create')
 $('workDesk').onclick=()=>desk(current?.p.answer?'answers':'saved')
 $('leave').onclick=()=>$('desk').close()
 $('startOnline').onclick=guard(async()=>{const p=draft();storeItem(p);await online(p)})
 $('tryTask').onclick=guard(()=>go(draft()))
 $('makeTask').onclick=guard(async()=>{const p=draft();storeItem(p);await share(p)})
 $('cancelShare').onclick=()=>$('shareBox').close()
 $('copyLink').onclick=async()=>{
 $('outLink').select()
 try{await navigator.clipboard.writeText(link);$('shareNote').textContent='Ссылка скопирована.'}
 catch{$('shareNote').textContent='Ссылка выделена. Нажми Ctrl+C или ⌘C.'}}
 $('download').onclick=()=>{
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(payload)],{type:'application/json'}))
 a.download=payload.answer?'solution.json':'task.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
 $('hand').onclick=()=>{
 $('sendTitle').textContent='Поделиться решением';$('studentForm').hidden=false;$('outgoing').hidden=true
 $('summary').textContent=summary(current.state);$('shareNote').textContent='';$('shareBox').showModal()}
 $('alias').oninput=()=>{$('outgoing').hidden=true}
 $('prepareAnswer').onclick=guard(async()=>{
 const name=$('alias').value.trim()
 check(name,'Введи псевдоним.')
 const s=current.state
 await outgoing({task:current.p.task,answer:{name,code:s.code,status:s.status,...Object.fromEntries(keys.map(k=>[k,s[k]]))}})
 },'shareNote')
 $('addAnswer').onclick=guard(()=>{storeItem(current.p);$('findWork').value='';desk('answers')},'workNote')
 $('readLink').onclick=guard(async()=>{
 const p=await decode(new URL($('inLink').value.trim()).hash)
 check(p.answer,'Нужна ссылка на решение.');await go(p)})
 $('inFile').onchange=guard(async()=>{
 const file=$('inFile').files[0];if(!file)return
 $('inFile').value='';check(file.size<=160000,'Слишком большой файл.')
 await go(validate(JSON.parse(await file.text())))})
 for(const id of ['desk','shareBox'])$(id).onkeydown=e=>e.stopPropagation()
 return desk
}
