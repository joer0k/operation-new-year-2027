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
 if(k==='snow')yard(l,s,t)
 if(k==='tree')square(l,s,t)
 if(k==='clock')tower(s,t)
 if(k==='factory')return workshop(l,s,t)
 if(k==='road')route(l,s,t)
 if(k==='fire')river(s,t)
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
const tau=2*Math.PI
function disc(x,y,d,color){
 for(let j=-d;j<=d;j++){let w=Math.floor(Math.sqrt(d*d-j*j));r(x-w,y+j,2*w+1,1,color)}
}
function ray(x,y,a,d,w,col){
 for(let j=0;j<=d;j++)r(x+Math.sin(a)*j-w/2,y-Math.cos(a)*j-w/2,w,w,col)
}
function gift(x,y,u,i){
 const col=['#c53e55','#198e86','#7661ac','#de7840'][i%4]
 r(x-u,y-u*1.5,u*2,u*1.5,col);r(x-u-1,y-u*1.6,u*2+2,u*.4,col)
 r(x-u*.18,y-u*1.6,u*.36,u*1.6,gold)
 for(let j of [-1,1])r(x+j*u*.36-u*.23,y-u*2,u*.5,u*.42,gold)
}
function festoon(x,y,w,t){
 for(let i=0;i<=w;i+=2){
 let h=y+11*Math.sin(i*Math.PI/w)
 r(x+i,h,3,2,ink)
 if(i%14===0)glow(x+i,h+3,3+Math.sin(t/460+i),Object.values(pal)[i/14%4])
 }
}
function square(l,s,t){
 for(let j=0;j<2;j++)festoon(j*346,94,134,t)
 for(let i=0;i<6;i++)r(100+i*9,250+i*4,280-i*18,5,'#7197c4')
 r(230,213,20,45,'#693b39')
 for(let j=0;j<5;j++){
 const y=30+j*35
 for(let h=0;h<75;h+=3){
 let w=6+j*7+Math.floor(h/5)*(2+j*.8)
 r(240-w,y+h,w*2,7,'#092f40')
 r(240-w,y+h,w*1.5,4,h%9?'#166457':'#207967')
 for(let side of [-1,1]){
 let a=240+side*w
 if(h%18===0){r(a-6,y+h,15,4,'#a2cfdf');r(a-4,y+h-2,11,3,snow)}
 if(h%21===0)r(240+side*w*.67,y+h,3,4,gold)
 }
 }}
 for(let j=0;j<l.target.length/6;j++){
 const w=82-j*11,y=227-j*43
 for(let x=-w;x<=w;x++)r(240+x,y-14*(x/w)**2,2,2,'#081e2f')
 for(let a=0;a<6;a++){
 let i=j*6+a,x=w*(a/2.5-1),h=y-14*(x/w)**2,col=pal[s.bulbs[i]]
 if(col)glow(240+x,h,7+2*Math.sin(i+t/420)+(i===s.lastLamp?5*Math.max(0,1-(t-s.at)/350):0),col)
 disc(240+x,h,9,ink);disc(240+x,h,7,col||'#2c4752')
 txt(i,240+x,h+3,10,col?ink:snow)
 }}
 for(let i=0;i<9;i++)gift(150+i*22,258+i%3*5,7+i%4,i)
 if(s.star){
 glow(240,36,14+2*Math.sin(t/300),gold)
 for(let i=0;i<12;i++){
 let a=i*tau/12,d=((t-s.starTime+i*97)%1200)/25
 r(240+d*Math.cos(a),36+d*Math.sin(a),2,2,gold)
 }}
 txt('★',240,47,32,s.star?'#fffaab':'#b1cce1')
}
function gear(x,y,d,a){
 for(let i=0;i<12;i++)ray(x,y,a+i*tau/12,d+3,5,'#af633c')
 disc(x,y,d,'#e49c53');disc(x,y,d-4,'#503746')
 for(let i=0;i<5;i++)ray(x,y,a+i*tau/5,d-2,3,'#ecad60')
 disc(x,y,4,gold)
}
function tower(s,t){
 const q=s.tick?Math.min(1,Math.max(0,(t-s.at)/s.ms)):0
 for(let x of [126,354])spruce(x,260,5)
 r(173,76,134,190,'#713e48')
 for(let j=0;j<18;j++)for(let i=0;i<6;i++)r(176+21*i+j%2*4,78+j*10,19,8,(i+j)%3?'#884d48':'#a35b4b')
 for(let i=0;i<18;i++){
 let w=4+i*4;r(240-w,12+i*4,w*2,6,'#244267')
 r(240-w,12+i*4,7,5,snow);r(233+w,12+i*4,7,5,snow)}
 glow(240,10,5,gold)
 r(164,78,152,8,'#a56338');r(161,74,158,5,snow)
 for(let x of [178,294]){r(x,88,9,176,'#d08851');r(x+2,88,2,176,gold)}
 const a=240,b=134
 disc(a,b,54,ink);disc(a,b,50,gold);disc(a,b,47,'#153156')
 for(let i=0;i<60;i++){
 const h=i*tau/60
 r(a+43*Math.sin(h),b-43*Math.cos(h),i%5?1:3,i%5?1:3,gold)}
 for(let i=3;i<=12;i+=3)txt(i,a+33*Math.sin(i*tau/12),b-33*Math.cos(i*tau/12)+4,12)
 ray(a,b,-.06*(1-q),21,5,gold);ray(a,b,-.014*(1-q),31,3,snow)
 ray(a,b,(q-1)*tau/12,40,2,pal.red);disc(a,b,4,gold)
 r(189,189,102,72,ink)
 txt(q===1?'00:00:00':'23:59:'+Math.floor(55+5*q),240,206,16,gold)
 gear(218,235,17,q*4);gear(251,233,12,-q*5);gear(277,244,11,q*5)
 for(let i=0;i<4;i++)r(166-5*i,264+i*5,148+i*10,5,i%2?snow:'#6d819d')
 if(q===1)for(let x of [144,336])for(let i=0;i<12;i++){
 let h=(t/6+i*23)%160;r(x+Math.sin(i)*h*.3,252-h,3,4,Object.values(pal)[i%4])}
}
function workshop(l,s,t){
 const q=Math.min(1,Math.max(0,(t-s.at)/s.ms))
 r(0,0,480,300,'#213352')
 for(let i=0;i<16;i++)r(i*30,0,3,300,'#162340')
 for(let x of [55,425]){
 r(x-44,10,88,80,'#8e5944');r(x-40,14,80,72,ink)
 spruce(x,86,2)
 for(let i=0;i<26;i++)r(x-39+i*23%76,15+(i*17+t/50)%69,2,2,snow)
 r(x-2,12,4,75,'#936549');r(x-41,44,82,4,'#936549')
 gear(x+28,76,14,t/1250);gear(x-7,75,17,-t/1600)}
 festoon(105,5,270,t)
 r(130,29,220,53,'#bf804e');r(133,32,214,47,ink)
 txt(l.pairs?'КОНТРОЛЬ ПАР':'ВЕСЫ   •   ГРАММЫ',240,48,11,gold)
 txt(l.pairs?(s.report&&q===1?s.report:'ПАРТИЯ   /   '+l.a.length):l.a[s.idx]??'ГОТОВО',240,70,17,pal.green)
 r(0,144,480,22,ink)
 for(let i=0;i<32;i++){let x=(i*15+t/65)%480;disc(x,155,6,'#50708b');r(x-2,154,4,2,'#a9cadd')}
 r(0,144,480,3,'#abb8c7')
 const offset=s.idx?1-q:0
 l.a.slice(s.idx).forEach((w,i)=>{
 let x=440-44*(i+offset)
 gift(x,144,17,i+s.idx);r(x-18,122,36,14,ink);txt(w,x,133,11)
 })
 if(l.pairs){
 let a=s.report?Math.floor(q*(l.a.length-2)):0,x=440-44*a
 r(x-64,98,84,48,'#45e5ba33');r(x-64,98,84,3,pal.green)
 txt('СОСЕДНИЕ КОРОБКИ',240,202,13,gold)
 txt(l.a[a]+'   +   '+l.a[a+1]+'   =   '+(l.a[a]+l.a[a+1]),240,239,20)
 }else{
 r(418,92,44,52,'#67ffdc26');r(418,103+Math.sin(t/200)*10,44,2,pal.green)
 for(let i=1;i<=3;i++){
 let x=i*144-48
 r(x-54,215,108,58,'#472d3a');r(x-49,220,98,48,'#985335')
 for(let j=0;j<s.boxes[i]-(s.bin===i&&q<1?1:0);j++)gift(x-36+j%4*24,223-Math.floor(j/4)*17,10,j+i)
 r(x-56,214,112,9,'#e4a363');r(x-40,230,80,29,ink);txt(i+'  ×  '+s.boxes[i],x,250,15,gold)
 }
 if(s.bin&&q<1)gift(440+(s.bin*144-488)*q,144+78*q-42*Math.sin(q*Math.PI),14,s.idx-1)
 }
}
function route(l,s,t){
 r(0,0,480,300,'#829dc6')
 for(let i=0;i<34;i++){
 let x=i*93%480,y=i*53%300
 r(x,y,34,4,'#a8c9ea')
 if(x<54||x>435||y>263||y<35)spruce(x,y,1.3)
 }
 for(let i=0;i<60;i++){
 let a=Math.sin(i/9)*12
 r(224+a,i*5,34,6,'#cbf3ff');r(228+a,i*5,26,6,'#467cae');r(232+a+i%7,i*5,12,1,'#93c4e7')
 }
 for(let [a,b,v] of l.roads){
 let [x,y]=pts[a],[u,w]=pts[b]
 for(let j=0;j<=60;j++){
 let h=x+(u-x)*j/60,k=y+(w-y)*j/60
 r(h-6,k-6,13,13,'#445878')}
 for(let j=0;j<60;j+=3)r(x+(u-x)*j/60,y+(w-y)*j/60,3,2,snow)
 }
 for(let [a,b,v] of l.roads){
 let [x,y]=pts[a],[u,w]=pts[b],m=(x+u)/2,h=(y+w)/2
 disc(m,h,11,ink);txt(v,m,h+5,14,gold)}
 for(let [a,[x,y]] of Object.entries(pts)){
 house(x-19,y+10,38,25,a.charCodeAt(0)%3)
 disc(x,y-4,10,ink);txt(a,x,y+1,14,snow)
 if(s.visited?.has(a))glow(x+16,y-20,5,gold)
 }
 let [u,v]=pts[s.from||s.city],[a,b]=pts[s.city],q=Math.min(1,Math.max(0,(t-s.at)/s.ms))
 for(let i=0;i<14&&s.from;i++){
 let f=q-i*.018
 if(f>=0&&q<1)r(u+(a-u)*f,v+(b-v)*f+25-18*Math.sin(f*Math.PI)+Math.sin(i*37)*4,3,2,gold)
 }
 let x=u+(a-u)*q,y=v+(b-v)*q+25-18*Math.sin(q*Math.PI)
 c.save();c.translate(Math.round(x),Math.round(y));c.scale(a<u?-1:1,1)
 r(-14,4,30,2,gold);r(15,1,3,4,gold);r(-12,-7,25,10,'#b82448');r(-15,-11,5,11,'#ed4e54')
 gift(-6,-4,5,1);gift(4,-4,4,2);c.restore()
 if(s.city==='F'&&q===1)gift(a+26,b+9,9,0)
 r(172,273,136,23,ink);txt('ТОПЛИВО  '+s.fuel,240,289,14,gold)
}
function river(s,t){
 for(let j=0;j<15;j++)r(0,j*15,480,15,'rgb('+(9+j*2)+','+(16+j*2)+','+(43+j*4)+')')
 for(let i=0;i<104;i++)r(i*347%480,i*i*7%170,i%3?1:2,1,snow)
 for(let i=0;i<20;i++)house(i*26-14,218,25,18+(i*17)%32,i)
 r(0,217,480,83,'#152c52')
 for(let i=0;i<100;i++)r((i*43+4*Math.sin(t/500+i))%480,218+i*13%82,3+i%15,1,i%4?'#355583':'#c1945e')
 spruce(240,219,3)
 s.lights.forEach((v,i)=>glow(240+((i%6)-2.5)*(8-Math.floor(i/6)),207-13*Math.floor(i/6),3,pal[v]))
 glow(240,144,5,gold)
 for(let [x,y,col,size,start] of s.fires){
 let q=(t-start)/2000,X=50+3.8*x,Y=149-y*1.04
 if(q<0||q>1)continue
 if(q<.18){
 for(let i=0;i<12;i++)r(X,210+(Y-210)*q/.18+i*2,2,2,i<4?snow:gold)
 continue}
 let f=(q-.18)/.82
 c.globalAlpha=Math.min(1,2*(1-f))
 if(f<.1)glow(X,Y,9,pal[col])
 for(let i=0;i<48;i++){
 let a=i*tau/48,d=(9+size*10)*(i%3?1:.6)
 for(let k=0;k<3;k++){
 let u=Math.max(0,f-k*.033),h=d*Math.sqrt(u)
 r(X+h*Math.cos(a),Y+h*Math.sin(a)+38*u*u,3-k,3-k,k===0&&i%4===0?snow:pal[col])
 }}
 for(let j=0;j<14;j++)r(X+Math.sin(j+t/120)*14,220+j*5,7+Math.sin(j)*5,2,pal[col])
 c.globalAlpha=1
 }
 if(s.fires.length){r(113,244,254,31,ink);txt('С НОВЫМ 2027 ГОДОМ!',240,266,19,gold)}
}
