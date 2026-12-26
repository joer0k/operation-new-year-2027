const c=document.querySelector('canvas').getContext('2d')
const pal={red:'#ff5964',blue:'#49caff',green:'#50f5ab',gold:'#ffda66'}
const snow='#e1f6ff',ink='#101937',gold=pal.gold
function r(x,y,w,h,col){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h))}
function txt(t,x,y,size=11,col=snow){c.fillStyle=col;c.font='bold '+size+'px monospace';c.textAlign='center';c.fillText(t,x,y)}
function glow(x,y,s,col){for(let i=3;i;i--)r(x-i*s,y-i*s,i*s*2,i*s*2,col+'18');r(x-s/2,y-s/2,s,s,col)}
function pine(x,y,s){
 r(x-s,y-6*s,2*s,6*s,'#703d36')
 for(let j=0;j<3;j++)for(let i=0;i<6;i++){
 let w=(i+1+j)*s,h=y-(20-j*5-i*1.6)*s
 r(x-w,h,w*2,3*s,'#092c40');r(x-w,h,w*2,1.8*s,i<2?'#8dc6df':i%2?'#10635e':'#184958')
 if(i===3||i===5)r(x-w,h,w*.65,s,'#addaf2')
 }
}
function house(x,y,w,h,i){
 r(x,y-h,w,h,['#38496d','#783f52','#395776'][i%3])
 r(x+w-14,y-h-23,7,23,'#653748')
 for(let j=0;j<10;j++){let a=j*w/20;r(x+a-3,y-h-j*2,w-2*a+6,3,'#213253');r(x+a-4,y-h-j*2-3,6,4,snow);r(x+w-a-2,y-h-j*2-3,6,4,snow)}
 for(let a=6;a<w-7;a+=14)for(let b=10;b<h-4;b+=19){
 r(x+a-2,y-b-6,10,12,ink);glow(x+a+3,y-b,6,(a+b+i)%5?'#ffbf63':'#57739d')
 r(x+a+3,y-b-4,1,9,'#744750');r(x+a-2,y-b+5,11,2,snow)}
}
function person(x,y,dig,walk){
 const rows=['   rr   ','  rrrr  ',' rrrrrr ',' wwwwww ',' bpppb  ',' bpppb  ','  rrrrr ',' byyybr ',' byyybr ','  b  b  ']
 rows.forEach((s,j)=>[...s].forEach((a,i)=>{if(a!=' ')r(x+i*2-8,y+j*2-17+(j===9&&walk&&i<4?-2:0),2,2,({r:'#ee454a',w:snow,b:ink,p:'#ffbd88',y:'#ffb032'})[a])}))
 r(x+7,y-7,2,dig?12:7,'#ad5934');r(x+5,y+(dig?4:-2),7,4,'#598199')
 if(dig)for(let j=0;j<6;j++)r(x+11+j*2,y-5+j*j%7,2,2,'white')
}
const pts={A:[78,145],B:[171,70],C:[171,223],D:[308,70],E:[308,223],F:[401,145]}
export function draw(l,s,t){
 for(let j=0;j<12;j++)r(0,j*20,480,20,'rgb('+(15+j*3)+','+(23+j*5)+','+(57+j*7)+')')
 for(let i=0;i<80;i++)r(i*347%480,i*i*7%170,i%3?1:2,1,snow)
 glow(410,40,12,gold);r(400,30,20,20,'#fff5cd');r(403,27,14,26,'#fff5cd')
 for(let i=0;i<14;i++)r(i*38,140-i*31%53,42,110,'#24365b')
 r(0,211,480,90,'#91b5dc')
 for(let i=0;i<9;i++)house(i*58-20,216+i%2*8,50,43+i*31%50,i)
 for(let i=0;i<9;i++)r(i*67%456,230+i*23%67,48,3,'#b5daf2')
 for(let x of [44,434]){
 pine(x-22,252,4);pine(x+17,272,3)
 r(x,177,4,91,ink);r(x-6,166,16,24,ink);glow(x+2,178,10,gold);r(x-9,164,22,4,snow)
 }
 const k=l.k
 if(k==='tree'||k==='clock'){
 pine(240,263,11)
 if(k==='tree'){
 l.target.forEach((_,i)=>{
 let j=Math.floor(i/6),a=i%6,w=73-j*13,x=240-w+2*w*a/5,y=220-j*42-Math.abs(a-2.5)*5
 r(x-6,y-6,13,13,ink);if(s.bulbs[i])glow(x,y,10,pal[s.bulbs[i]])
 txt(i,x,y+3,9,s.bulbs[i]?ink:snow)})
 glow(240,43,12,s.star?gold:'#728499');txt('★',240,51,24,s.star?'#fffabc':snow)
 }else{
 house(182,262,116,188,1);r(193,93,94,94,ink)
 for(let i=0;i<12;i++)r(238+39*Math.cos(i*.524),138+39*Math.sin(i*.524),4,4,gold)
 r(239,110,3,32,snow);r(240,139,s.tick?3:24,3,gold);r(194,199,92,23,ink);txt(s.tick?'00:00:00':'23:59:55',240,215,16,gold)}
 person(140,257,false,true)
 }
 if(k==='snow')yard(l,s,t)
 if(k==='factory'){
 r(58,70,364,182,'#172541');r(58,70,364,5,snow)
 r(62,133,355,13,'#586e86')
 for(let i=0;i<29;i++)r(63+(i*12+t/70)%349,136,6,7,ink)
 l.a.slice(s.idx,s.idx+7).forEach((v,i)=>{
 let x=370-i*47+47*Math.min(0,(t-s.at)/s.ms-1)*(s.idx?1:0)
 r(x-19,102,38,30,i%2?'#ac3851':'#167267');r(x-2,102,4,30,gold);r(x-19,110,38,13,ink);txt(v,x,120)})
 for(let i=1;i<=3;i++){let x=i*94+52;r(x-36,183,72,48,'#995231');r(x-38,182,76,6,gold);txt(i+' / '+s.boxes[i],x,213,14)}
 if(s.bin&&t-s.at<s.ms){let q=(t-s.at)/s.ms,x=370+(s.bin*94+52-370)*q
 r(x-10,122+60*q,20,16,'#ea4466');r(x-2,122+60*q,4,16,gold)}
 txt(l.pairs?'АНАЛИЗ ПАРТИЙ':'СКАНЕР  →  '+(l.a[s.idx]??'ГОТОВО'),240,92,12,gold)
 }
 if(k==='road'){
 r(48,24,384,246,'#11213cf5')
 for(let [a,b,v] of l.roads){
 let [x,y]=pts[a],[u,w]=pts[b]
 for(let j=0;j<40;j++)r(x+(u-x)*j/40,y+(w-y)*j/40,4,4,'#608bb3')
 let m=(x+u)/2,h=(y+w)/2;r(m-9,h-9,18,18,ink);txt(v,m,h+5,14,gold)}
 for(let [a,[x,y]] of Object.entries(pts)){house(x-16,y+12,32,21,1);txt(a,x,y+4,14);if(s.city===a)glow(x,y+21,9,gold)}
 let [u,v]=pts[s.from||s.city],[a,b]=pts[s.city],f=Math.min(1,(t-s.at)/s.ms)
 let x=u+(a-u)*f,y=v+(b-v)*f+25
 r(x-10,y-7,18,8,'#da3443');r(x-12,y+2,25,2,gold);r(x+9,y-3,4,5,gold);r(x-8,y-12,7,6,'#82e5a1')
 txt('ТОПЛИВО  '+s.fuel,240,155,13,gold)
 }
 if(k==='fire'){
 for(let [x,y,col,size,start] of s.fires){
 let q=(t-start)/1500;if(q>1)continue
 for(let i=0;i<54;i++){let h=size*18*Math.sqrt(q)*(i%3+2)/4;r(26+4.25*x+h*Math.cos(i*2.4),165-y*1.3+h*Math.sin(i*2.4)+35*q*q,3-2*q,3-2*q,pal[col])}}
 if(s.fires.length)txt('С НОВЫМ 2027 ГОДОМ!',240,262,19,ink)
 }
 for(let i=0;i<75;i++)r((i*71+Math.sin(t/1600+i)*6)%480,(i*89+t/(23+i%4*10))%300,1+i%2,1+i%2,'#ffffffaa')
}

