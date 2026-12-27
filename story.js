import {gameStorage,hintUsed} from './campaign'
import {sceneSound,cue} from './sound'
import {drawFilm} from './town'
const $=id=>document.getElementById(id)
const dialog=$('story')
const calls=[
 ['На площади темно. У меня в памяти остались три цвета. Сможешь восстановить порядок огней, если гирлянду удлинят?','Первый ряд виден даже из сквера! Вторая гирлянда меняет направление.'],
 ['Я пробежал вдоль гирлянды и обратно. На краях задерживаться нельзя, иначе один цвет мигнёт дважды.','Звезда горит! Смотри, на снегу теперь видны следы моей лопаты.'],
 ['Снегоуборщик встал посреди двора. Я нашёл лопату, но на девять клеток у нас всего восемь шагов. С какой клетки начнёшь уборку?','Чисто! А я уже думал, что придётся зимовать в этом сугробе.'],
 ['После метели соседние сугробы выглядят одинаково. Один взмах иногда открывает ещё один слой. Как узнать, когда пора идти дальше?','Дорожка открыта. По ней уже катят первую тележку с подарками.'],
 ['За елями тропинки раздваиваются. Мне нужно исследовать каждую и вернуться домой. Как запомнить, где мы уже были?','Все проходы открыты, и лопата снова в домике. Я даже варежку нашёл!'],
 ['К нам пришло письмо без адреса. Пока отложу его. На ленте застряла коробка в 1500 граммов. Она подходит сразу под два правила. Как решишь, какое из них важнее?','Слышишь, как ровно стучат шестерёнки? Коробки снова едут по адресам.'],
 ['Весы записали всю партию. Одна коробка может оказаться сразу в двух соседних парах. Как проверить обе?','Накладная сошлась! Теперь можно выпускать сани.'],
 ['Снег засыпал указатели! На моей карте буквы, а у диспетчера номера. Сравни, сколько дорог выходит из каждого пункта, и посчитай километры для саней.','Последняя посылка у двери. Внутри была крошечная красная шапка. Кажется, это мне!'],
 ['Стрелки застыли за пять секунд до полуночи. Что должны показать часы ровно через 86 400 секунд после начала суток?','Механизм ожил. Я поймал секундную стрелку прямо перед двенадцатью.'],
 ['Я занял место у реки. Попробуй нарисовать в небе зеркальные пары. Какие координаты будут у отражения?','Салют записан. Я сохраню его для праздничного запуска над городом.']
]
let kind='',started=0,done,show,finish,phase=-1
function line(text,buttons,name='БАЙТ  /  СЛУЖБА ГОРОДА'){
 $('speaker').textContent=name;$('speech').textContent=text
 $('choices').replaceChildren(...buttons.map(([label,action])=>{
 const b=document.createElement('button');b.textContent=label;b.onclick=action;return b
 }))
 $('choices').lastChild?.focus({preventScroll:true})
}
function end(){
 const cb=finish;finish=null;kind='';dialog.close();cb?.()
}
dialog.oncancel=e=>{e.preventDefault();end()}
$('skip').onclick=end
export function saveShow(events){
 let time=0,rockets=[]
 for(const e of events){
 if(e.delay)time+=e.delay*1000
 if(e.fire)rockets.push([time,...e.fire])
 }
 gameStorage.nyShow=JSON.stringify(rockets)
}
function scene(type,progress,cb){
 sceneSound(type);kind=type;started=performance.now();done=progress;finish=cb;phase=-1
 const list=JSON.parse(gameStorage.nyShow||'[]')
 const rockets=list.length?list:['gold','red','green','blue','gold'].flatMap((color,i)=>[1,-1].map(d=>[i*630,50+d*(15+i*4),50+i*10,color,3+i%3]))
 const scale=Math.min(1,11000/Math.max(1,rockets.at(-1)[0]))
 show={lamps:JSON.parse(gameStorage.nyLights||'[]'),rockets:rockets.slice(0,120).map(([m,...rest])=>[m*scale,...rest]),duration:Math.max(4400,rockets.at(-1)[0]*scale+2200)}
 $('greeting').hidden=true
 $('skip').textContent=type==='final'?'К городу · Esc':type==='intro'?'Пропустить · Esc':'Закрыть · Esc'
 $('stamp').textContent=type==='intro'?'31 ДЕК  /  23:00':type==='final'?'31 ДЕК  /  23:59:57':'СЕВЕРОГРАД'
 if(!dialog.open)dialog.showModal()
 paintStory(started)
}
export function introduction(progress,cb){
 scene('intro',progress,cb)
 function first(){
 line('Проверка связи… Слышишь меня? Я Байт, механик Северограда. Только что весь город погас. На часах одиннадцать. До Нового года целый час!',[['Что случилось?',fault],['Как я могу помочь?',help]])}
 function fault(){
 line('Снег попал в шкаф управления. Я его вычистил, но программы стёрлись. Гирлянды погасли, фабрика встала, а сани потеряли маршрут.',[['Что у нас осталось?',help]])}
 function help(){
 line('Мой аварийный терминал понимает Python. Ты пишешь программу, я передаю команды в город. Если застрянешь, нажми «Байт · На связи».',[['Сколько у нас времени?',time],['К работе →',end]])}
 function time(){
 line('Я придержу стрелки. Можно думать сколько угодно, запускать код заново и проверять каждое действие по шагам.',[['Открыть терминал →',end]])}
 first()
}
export function talk(i,level,progress,won=false,reward=''){
 scene(won?'win':'talk',progress,null)
 $('stamp').textContent='МИССИЯ '+(i+1)+' / 10'
 function brief(){line(calls[i][won?1:0]+(reward?"  "+reward:""),[[won?'Что осталось?':'Дай подсказку',hint],['К терминалу →',end]])}
 function hint(){if(!won)hintUsed();line(won?'Восстановлено систем: '+progress.size+' из 10. Незавершённые миссии можно выбрать на карте города.':level.hint,[['Назад',brief],['К терминалу →',end]])}
 brief()
}
export function finale(progress,cb,reward=''){
 scene('final',progress,cb)
 if(reward)$('speech').textContent+=' '+reward
}
export function paintStory(t){
 const elapsed=t-started
 if(kind==='final'){
 const sec=Math.floor(elapsed/1000)
 if(sec!==show.second&&sec<4){cue(sec===3?'midnight':'tick');show.second=sec}
 if(elapsed>=3000){
 const now=(elapsed-3000)%show.duration
 const before=show.prev??-1
 if(show.rockets.some(([ms])=>ms>(before>now?-1:before)&&ms<=now)&&t-(show.lastBoom||-1000)>160){cue('fire',.26);show.lastBoom=t}
 show.prev=now
 }
 show.letter=elapsed>=8000
 const step=elapsed<3000?0:elapsed<8000?1:2
 if(step!==phase){
 phase=step
 $('greeting').hidden=step===0
 const again=['Ещё раз',()=>finale(done,finish)],back=['На карту →',end]
 if(!step)line('Все десять систем на связи. Я отпускаю стрелку. Считаем вместе!',[back])
 if(step===1)line('Смотри на реку! Там теперь целых два салюта. Один в небе, второй в воде.',[again,back])
 if(step===2)line('На письме без адреса проступили слова! На конверте написано «Тому, кто вернул нам Новый год». Это тебе.',[again,['Открыть письмо',()=>{cue('paper');show.open=true;line('Спасибо за свет в окнах, за чистые дорожки и за подарки у дверей. А больше всего за то, что мы встретили Новый год вместе. С праздником!',[again,back],'ЖИТЕЛИ СЕВЕРОГРАДА')}]])
 }
 $('stamp').textContent=step?'01 ЯНВ  /  00:00:00':'31 ДЕК  /  23:59:'+(57+Math.floor(elapsed/1000))
 }
 drawFilm(kind,elapsed,t,done,show)
}
