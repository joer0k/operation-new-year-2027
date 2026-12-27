import {gameStorage,campaign} from './campaign'
import {rating} from './progress'
const $=id=>document.getElementById(id)
let g=$('vista').getContext('2d')
const ice='#d7edff',dark='#101d3c',amber='#ffcd75',mint='#55f6c2',red='#fa586b'
const colors=[amber,red,mint,'#70bfff']
const zones=[
 ['Главная ёлка',312,174,[0,1],['Зажги огни на центральной площади','Загорелась первая гирлянда','Звезда освещает площадь']],
 ['Сквер',112,202,[2,3,4],['Дорожки занесло снегом','Открыт двор','Расчищен проход в парк','Жители вернулись в сквер']],
 ['Фабрика',124,79,[5,6],['Конвейер остановлен','Сортировка заработала','Подарки готовы к отправке']],
 ['Доставка',511,192,[7],['Доставь подарки в жилой квартал','Подарки доставлены, в окнах горит свет']],
 ['Часовая башня',462,67,[8],['Часы остановились','Башенные часы снова идут']],
 ['Набережная',333,289,[9],['Подготовь праздничный салют','Над рекой сверкает салют']]
]
let progress,selected=0,mode='',lights
export function openTown(map,done,levels,choose,last,begin){
 progress=done
 lights=JSON.parse(gameStorage.nyLights||'[]')
 mode=map?'map':'menu'
 $('town').hidden=false
 document.body.classList.add('inTown')
 $('town').classList.toggle('map',map)
 if(!campaign)history.replaceState(null,'',map?'#map':location.pathname+location.search)
 $('resume').textContent=done.size===levels.length?'Город восстановлен →':done.size||gameStorage.nyLast?'Продолжить →':'Начать игру →'
 const show=m=>openTown(m,done,levels,choose,last,begin)
 $('resume').onclick=()=>done.size===levels.length?show(true):begin(done.has(last)?levels.findIndex((_,i)=>!done.has(i)):last)
 $('explore').onclick=()=>show(true)
 $('back').onclick=()=>show(false)
 $('count').textContent=done.size===10?'С Новым 2027 годом!':done.size+' / 10 миссий'
 $('pins').replaceChildren()
 function pick(i){
 selected=i
 const [title,,,ids,desc]=zones[i]
 $('zone').textContent=title
 $('detail').textContent=desc[ids.filter(id=>done.has(id)).length]
 $('missions').replaceChildren(...ids.map(id=>{
 const b=document.createElement('button')
 b.textContent=(done.has(id)?'✓ ':'')+(id+1)+'. '+levels[id].title+'  '+rating(id)
 b.classList.toggle('passed',done.has(id))
 b.onclick=()=>choose(id)
 return b
 }))
 Array.from($('pins').children).forEach((el,j)=>{el.classList.toggle('chosen',i===j);el.setAttribute('aria-pressed',String(i===j))})
 }
 zones.forEach(([title,x,y,ids],i)=>{
 const b=document.createElement('button'),n=ids.filter(id=>done.has(id)).length
 b.textContent=title+(n===ids.length?' ✓':' '+n+'/'+ids.length)
 b.classList.toggle('passed',n===ids.length)
 b.style.left=x/6.4+'%';b.style.top=y/3.6+'%'
 b.onclick=()=>pick(i)
 $('pins').append(b)
 })
 const hit=e=>{
  const bounds=$('vista').getBoundingClientRect()
  const x=(e.clientX-bounds.left)*640/bounds.width,y=(e.clientY-bounds.top)*360/bounds.height
  return [[240,173,390,275],[0,200,200,290],[32,86,190,181],[428,189,630,300],[425,70,491,181],[0,303,640,360]].findIndex(([a,b,c,d])=>x>=a&&x<=c&&y>=b&&y<=d)
 }
 $('vista').style.cursor=''
 $('vista').onpointermove=map?e=>{$('vista').style.cursor=hit(e)>=0?'pointer':''}:null
 $('vista').onclick=map?e=>{const i=hit(e);if(i>=0)pick(i)}:null
 pick(zones.findIndex(z=>z[3].includes(last)))
 renderTown(performance.now())
 window.scrollTo(0,0)
}
export function closeTown(){
 mode='';$('town').hidden=true;document.body.classList.remove('inTown');window.scrollTo(0,0)
}
function box(x,y,w,h,col){g.fillStyle=col;g.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h))}
function dot(x,y,d,col){for(let j=-d;j<=d;j++){let w=Math.floor(Math.sqrt(d*d-j*j));box(x-w,y+j,w*2+1,1,col)}}
function glow(x,y,col,s=2){for(let k=3;k>0;k--)box(x-k*s,y-k*s,2*k*s,2*k*s,col+'19');box(x-s/2,y-s/2,s,s,col)}
function pine(x,y,u,lit=false){
 box(x-u,y-5*u,2*u,5*u,'#522f3f')
 for(let j=0;j<4;j++)for(let i=0;i<6;i++){
 let w=(1+i+j*.8)*u,b=y-(23-j*4.4-i*1.25)*u
 box(x-w,b,2*w,2.4*u,'#0e3048');box(x-w,b,w*1.3,1.65*u,lit?'#19726b':'#1f5669')
 if(i===1||i===4){box(x-w,b,w*1.15,.85*u,'#80b3d5');box(x-w,b,w*.74,.5*u,ice)}
 }
}
function festive(x,y,u,t,menu){
 pine(x,y,u,true)
 for(let i=0;i<24;i++){
 let j=Math.floor(i/6),a=i%6-2.5
 if(progress.has(1)||progress.has(0)&&i<12||menu){
 const col=({red,gold:amber,green:mint,blue:'#72d9ff'})[lights[i]]||colors[i%4]
 glow(x+a*(2.5-j*.47)*u,y-(4+j*4.6+Math.abs(a)*.5)*u,col,Math.max(2,u*.6+Math.sin(i+t/350)))
 }}
 if(progress.has(1)||menu){
 let h=y-u*23
 glow(x,h,amber,u);box(x-1,h-8,3,17,'#fff6b8');box(x-6,h-1,13,3,'#fff6b8')}
}
function cabin(x,y,w,h,on,i=0){
 const wall=['#783c50','#335481','#945044','#3b5166'][i%4]
 box(x,y-h,w,h,wall);box(x+w*.7,y-h,w*.3,h,'#101d3c55')
 box(x+w*.7,y-h-w*.38,5,w*.38,'#693546')
 for(let j=0;j<=w/2;j+=2){
 box(x+j-3,y-h-j,w-2*j+6,3,'#213458')
 box(x+j-3,y-h-j,5,3,ice);box(x+w-j-2,y-h-j,5,3,'#82bce7')}
 for(let a=6;a<w-4;a+=11)for(let b=7;b<h-3;b+=13){
 box(x+a-3,y-b-5,7,9,dark);if(on)glow(x+a,y-b-1,amber,5)
 else box(x+a-2,y-b-4,5,6,'#4e7099')
 box(x+a-3,y-b+4,7,1,ice);box(x+a,y-b-4,1,7,'#513545')}
 box(x-2,y,w+4,2,'#83acce')
}
function clock(x,y,t){
 cabin(x-19,y,38,58,true,2)
 for(let i=0;i<20;i++)box(x-i,y-92+i*2,2*i+1,3,'#253858')
 glow(x,y-92,amber,4)
 dot(x,y-36,15,amber);dot(x,y-36,13,dark)
 let a=progress.has(8)?t/1500:-.54
 for(let j=0;j<11;j++)box(x+Math.sin(a)*j,y-36-Math.cos(a)*j,2,2,ice)
 box(x-6,y-36,7,2,amber)
}
function sky(t){
 for(let i=0;i<32;i++)box(0,i*7,640,7,'rgb('+(10+i*1.9)+','+(18+i*2.7)+','+(51+i*3.4)+')')
 for(let i=0;i<184;i++)box(i*317%640,i*i*73%155,i%5?1:2,1,ice)
 for(let i=0;i<320;i++){
 let h=84+19*Math.sin(i/34+t/5000)+14*Math.cos(i/25)
 for(let j=0;j<6;j++)box(i*2,h-j*8,2,8,'rgba(63,235,213,'+(.18-.028*j)+')')}
 dot(541,60,31,'#fff4c719');dot(541,60,24,'#fff4c728');dot(541,60,19,'#fff4cc')
 for(let j=0;j<3;j++)for(let i=0;i<640;i+=3){
 let h=134+j*23+Math.sin(i/28+j)*16+Math.sin(i/63)*24+Math.cos(i/8)*4
 box(i,h,3,100,['#4a6798','#324f7b','#21375b'][j])}
}
function water(t,y){
 box(0,y,640,360-y,'#162f58')
 for(let i=0;i<240;i++)box((i*73+Math.sin(i+t/700)*6)%640,y+i*37%(360-y),3+i%18,1,i%7?'#386293':'#f3b473')
}
function burst(x,y,t,i){
 let f=((t+i*661)%2300)/2300
 if(f>.8)return
 for(let j=0;j<35;j++){
 let a=j*6.28/35,d=Math.sqrt(f)*(j%2?54:39)
 box(x+Math.cos(a)*d,y+Math.sin(a)*d+32*f*f,2,2,colors[i])}
}
function panorama(t){
 sky(t)
 for(let j=0;j<2;j++)for(let i=0;i<19;i++)cabin(i*37-12,199+j*49,34,21+i*37%38,j===1||i%3===0,i)
 clock(403,200,t)
 water(t,249)
 for(let i=0;i<8;i++)pine(335+i*44,254,1.6+i%3)
 box(444,256,154,8,ice);festive(521,259,7.3,t,true)
 for(let i=0;i<20;i++)pine(i*38-18,400,3+i%4)
 pine(630,332,9)
 if(progress.has(9)){burst(391,66,t,1);burst(481,60,t,2)}
 for(let i=0;i<90;i++)box(i*5,0,5,360,'rgba(7,16,40,'+Math.min(.94,1.45-i/60)+')')
}
function atlas(t){
 sky(t)
 box(0,104,640,222,'#88acd5')
 for(let i=0;i<60;i++)pine(i*11,116+i%8,1+i%3*.38)
 for(let i=0;i<88;i++)box(i*71%640,120+i*67%192,15,2,'#adcce5')
 const roads=[[0,195,640,195],[0,295,640,295],[212,105,212,320],[415,120,415,325],[260,139,416,139]]
 for(let [x,y,a,b] of roads){
 box(x-11,y-11,a-x+23,b-y+23,'#c7e4f7');box(x-8,y-8,a-x+17,b-y+17,'#6382a8')}
 for(let j=0;j<3;j++){
 box(12+j*64,269,64,15,progress.has(j+2)?'#647fa1':ice)
 for(let i=0;i<3;i++)pine(17+j*64+19*i,262-i%2*13,1.35+i*.2)
 if(progress.has(j+2)){
 let x=18+j*64+(t/110+j*12)%50
 box(x,270,5,8,colors[j]);box(x,267,5,4,dark);box(x,277,2,3,dark)}
 }
 for(let i=0;i<6;i++)cabin(436+i%3*57,258+Math.floor(i/3)*36,35,22,progress.has(7),i)
 for(let i=0;i<3;i++)cabin(252+49*i,126,37,23,i<progress.size,i)
 for(let i=0;i<2;i++){
 let x=57+i*40
 box(x,104,16,56,'#703947')
 for(let j=0;j<4;j++)box(x,106+j*12,16,4,ice)
 if(progress.has(5+i))for(let j=0;j<6;j++){
 let q=(t/40+j*12)%70
 box(x+q*.5,100-q,8+q/5,8+q/6,'#d7eaff66')}
 }
 for(let i=0;i<3;i++)cabin(49+43*i,172,43,32,progress.has(5),i+1)
 if(progress.has(6))for(let j=0;j<4;j++){
 let x=50+(t/30+j*31)%126;box(x,166,10,9,red);box(x+4,166,2,9,amber)}
 clock(462,178,t)
 for(let i=0;i<3;i++)cabin(504+i*42,168,34,32,progress.has(7),i+2)
 dot(312,253,38,'#7096be');dot(312,253,32,'#d1e7fa')
 festive(312,264,3.2,t,false)
 for(let j=0;j<10;j++){
 let x=16+j*65
 box(x,174,3,14,dark)
 if(j<progress.size)glow(x,173,amber,6)}
 if(progress.has(7)){
 let x=t/19%670-30
 box(x,186,20,7,red);box(x-2,194,26,2,amber);glow(x+20,187,amber,3)}
 water(t,318)
 for(let x=0;x<640;x+=17)box(x,308,3,11,dark)
 box(0,308,640,2,dark)
 if(progress.has(9))for(let i=0;i<4;i++)burst(185+i*102,62,t,i)
}
export function renderTown(t){
 if(mode==='map')atlas(t);else panorama(t)
 for(let i=0;i<118;i++)box((i*69+Math.sin(i+t/1700)*9)%640,(i*83+t/(26+i%37))%360,i%3?1:2,2,'#ffffffaa')
}

