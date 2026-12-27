// Coordinates in the illustrated town's 900 × 600 design space.
const sites=[[445,249,110,142],[182,401,165,104],[177,132,220,145],[712,381,128,124],[658,110,68,158],[501,499,162,72]]
const $=id=>document.getElementById(id)
const view=$('district'), surface=$('atlas'), ctx=surface.getContext('2d')
const art=new Image()
art.alt=''
art.draggable=false
view.prepend(art)
art.src='./severograd.webp'
let scale=1,x=0,y=0,w=0,h=0,min=1,drag,edgeX=0,edgeY=0,last=0
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b))
function bound(v,d){return d>=0?d/2:clamp(v,d,0)}
function place(){
 x=bound(x,w-900*scale);y=bound(y,h-600*scale)
 Array.from($('pins').children).forEach((pin,i)=>{
  const [u,v,a,b]=sites[i],px=u*scale+x,py=v*scale+y
  Object.assign(pin.style,{left:px+'px',top:py+'px',width:Math.max(40,a*scale)+'px',height:Math.max(38,b*scale)+'px'})
  pin.style.setProperty('--label',clamp(px,95,w-95)-px+'px')
  pin.classList.toggle('low',py-b*scale/2<52)
 })
 $('overview').textContent=Math.round(scale/min*100)+'%'
 art.style.transform='translate('+x+'px,'+y+'px) scale('+scale+')'
}
function reset(){
 w=view.clientWidth;h=view.clientHeight
 if(!w||!h)return
 min=Math.min(w/900,h/600)
 scale=Math.min(Math.max(w/900,h/600),w/762,h/520)
 x=(w-900*scale)/2;y=(h-600*scale)/2+12*scale
 surface.width=Math.min(w,1800);surface.height=Math.round(h*surface.width/w)
 place()
}
function zoom(f,u=w/2,v=h/2){
 const next=clamp(scale*f,min,Math.max(min*3,1.8))
 x=u-(u-x)*next/scale;y=v-(v-y)*next/scale;scale=next
 place()
}
function move(dx,dy){x+=dx;y+=dy;place()}
export function dismiss(){
 $('tray').hidden=true
 for(const pin of $('pins').children){pin.classList.remove('chosen');pin.setAttribute('aria-expanded','false')}
}
function stop(){edgeX=edgeY=0}
export function enterMap(){
 stop();drag=null;last=0;dismiss();reset()
}
$('dismiss').onclick=dismiss
$('near').onclick=()=>zoom(1.2)
$('far').onclick=()=>zoom(1/1.2)
$('overview').onclick=()=>zoom(0)
view.onwheel=e=>{
 e.preventDefault();stop()
 const r=view.getBoundingClientRect()
 zoom(Math.exp(-clamp(e.deltaY*(e.deltaMode?18:1),-150,150)*.002),e.clientX-r.left,e.clientY-r.top)
}
view.onpointerdown=e=>{
 if(e.button!==0||!e.isPrimary)return
 stop()
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false}
}
view.onpointermove=e=>{
 const r=view.getBoundingClientRect()
 if(drag){
  if(e.pointerId!==drag.id)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(!drag.moved&&Math.hypot(dx,dy)<5)return
  drag.moved=true;view.setPointerCapture(e.pointerId)
  drag.x=e.clientX;drag.y=e.clientY;move(dx,dy)
 }else if(e.pointerType==='mouse'){
  const speed=(v,n)=>clamp((30-v)/30,0,1)-clamp((v-n+30)/30,0,1)
  edgeX=speed(e.clientX-r.left,w);edgeY=speed(e.clientY-r.top,h)
 }
}
view.onpointerleave=stop
window.addEventListener('blur',()=>{drag=null;stop()})
window.addEventListener('pointerup',e=>{if(e.pointerId===drag?.id)drag=null})
view.onpointercancel=()=>{drag=null;stop()}
view.onclick=e=>{if(!e.target.closest('button'))dismiss()}
window.addEventListener('keydown',e=>{
 if($('town').hidden||!$('town').classList.contains('map')||document.querySelector('dialog[open]')||e.ctrlKey||e.metaKey)return
 const fn={ArrowUp:()=>zoom(1.16),ArrowDown:()=>zoom(1/1.16),ArrowLeft:()=>move(54,0),ArrowRight:()=>move(-54,0),Home:()=>zoom(0)}[e.key]
 if(fn){e.preventDefault();stop();fn()}
})
export function focusSite(i){
 const [u,v]=sites[i]
 if(u*scale+x<60||u*scale+x>w-60||v*scale+y<60||v*scale+y>h-60){
 x=w/2-u*scale;y=h/2-v*scale;place()
 }
}
const palette={red:'#ff4864',gold:'#ffd34f',blue:'#66caff',green:'#56ffc5'}
function bulb(u,v,color,r=2){
 ctx.fillStyle=color+'55';ctx.fillRect(u-2*r,v-2*r,4*r,4*r)
 ctx.fillStyle=color;ctx.fillRect(u-r,v-r,2*r,2*r)
 ctx.fillStyle='#fff9de';ctx.fillRect(u-1,v-1,2,2)
}
export function drawMap(t,done,lights){
 if(w!==view.clientWidth||h!==view.clientHeight)reset()
 if(!w||!h)return
 const step=Math.min(40,t-last)*.47;last=t
 if((edgeX||edgeY)&&!document.querySelector('dialog[open]'))move(step*edgeX,step*edgeY)
 const ratio=surface.width/w
 ctx.setTransform(ratio,0,0,ratio,0,0)
 ctx.clearRect(0,0,w,h)
 ctx.save();ctx.translate(x,y);ctx.scale(scale,scale)
 ctx.beginPath();ctx.rect(0,0,900,600);ctx.clip()
 ctx.fillStyle='rgba(16,26,81,'+(.21-.021*done.size)+')';ctx.fillRect(0,0,900,600)
 if(done.has(0)||done.has(1)){
 let i=0
 for(let row=0;row<4;row++){
 const n=8-row*2
 for(let j=0;j<n;j++){
 const u=j/(n-1)-.5
 bulb(445+u*n*10,284-row*23-36*u*u,palette[lights[i++%lights.length]]||palette.gold,2.4+Math.sin(t/300+i)*.75)
 }}
 bulb(445,178,palette.gold,4)
 ctx.font='25px serif';ctx.fillStyle='#fff295';ctx.fillText('★',434,186)
 }
 for(let i=0;i<3;i++)if(done.has(i+2)){
 const a=t/1450+i*2.1,u=191+47*Math.sin(a),v=419+12*Math.cos(a)
 ctx.fillStyle='#132858';ctx.fillRect(u-2,v-10,5,11)
 ctx.fillStyle=Object.values(palette)[i];ctx.fillRect(u-3,v-8,7,6);ctx.fillRect(u-2,v-14,5,4)
 }
 for(let j=0;j<2;j++)if(done.has(5+j))for(let i=0;i<5;i++){
 const a=(t/36+i*11)%55
 ctx.fillStyle='rgba(245,239,255,'+(.8-a/70)+')';ctx.fillRect(119+j*21+a*.51,55-a,8+a/6,7+a/8)
 }
 if(done.has(7))for(let i=0;i<9;i++)bulb(659+i*14,368+4*Math.sin(i*.8),palette.gold)
 if(done.has(8)){
 ctx.beginPath();ctx.moveTo(657,107);ctx.lineTo(657+10*Math.sin(t/1700),107-10*Math.cos(t/1700));ctx.strokeStyle='#ac2b41';ctx.stroke()
 }
 if(done.has(9))for(let j=0;j<3;j++){
 const a=(t/1700+j/3)%1
 ctx.globalAlpha=1-a*a
 for(let i=0;i<22;i++)bulb(310+j*146+Math.sin(i*2.57)*a*60,461+Math.cos(i*2.57)*a*60+a*a*18,Object.values(palette)[j])
 ctx.globalAlpha=1
 }
 ctx.restore()
 ctx.fillStyle='#fffD'
 for(let i=0;i<115;i++)ctx.fillRect((i*137+Math.sin(t/1300+i)*16)%w,(i*83+t/(19+i%24))%h,2,2)
}