// Snow court. Dimensions are virtual pixels. The board remains fixed during a turn.
function spruce(x,y,u){
 r(x-2*u,y-7*u,4*u,7*u,'#553648')
 for(let j=0;j<3;j++){
  const h=y-(11+j*7)*u
  for(let i=0;i<6;i++){
   const w=(2+i*1.6)*(1-j*.12)*u,b=h+1.6*i*u
   r(x-w,b,2*w,3*u,'#0c3045')
   r(x-w,b,1.3*w,2*u,'#19615e')
   r(x-w,b,2*w,u,'#709fd0')
   r(x-w,b,w*1.07,u,'#d7f6ff')
   if(i%2)r(x+w*.33,b,w*.3,1.6*u,'#b1d5f3')
  }
 }
}
function yard(l,s,t){
 const n=s.grid.length,z=Math.floor(245/n),left=240-n*z/2,bottom=267
 const q=Math.max(0,Math.min(1,(t-s.at)/s.ms)),f=q*q*(3-2*q)
 let [x,y]=s.pos
 if(s.prev){x+=(s.prev[0]-x)*(1-f);y+=(s.prev[1]-y)*(1-f)}
 for(const side of [0,1]){
  const a=side?378:0
  r(a,212,102,88,'#accce9')
  for(let j=0;j<3;j++)spruce(a+j*37,152+j*8,2+j*.45)
  house(a+12,212,74,56,side+1)
  for(let i=0;i<6;i++){
   let k=(t/700+i)%6
   r(a+75+Math.sin(k)*4,133-k*6,5+k,4+k,'#dddfff54')
  }
  for(let i=0;i<12;i++){
   let b=a+11+i*7,h=151+Math.sin(i*.29)*7
   r(b,h,7,1,ink);glow(b,h+2,2,[pal.red,gold,pal.green][i%3])
  }
  r(a,230,102,13,'#442d3a')
  for(let i=0;i<9;i++){
   let b=a+i*12;r(b,226,9,23,'#834e43');r(b,226,3,22,'#ac7060');r(b-1,224,11,4,snow)
  }
  spruce(side?460:20,291,3.8)
  const lamp=side?398:82
  r(lamp-3,193,6,78,ink);r(lamp-7,265,14,7,ink)
  r(lamp-8,179,16,24,ink);glow(lamp,191,11,gold)
  r(lamp-1,180,2,21,'#784234');r(lamp-11,177,22,4,ink);r(lamp-9,174,18,3,snow)
  for(let j=1;j<=4;j++)r(lamp-j*6,269-j*2,j*12,j*4,'#ffcb6333')
 }
 r(left-15,0,z*n+30,300,'#10213b')
 r(left-4,bottom-n*z-4,z*n+8,z*n+8,'#527597')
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
 r(-6,-5,12,2,'#2fb7a8');r(-9,-4,5,2,'#0c7777');r(-12,-4+Math.round(Math.sin(t/160)),4,2,'#38d4b8')
 r(-7,-2,3,5,'#ce5825');r(-7,1,3,3,ink)
 const angle=s.dig?.35+2.18*Math.sin(Math.PI*q)*Math.sin((q-.34)*Math.PI):.35
 c.save();c.translate(6,-1);c.rotate(-angle)
 r(-1,-6,2,15,'#703f32');r(-2,-6,5,2,ink);r(-4,6,8,5,'#253356');r(-3,6,6,4,'#9baec0');r(-3,9,6,1,snow);c.restore()
 r(4,-2,4,4,ink)
 if(s.dig&&+s.old>0&&q>.38){
  let a=(q-.38)/.62
  for(let i=0;i<18;i++){
   let dx=9+a*(5+i%6*4),dy=6-4*a*(1-a)*(10+i%5*4)
   r(dx,dy,1+i%3,2,i%2?'#fff':'#9ec3e6')
  }
 }
 c.restore()
}