// A small maintenance robot in a knitted scarf.
function byte(x,y,t,happy){
 g.save();g.translate(Math.round(x),Math.round(y+Math.sin(t/370)*2))
 box(-20,-2,40,5,'#173552');box(-17,-8,14,9,dark);box(5,-8,14,9,dark)
 dot(0,-22,19,'#405579');dot(0,-24,17,'#90bed7');dot(-3,-27,14,ice)
 for(let j=0;j<2;j++)box(-1,-23+j*7,4,4,dark)
 for(let side of [-1,1]){
 let h=happy&&side===1?10+Math.sin(t/110)*5:0
 for(let j=0;j<10;j++)box(side*(15+j)-2,-28+j*(1-h/5),4,4,'#6282a2')
 dot(side*25,-18-h*2,6,'#ab3046');dot(side*25,-20-h*2,4,red)}
 box(-16,-39,33,8,'#b52e46');box(-16,-39,33,4,red)
 for(let i=0;i<18;i++)box(-12-i,-37+Math.sin(t/180+i/6)*2,2,6,i%7<2?amber:red)
 box(-1,-82,3,14,ice);glow(0,-83,mint,6)
 box(-20,-70,40,32,'#719bbf');box(-17,-73,34,32,ice)
 box(-21,-67,42,23,ice);box(-16,-66,32,21,'#16314a')
 for(let side of [-1,1]){
 box(side*8-2,-61,5,t%3700<150?2:8,mint)
 box(side*12-2,-52,4,2,'#fb8896')}
 box(-3,-50,7,2,mint);if(happy)box(-2,-48,5,2,mint)
 g.restore()
}
const filmContext=$('film').getContext('2d')
export function drawFilm(kind,elapsed,t,done,show){
 const old=g,previous=progress,oldLights=lights
 g=filmContext;progress=done;lights=show.lamps
 const final=kind==='final',opening=kind==='intro',night=opening&&elapsed>1050
 const celebration=final&&elapsed>=3000
 sky(t)
 for(let j=0;j<2;j++)for(let i=0;i<22;i++){
 let on=final?elapsed>3000+Math.abs(i-11)*60:opening?!night||elapsed<1050+i*50:done.has(7)||i%5===0
 cabin(i*32-8,161+j*54,30,22+i*23%30,on,i+j)}
 clock(216,189,t)
 water(t,216)
 for(let j=0;j<30;j++)box(j*22,210,22,6,ice)
 festive(390,217,5,t,celebration||opening&&!night)
 if(night)box(0,0,640,216,'#05153366')
 if(celebration){
 const now=(elapsed-3000)%show.duration
 for(const [ms,x,y,color,size] of show.rockets){
 const age=now-ms
 if(age<0||age>1800)continue
 const col=({red,green:mint,gold:amber,blue:'#72caff'})[color]||ice
 const X=54+x*5.3,Y=137-y*.98
 if(age<260){
 for(let j=0;j<9;j++)box(X,210-(210-Y)*age/260+j*2,2,2,j?amber:ice)
 continue}
 let f=(age-260)/1540
 g.globalAlpha=Math.min(1,(1-f)*2)
 for(let i=0;i<46;i++){
 let a=i*6.283/46,d=(12+size*10)*Math.sqrt(f)*(i%3?1:.64)
 for(let k=0;k<3;k++)box(X+Math.cos(a)*(d-k*2),Y+Math.sin(a)*(d-k*2)+33*f*f,3-k,3-k,k?col:ice)}
 for(let j=0;j<14;j++)box(X+Math.sin(t/200+j)*12,218+j*4,11,2,col)
 g.globalAlpha=1
 }
 let sx=700-(elapsed-3000)/14%800
 box(sx,78,25,7,red);box(sx-3,86,33,2,amber);glow(sx,76,mint,4)
 for(let j=0;j<15;j++)box(sx+27+j*4,80+Math.sin(j+t/320)*4,2,2,amber)
 }
 for(let i=0;i<9;i++)pine(465+i*26,283,1.7+i%4)
 box(0,281,640,19,'#a4c7e4');box(0,281,640,4,ice)
 for(let j=0;j<12;j++){box(j*57,258,5,24,'#593e47');box(j*57,256,7,4,ice)}
 box(0,260,640,4,'#5e3a43');box(0,258,640,2,ice)
 byte(opening?Math.min(101,elapsed/12-30):101,280,t,celebration||kind==='win')
 if(show.letter){
  const x=171+Math.max(0,460-(elapsed-8000)*.62),y=248+Math.sin(t/340)*3
  box(x-21,y-14,43,30,dark)
  box(x-19,y-12,39,26,'#ffecbd')
  for(let i=0;i<20;i++){
   const h=y-12+(show.open?-1:1)*(14-i*.7)
   box(x-i,h,2,2,'#b97653');box(x+i,h,2,2,'#b97653')
  }
  if(show.open){box(x-15,y-20,31,20,ice);for(let i=0;i<3;i++)box(x-11,y-16+i*5,22-i*4,2,'#5478a1')}
  dot(x,y+3,4,red)
 }
 if(final&&!celebration){
 g.font='900 72px monospace';g.textAlign='center';g.fillStyle=amber
 g.fillText(String(3-Math.floor(elapsed/1000)),320,115)}
 for(let j=0;j<110;j++)box(j*79%640,(j*23+t/(24+j%40))%300,1+j%2,2,'#ffffffaa')
 g=old;progress=previous;lights=oldLights
}
