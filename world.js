const c=document.querySelector('canvas').getContext('2d')
const pal={red:'#ff5964',blue:'#49caff',green:'#50f5ab',gold:'#ffda66'}
const snow='#e1f6ff',ink='#101937',gold=pal.gold
function r(x,y,w,h,col){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h))}
function txt(t,x,y,size=11,col=snow){c.fillStyle=col;c.font='bold '+size+'px monospace';c.textAlign='center';c.fillText(t,x,y)}
const art=new Image()
art.src='./scenes.webp'
// Cache each location on entry. Game logic and sprites use 480 × 300 world units.
const backdrop=document.createElement('canvas')
backdrop.width=c.canvas.width=960
backdrop.height=c.canvas.height=600
c.scale(2,2)
const tiles={delivery:[1,1],tree:[0,0],snow:[1,0],factory:[0,1],road:[1,1],clock:[0,2],fire:[1,2]}
let cached
function background(k){
 if(!art.naturalWidth){r(0,0,480,300,ink);return}
 if(cached!==k){
  const [col,row]=tiles[k],g=backdrop.getContext('2d')
  const crop=k==='clock'?76:k==='tree'?61:3
  g.drawImage(art,col*724+crop,row*362+3,724-2*crop,356,0,0,960,600)
  cached=k
 }
 c.drawImage(backdrop,0,0,480,300)
}
function halo(x,y,d,col){
 const g=c.createRadialGradient(x,y,0,x,y,d)
 g.addColorStop(0,col+'ad');g.addColorStop(.4,col+'44');g.addColorStop(1,col+'00')
 c.fillStyle=g;c.fillRect(x-d,y-d,d*2,d*2)
}
function glow(x,y,d,col){
 halo(x,y,d*2.7,col);r(x-d/2,y-d/2,d,d,col);r(x-d/4,y-d/4,d/2,d/2,'#fffada')
}
function plate(x,y,w,h){
 r(x,y+2,w,h,'#10112899');r(x,y,w,h,'#39243a')
 r(x+1,y+1,w-2,h-2,'#c27b49');r(x+1,y+1,w-2,1,'#ffde8a')
 r(x+3,y+3,w-6,h-6,'#131d39')
 for(const a of [x+4,x+w-6])for(const b of [y+4,y+h-6])r(a,b,2,2,'#ffce79')
}
function smoke(x,y,t){
 for(let i=0;i<8;i++){
 const a=((t/3200+i/8)%1)
 c.globalAlpha=.38*(1-a)
 disc(x+18*a+Math.sin(a*7+t/1100)*5,y-35*a,3+Math.floor(a*6),'#edeaff')
 }
 c.globalAlpha=1
}
const pts={A:[78,145],B:[171,70],C:[171,223],D:[308,70],E:[308,223],F:[401,145]}
export function draw(l,s,t){
 const k=l.k
 background(k)
 if(k==='tree'){smoke(39,42,t);smoke(430,41,t+800)}
 if(k==='clock'){smoke(45,133,t);smoke(421,133,t+800)}
 if(k==='snow')yard(l,s,t)
 if(k==='tree')square(l,s,t)
 if(k==='clock')tower(s,t)
 if(k==='factory')return workshop(l,s,t)
 if(k==='road')route(l,s,t)
 if(k==='delivery')return delivery(l,s,t)
 if(k==='fire')river(s,t)
 for(let i=0;i<75;i++)r((i*71+Math.sin(t/1600+i)*6)%480,(i*89+t/(23+i%4*10))%300,1+i%2,1+i%2,'#ffffffaa')
}

