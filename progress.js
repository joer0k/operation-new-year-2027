import {gameStorage,setAwards} from './campaign'
import {levels} from './levels'
const $=id=>document.getElementById(id)
const goals=[
 ['Включить каждую лампу и звезду ровно один раз','Справиться с лентой из 31 лампы'],
 ['Включить каждую лампу и звезду ровно один раз','Сохранить волну на 37 лампах'],
 ['Без пустых взмахов','Очистить также двор 4 × 4 за 15 шагов'],
 ['Без пустых взмахов и столкновений','Очистить поле 6 × 6 за 35 шагов, до трёх слоёв'],
 ['Без столкновений и пустых взмахов','Вернуться к старту после уборки другого сквера 7 × 7 за 80 шагов'],
 ['Разобрать партию с весами 1499, 1500, 1501, 0, 3 и 3000 г','Справиться с партией из 60 коробок'],
 ['Обработать партию без подходящих пар','Учесть все перекрывающиеся пары на новой ленте'],
 ['Указать вторым аргументом report номер пункта C','Указать третьим аргументом номер пункта E'],
 ['Проверка всех минут первого часа','Проверка границ суток и большого числа дней'],
 ['Использовать все четыре цвета','Создать пять или больше волн и хотя бы три размера']
]
export const extra=[
 [{target:Array.from({length:31},(_,i)=>levels[0].target[i%3])}],
 [{target:Array.from({length:37},(_,i)=>levels[1].target[i%6])}],
 [{grid:Array(4).fill('1111'),limit:15}],
 [{grid:['012301','112230','301123','121111','012321','213122'],limit:35}],
 [{grid:['1211111','1#1#1#1','2112111','1##2##1','1211121','##1#1##','1111112']}],
 [{a:[1499,1500,1501,0,3,3000]},{a:Array.from({length:60},(_,i)=>100+(i*731)%2801)}],
 [{a:[1499,1500,0,420]},{a:[1501,1500,2500,1,4000,200,200,1600]}],
 [],
 [{times:Array.from({length:60},(_,i)=>i*60+17)},{times:[172799,172800,172801,8640000137]}],
 []
]
const rows=JSON.parse(gameStorage.nyStats||'{}')
const previous=new Set(JSON.parse(gameStorage.nyDone||'[]'))
for(let i=0;i<levels.length;i++){
 rows[i]??={stars:0,runs:0,wins:0}
 if(previous.has(i))rows[i].stars=Math.max(1,rows[i].stars)
}
function save(){gameStorage.nyStats=JSON.stringify(rows)}
save()
const sum=key=>Object.values(rows).reduce((a,r)=>a+(r[key]||0),0)
const stars=i=>rows[i].stars
const glyph=n=>'★'.repeat(n)+'☆'.repeat(3-n)
export function rating(i){return glyph(stars(i))}
const cleared=()=>levels.filter((_,i)=>stars(i)).length
function medals(){
 const all=(a,b,n=1)=>levels.slice(a,b+1).every((_,j)=>stars(j+a)>=n)
 return [
 ['Первая искра','Завершить любую миссию',cleared()>0],
 ['Мастер гирлянд','Пройти обе миссии ёлки',all(0,1)],
 ['Чистая работа','Три звезды во всех дворах',all(2,4,3)],
 ['Начальник смены','Пройти обе миссии фабрики',all(5,6)],
 ['Навигатор','Найти длину маршрута и номера обоих пунктов',stars(7)===3],
 ['Хранитель времени','Запустить часы',stars(8)>0],
 ['Художник неба','Три звезды за салют',stars(9)===3],
 ['Спаситель Северограда','Выполнить все десять миссий',cleared()===10],
 ['Полярная звезда','Собрать 30 звёзд',sum('stars')===30]]
}
export function display(i){
 setAwards(medals().filter(m=>m[2]).length)
 $('score').textContent='★ '+sum('stars')+'/30 · Профиль'
 $('profile').textContent='★ '+sum('stars')+'/30 · Профиль'
 $('rating').textContent=rating(i)+'  ·  Условия звёзд'
 $('criteria').textContent='1. Выполнить задание.  2. '+goals[i][0]+'.  3. '+goals[i][1]+'. Каждая следующая звезда требует предыдущих в одном запуске.'
}
export function attempt(i){rows[i].runs++;save()}
export function award(i,record){
 if(record.reward)return 'Повтор · '+glyph(record.grade)
 const before=medals(),row=rows[i],events=record.events,checks=record.checks||[]
 const count=k=>events.filter(e=>k in e).length
 const digs=count('dig'),steps=count('pos')
 let a=checks[0],b=checks[1],metric
 if(i<2){
 a=count('bulb')===levels[i].target.length&&count('star')===1;b=checks[0]
 metric='Включений: '+count('bulb')
 }else if(i<=4){
 const layers=levels[i].grid.join('').split('').reduce((s,c)=>s+(+c||0),0)
 a=digs===layers&&!events.some(e=>e.hit);b=checks[0]
 metric='Шаги: '+steps+' · взмахи: '+digs
 }else if(i===5)metric=count('box')+' коробок'
 else if(i===6)metric='Ответ '+events.filter(e=>e.report).at(-1)?.report
 else if(i===7){
 const answer=events.find(e=>e.distance)
 a=answer.correctC;b=answer.correctE
 metric='Маршрут: '+answer.distance+' км'
 if(!a)metric+=' · Проверь номер C для второй звезды'
 else if(!b)metric+=' · Проверь номер E для третьей звезды'
 }
 else if(i===8)metric='Пройдено тестов: '+(9+(a?60:0)+(b?4:0))
 else{
 const bursts=events.filter(e=>e.fire)
 let time=0;const waves=new Set()
 for(const e of events){if(e.delay)time=+(time+e.delay).toFixed(4);if(e.fire)waves.add(time)}
 a=new Set(bursts.map(e=>e.fire[2])).size===4
 b=waves.size>=5&&new Set(bursts.map(e=>e.fire[3])).size>=3
 metric='Волн: '+waves.size+' · залпов: '+bursts.length
 }
 const n=!a?1:!b?2:3
 record.grade=n;row.wins++
 if(n>row.stars||n===row.stars&&(!row.metric||steps<(row.steps??Infinity))){
 row.metric=metric;row.steps=steps
 }
 row.stars=Math.max(n,row.stars)
 const fresh=medals().filter((m,j)=>m[2]&&!before[j][2]).map(m=>m[0])
 save();display(i)
 record.reward=glyph(n)+' · '+metric+(n<3?' · Далее: '+goals[i][n-1]+'.':'')+(record.incomplete?' Дополнительная проверка не завершена.':'')+(fresh.length?' Новые награды: '+fresh.join(', '):'')
 return record.reward
}
function showStats(){
 const awards=medals(),unlocked=awards.filter(m=>m[2]).length
 $('statsTotal').textContent='★ '+sum('stars')+' / 30'
 $('statsLine').textContent='Миссии '+cleared()+'/10　·　Награды '+unlocked+'/9　·　Запуски '+sum('runs')+'　·　Успешные '+sum('wins')
 $('historyRows').replaceChildren(...levels.map((l,i)=>{
 const tr=document.createElement('tr')
 for(const v of [(i+1)+'. '+l.title,rating(i),rows[i].runs,rows[i].wins,rows[i].metric||'—']){
 const td=document.createElement('td');td.textContent=v;tr.append(td)}
 return tr
 }))
 $('badges').replaceChildren(...awards.map(([name,desc,won])=>{
 const item=document.createElement('div'),title=document.createElement('b')
 title.textContent=(won?'★ ':'☆ ')+name
 item.className=won?'earned':'locked';item.append(title,document.createElement('br'),desc);return item
 }))
 $('stats').showModal()
}
$('profile').onclick=$('score').onclick=showStats
$('statsClose').onclick=()=>$('stats').close()
$('stats').onkeydown=e=>e.stopPropagation()
display(0)