// Snow court. Dimensions are virtual pixels. The board remains fixed during a turn.
// Draw small versions of the plaza fir and chalets from the same artwork.
function spruce(x,y,u){
 if(!art.naturalWidth)return
 c.save();c.translate(x,y);c.scale(u/15,u/12)
 c.beginPath()
 c.moveTo(0,-318)
 for(const [a,b] of [[43, -272],[28,-272],[82,-228],[60,-229],[102,-191],[79,-192],[125,-143],[102,-147],[145,-90],[120,-95],[163,-38],[140,-34],[145,-21],[34,-8],[13,0],[-13,0],[-38,-8],[-142,-21],[-135,-34],[-163,-38],[-120,-95],[-145,-90],[-102,-147],[-125,-143],[-79,-192],[-102,-191],[-60,-229],[-82,-228],[-28,-272],[-43,-272]])c.lineTo(a,b)
 c.closePath();c.clip()
 c.drawImage(art,192,4,340,324,-170,-322,340,324)
 c.restore()
}
function chalet(x,y,a){
 if(!art.naturalWidth)return
 c.save();c.translate(x,y)
 if(a==='B'||a==='F'||a==='D')c.scale(-1,1)
 r(-23,9,47,5,'#27225255')
 const shop=a==='C'||a==='D'||a==='F'
 c.beginPath();c.moveTo(-23,11);c.lineTo(-23,-14);c.lineTo(0,-38);c.lineTo(23,-14);c.lineTo(23,11);c.closePath();c.clip()
 c.drawImage(art,shop?618:0,shop?56:53,shop?102:105,183,-23,-38,46,49)
 c.restore()
}
function yard(l,s,t){
 const n=s.grid.length,z=Math.floor(245/n),left=240-n*z/2,bottom=267
 const q=Math.max(0,Math.min(1,(t-s.at)/s.ms)),f=q*q*(3-2*q)
 let [x,y]=s.pos
 if(s.prev){x+=(s.prev[0]-x)*(1-f);y+=(s.prev[1]-y)*(1-f)}
 for(const x of [65,415])halo(x,142,19+3*Math.sin(t/370+x),'#ffc050')
 plate(left-17,0,z*n+34,291)
 r(left-3,bottom-n*z-3,z*n+6,z*n+6,'#6589bb')
 let leftSnow=0
 s.grid.forEach((row,j)=>row.forEach((v,i)=>{
  const a=left+i*z,b=bottom-(j+1)*z,w=z-1
  if(v!=='#')leftSnow+=+v
  // Offset courses of cut stone under the drift.
  r(a,b,w,w,'#475676')
  const h=Math.floor(w/4)
  for(let m=0;m<4;m++)for(let g=0;g<3;g++){
   let start=(g*2-(m%2))*h,u=Math.max(0,start),end=Math.min(start+2*h,w)
   if(end-u>1){
    r(a+u,b+m*h,end-u-1,h-1,(m+g+i)%3?'#7184a1':'#687894')
    r(a+u,b+m*h,end-u-1,1,'#9babc1')
   }
  }
  let cut=0
  if(s.dig&&i===s.pos[0]&&j===s.pos[1]&&q<.63&&+s.old>0){
   cut=Math.floor(w*Math.max(0,(q-.26)/.37));v=s.old
  }
  if(v!=='0'){
   const size=w-cut,px=a+(s.face==='W'?0:cut)
   r(px,b,size,w,'#8eb6db');r(px,b,size,w-3,v==='1'?'#d7edff':'#c3dff7')
   r(px,b,size,2,'#f9ffff')
   for(let edge=0;edge<size-3;edge+=4){
    const d=1+Math.round(1.5+1.5*Math.sin(i+j*8+edge))
    r(px+edge,b+w-d-2,4,d,'#9cc0e9')
    r(px+edge,b+2,4,d,'#f2fbff')
   }
   for(let d=0;d<6;d++){
    const dx=(d*13+i*11)% (w-7),dy=5+(d*19+j*9)%(w-12)
    if(dx+6<size)r(px+dx,b+dy,4,2,d%2?'#b0d1ee':'#f6fcff')
   }
   if(v==='#')spruce(a+w/2,b+w-3,w/28)
   else if(+v>1&&size>15){r(px+size-14,b+2,12,12,'#386390');txt(v,px+size-8,b+12,11)}
  }
  if(!j)txt(i,a+w/2,282,10)
  if(!i)txt(j,a-9,b+w/2+3,10)
 }))
 txt('ШАГИ '+s.steps+' / '+l.limit,181,14,11,gold)
 txt(s.hit?'ПРЕГРАДА':'СНЕГ  '+leftSnow,305,14,11,s.hit?pal.red:snow)
 const dir=s.face==='W'?-1:1,walk=s.prev&&!s.hit&&q<1
 let X=left+(x+.5)*z,Y=bottom-(y+.5)*z+3
 if(s.hit)X+=Math.sin(q*4*Math.PI)*3
 const u=n===3?2:n===5?1.5:1
 c.save();c.translate(Math.round(X),Math.round(Y));c.scale(dir*u,u)
 r(-9,7,19,3,'#33436566')
 const swing=s.dig?Math.sin(Math.PI*q):0
 const bob=walk?-Math.abs(Math.round(2*Math.sin(q*2*Math.PI))):Math.round(swing*2)
 const stride=walk?Math.round(3*Math.sin(q*Math.PI*2)):0
 for(let foot of [-1,1]){r(foot*3-2+foot*stride,4,4,5,ink);r(foot*3-2+foot*stride,8,5,2,'#39283a')}
 c.translate(0,bob)
 r(-6,-5,12,11,ink);r(-5,-4,10,8,'#bc4a23');r(-4,-4,7,7,'#f68d2c');r(0,-3,1,7,gold)
 r(-6,-12,12,8,ink);r(-5,-10,10,6,'#804442')
 if(s.face!=='N'){
  r(-3,-10,8,6,'#ffc399');r(-1,-9,1,2,ink);r(4,-9,1,2,ink);r(2,-7,2,1,'#db6850')
 }
 r(-6,-14,11,5,'#b42944');r(-4,-16,7,3,'#fa534d');r(-2,-18,3,3,snow)
 r(-7,-12,13,2,'#fff0c7')
 if(!walk&&!s.dig&&s.face!=='N'){
  const breath=t/1700%1
  c.globalAlpha=(1-breath)*.6;disc(6+breath*6,-7-breath*5,1+Math.floor(breath*3),snow);c.globalAlpha=1
 }
 r(-6,-5,12,2,'#2fb7a8');r(-9,-4,5,2,'#0c7777');r(-12,-4+Math.round(Math.sin(t/160)),4,2,'#38d4b8')
 r(-7,-2,3,5,'#ce5825');r(-7,1,3,3,ink)
 const angle=s.dig?.35+2.18*Math.sin(Math.PI*q)*Math.sin((q-.34)*Math.PI):.35
 c.save();c.translate(6,-1);c.rotate(-angle)
 r(-1,-6,2,15,'#703f32');r(-2,-6,5,2,ink);r(-4,6,8,5,'#253356');r(-3,6,6,4,'#9baec0');r(-3,9,6,1,snow);c.restore()
 r(4,-2,4,4,ink)
 if(s.dig&&+s.old>0&&q>.38&&q<1){
  let a=(q-.38)/.62;c.globalAlpha=Math.min(1,4-4*a)
  for(let i=0;i<18;i++){
   let dx=9+a*(5+i%6*4),dy=6-4*a*(1-a)*(10+i%5*4)
   r(dx,dy,1+i%3,2,i%2?'#fff':'#9ec3e6')
  }
 }
 c.restore()
}
const tau=2*Math.PI
function disc(x,y,d,color){
 for(let j=-d;j<=d;j++){let w=Math.floor(Math.sqrt(d*d-j*j));r(x-w,y+j,2*w+1,1,color)}
}
function ray(x,y,a,d,w,col){
 for(let j=0;j<=d;j++)r(x+Math.sin(a)*j-w/2,y-Math.cos(a)*j-w/2,w,w,col)
}
function gift(x,y,u,i){
 const col=['#c53e55','#198e86','#7661ac','#de7840'][i%4]
 r(x-u-1,y-u*1.55,2*u+2,1.55*u+1,'#392039')
 r(x-u,y-u*1.5,u*2,u*1.5,col);r(x+u*.44,y-u*1.4,u*.56,u*1.4,'#200d375e')
 r(x-u,y-u,2*u,2,'#2d173c88')
 r(x-u-1,y-u*1.6,u*2+2,u*.43,col);r(x-u,y-u*1.6,u*2,1,'#ffc399')
 r(x-u*.16,y-u*1.6,u*.32,u*1.6,gold)
 r(x-u*.16,y-u*1.6,1,u*1.6,'#fff5b4')
 for(let j of [-1,1]){
 const a=x+j*u*.36-u*.23
 r(a,y-u*2,u*.5,u*.42,gold);r(a+1,y-u*2+1,u*.25,u*.18,'#c37338')
 }
}
function square(l,s,t){
 for(const x of [50,430])halo(x,164,22+3*Math.sin(t/300+x),'#ffb545')
 for(let j=0;j<l.target.length/6;j++){
 const w=100-j*15,y=226-j*44
 for(let x=-w;x<=w;x++)r(240+x,y-14*(x/w)**2,2,2,'#081e2f')
 for(let a=0;a<6;a++){
 let i=j*6+a;if(i>=l.target.length)break
 let x=w*(a/2.5-1),h=y-14*(x/w)**2,col=pal[s.bulbs[i]]
 if(col)glow(240+x,h,7+2*Math.sin(i+t/420)+(i===s.lastLamp?5*Math.max(0,1-(t-s.at)/350):0),col)
 disc(240+x,h,10,ink);disc(240+x,h,9,col?'#fff5b1':'#a6bfe1');disc(240+x,h,8,col||'#192944')
 r(236+x,h-6,4,1,col?'#fffbd1':'#6584b1')
 txt(i,240+x,h+3,10,col?ink:snow)
 }}
 for(let i=0;i<9;i++)gift(140+i*25,268+i%3*5,7+i%4,i)
 if(s.star){
 glow(240,17,14+2*Math.sin(t/300),gold)
 for(let i=0;i<12;i++){
 let a=i*tau/12,d=((t-s.starTime+i*97)%1200)/25
 r(240+d*Math.cos(a),17+d*Math.sin(a),2,2,gold)
 }}
 txt('★',240,28,30,s.star?'#fffaab':'#b1cce1')
}
function gear(x,y,d,a){
 for(let i=0;i<12;i++)ray(x,y,a+i*tau/12,d+3,5,'#af633c')
 disc(x,y,d,'#e49c53');disc(x,y,d-4,'#503746')
 for(let i=0;i<5;i++)ray(x,y,a+i*tau/5,d-2,3,'#ecad60')
 disc(x,y,4,gold)
}
function tower(s,t){
 const q=s.tick?Math.min(1,Math.max(0,(t-s.at)/s.ms)):0
 const a=240,b=155
 const sec=55+5*q
 halo(a,b,63,q===1?'#ffcd49':'#fff1c1')
 for(let i=0;i<60;i++){
 const h=i*tau/60
 if(i%5)r(a+45*Math.sin(h),b-45*Math.cos(h),1,2,'#855338')
 }
 for(let i=1;i<=12;i++)txt(i,a+33*Math.sin(i*tau/12),b-33*Math.cos(i*tau/12)+4,10,ink)
 ray(a,b,(sec-60)*tau/43200,21,5,ink);ray(a,b,(sec-60)*tau/3600,31,3,'#493149')
 ray(a,b,(sec-60)*tau/60,43,2,'#d42d39');disc(a,b,5,ink);disc(a,b,3,gold)
 plate(177,218,126,28)
 txt(q===1?'00:00:00':'23:59:'+Math.floor(sec),240,238,17,gold)
 if(s.tick)for(const x of [205,240,275])halo(x,271,17+12*q,'#ffb532')
 if(q===1)for(let i=0;i<3;i++){
 const f=(t/2100+i/3)%1
 c.beginPath();c.arc(a,b,54+f*97,0,tau);c.strokeStyle='rgba(255,230,141,'+(.65*(1-f))+')';c.lineWidth=2;c.stroke()
 }
 if(q===1)for(let x of [144,336])for(let i=0;i<12;i++){
 let h=(t/6+i*23)%160;r(x+Math.sin(i)*h*.3,252-h,3,4,Object.values(pal)[i%4])}
}
function workshop(l,s,t){
 const q=Math.min(1,Math.max(0,(t-s.at)/s.ms))
 for(const x of [102,378]){
 for(let i=0;i<23;i++)r(x-24+i*23%48,55+(i*17+t/50)%85,1,2,'#f0fcffbb')
 }
 for(const x of [51,425])halo(x,92,24+Math.sin(t/400)*3,'#ffab3a')
 gear(240,32,22,t/2200)
 for(const x of [198,282])gear(x,34,10,-t/1100)
 plate(150,72,180,51)
 c.save();c.translate(0,42)
 txt(l.pairs?'КОНТРОЛЬ ПАР':'ВЕСЫ   •   ГРАММЫ',240,48,11,gold)
 txt(l.pairs?(s.report&&q===1?s.report:'ПАРТИЯ   /   '+l.a.length):l.a[s.idx]??'ГОТОВО',240,70,17,pal.green)
 c.restore()
 c.save();c.translate(0,39)
 r(0,144,480,22,ink)
 for(let i=0;i<32;i++){let x=(i*15+t/65)%480;disc(x,155,6,'#50708b');r(x-2,154,4,2,'#a9cadd')}
 r(0,144,480,3,'#abb8c7')
 const offset=s.idx?1-q:0
 l.a.slice(s.idx).forEach((w,i)=>{
 let x=440-44*(i+offset)
 gift(x,144,17,i+s.idx);r(x-18,122,36,14,ink);txt(w,x,133,11)
 })
 c.restore()
 if(l.pairs){
 plate(110,213,260,70)
 let a=s.report?Math.floor(q*(l.a.length-2)):0,x=440-44*a
 r(x-64,137,84,48,'#45e5ba33');r(x-64,137,84,3,pal.green)
 txt('СОСЕДНИЕ КОРОБКИ',240,237,13,gold)
 txt(l.a[a]+'   +   '+l.a[a+1]+'   =   '+(l.a[a]+l.a[a+1]),240,264,20)
 }else{
 r(418,131,44,52,'#67ffdc26');r(418,142+Math.sin(t/200)*10,44,2,pal.green)
 for(let i=1;i<=3;i++){
 let x=i*144-48
 r(x-54,223,108,60,'#36182a');r(x-51,225,102,55,'#935130')
 for(let p=0;p<9;p++){r(x-50+p*11,225,1,54,'#532833');r(x-49+p*11,225,1,54,'#e79355')}
 for(const h of [232,271])r(x-52,h,104,4,'#3f3040')
 for(let j=0;j<s.boxes[i]-(s.bin===i&&q<1?1:0);j++)gift(x-36+j%4*24,231-Math.floor(j/4)*12,10,j+i)
 r(x-56,222,112,8,'#e4a363');plate(x-40,236,80,31);txt(i+'  ×  '+s.boxes[i],x,257,15,gold)
 }
 if(s.bin&&q<1)gift(440+(s.bin*144-488)*q,183+44*q-48*Math.sin(q*Math.PI),14,s.idx-1)
 }
}
function route(l,s,t){
 for(let i=0;i<24;i++){
 const y=(i*17+t/60)%300
 r(238+Math.sin(y*.052)*6+Math.sin(i)*4,y,4,1,'#c7ffff99')
 }
 for(const [a,b] of l.roads){
 const [x,y]=pts[a],[u,v]=pts[b]
 c.beginPath();c.moveTo(x,y);c.lineTo(u,v)
 for(const [width,col] of [[15,'#fff5ff'],[12,'#515277'],[9,'#817899']]){
 c.lineWidth=width;c.strokeStyle=col;c.stroke()
 }
 for(let j=0;j<20;j++)r(x+(u-x)*j/20,y+(v-y)*j/20,3,2,snow)
 }
 for(const y of [70,223]){
 r(214,y-9,52,19,'#432f46')
 for(let j=0;j<10;j++)r(215+j*5,y-7,4,15,j%2?'#c88050':'#a95f47')
 for(const v of [-10,8])r(214,y+v,52,2,snow)
 }
 for(let [a,b,v] of l.roads){
 let [x,y]=pts[a],[u,w]=pts[b],m=(x+u)/2,h=(y+w)/2
 disc(m,h,11,ink);txt(v,m,h+5,14,gold)}
 for(let [a,[x,y]] of Object.entries(pts)){
 chalet(x,y,a)
 disc(x,y-4,11,s.visited?.has(a)?gold:snow);disc(x,y-4,10,ink);txt(a,x,y+1,14,snow)
 if(s.visited?.has(a))glow(x+16,y-20,5,gold)
 }
 sleigh(s,t,pts)
 plate(167,269,146,28);txt('ТОПЛИВО  '+s.fuel,240,288,14,gold)
}
// Fill the two banks in delivery order, leaving the last plot for a fir.
function delivery(l,s,t){
 const list=s.addresses,n=list.length,last=s.invalid||list.at(-1)
 const q=Math.min(1,(t-s.at)/s.ms)
 plate(24,7,432,36)
 txt('ДОСТАВЛЕНО  '+n,108,30,13,pal.green)
 txt(last?'№ '+last+'  →  '+last.toString(3)+'₃':'ДОМА  '+l.low+' – '+l.high,318,30,15,s.invalid?pal.red:gold)
 for(let i=0;i<70;i++){
 const j=i%10,x=36+j*42+(j>=5?30:0),y=63+Math.floor(i/10)*32
 if(i===69){spruce(x,y+9,1.15);continue}
 const lit=i<n,active=i===n-1&&!s.invalid
 c.save();c.translate(x,y)
 if(active)c.translate(0,-3*Math.sin(q*Math.PI))
 c.scale(.67,.47)
 chalet(0,0,'ABCDEF'[i%6])
 if(!lit){
  c.fillStyle='#192659bd';c.beginPath();c.moveTo(-23,11);c.lineTo(-23,-14);c.lineTo(0,-38);c.lineTo(23,-14);c.lineTo(23,11);c.fill()
 }
 c.restore()
 if(lit){
 halo(x,y-4,active?19+7*(1-q):10,'#ffc554')
 r(x-13,y+4,26,12,active?gold:ink)
 txt(list[i],x,y+14,11,active?ink:snow)
 if(active)gift(x+12,y+4-18*(1-q),5,i)
 }
 }
 plate(99,273,282,26)
 if(last){
 const ternary=last.toString(3)
 txt('ДВОЕК   '+(ternary.split('2').length-1)+' / '+l.twos,240,291,14,s.invalid?pal.red:pal.green)
 }else txt('НАЙДИ ДОМА С 4 ДВОЙКАМИ',240,291,12,gold)
}
function sleigh(s,t,pts){
 let [u,v]=pts[s.from||s.city],[a,b]=pts[s.city],q=Math.min(1,Math.max(0,(t-s.at)/s.ms))
 for(let i=0;i<14&&s.from;i++){
 let f=q-i*.018
 if(f>=0&&q<1)r(u+(a-u)*f,v+(b-v)*f+25-18*Math.sin(f*Math.PI)+Math.sin(i*37)*4,3,2,gold)
 }
 let x=u+(a-u)*q,y=v+(b-v)*q+25-18*Math.sin(q*Math.PI)
 r(x-13,y+8,26,3,'#34396955')
 c.save();c.translate(Math.round(x),Math.round(y+Math.sin(t/180)));c.scale(a<u?-1:1,1)
 c.rotate(-.16*Math.sin(q*tau))
 r(-13,0,26,2,ink);r(-12,1,3,4,'#592640');r(10,1,3,4,'#592640')
 r(-14,4,30,2,gold);r(15,1,3,4,gold);r(-12,-7,25,10,'#b82448');r(-15,-11,5,11,'#ed4e54')
 gift(-6,-4,5,1);gift(4,-4,4,2);c.restore()
 if(s.city==='F'&&q===1)gift(a+26,b+9,9,0)
}
function river(s,t){
 for(let i=0;i<95;i++){
 const x=i*347%480,y=i*i*7%170
 r(x,y,i%7?1:2,1,Math.sin(i+t/510)>.75?snow:'#8daaff77')
 }
 for(let i=0;i<110;i++)r((i*43+4*Math.sin(t/500+i))%480,234+i*13%65,2+i%10,1,i%4?'#5572df88':'#ffb964a8')
 for(const x of [27,451])halo(x,251,18+3*Math.sin(t/320+x),'#ffb134')
 if(s.lights.length){
 spruce(240,231,2.7)
 s.lights.forEach((v,i)=>{if(pal[v])glow(240+((i%6)-2.5)*(7-Math.floor(i/6)),222-12*Math.floor(i/6),2,pal[v])})
 glow(240,163,4,gold)
 }
 for(let [x,y,col,size,start] of s.fires){
 let q=(t-start)/2000,X=50+3.8*x,Y=149-y*1.04
 if(q<0||q>1)continue
 if(q<.18){
 for(let i=0;i<12;i++)r(X,229+(Y-229)*q/.18+i*2,2,2,i<4?snow:gold)
 continue}
 let f=(q-.18)/.82
 c.globalAlpha=Math.min(1,2*(1-f))
 halo(X,Y,12+size*10,pal[col])
 if(f<.1)glow(X,Y,9,pal[col])
 for(let i=0;i<48;i++){
 let a=i*tau/48,d=(9+size*10)*(i%3?1:.6)
 for(let k=0;k<3;k++){
 let u=Math.max(0,f-k*.033),h=d*Math.sqrt(u)
 r(X+h*Math.cos(a),Y+h*Math.sin(a)+38*u*u,3-k,3-k,k===0&&i%4===0?snow:pal[col])
 }}
 for(let j=0;j<15;j++)r(X+Math.sin(j+t/120)*14,234+j*4,7+Math.sin(j)*5,2,pal[col])
 c.globalAlpha=1
 }
 if(s.fires.length){plate(113,249,254,35);txt('С НОВЫМ 2027 ГОДОМ!',240,272,17,gold)}
}
