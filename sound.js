// One audio graph for the whole game. Audio starts only after a gesture.
const $=id=>document.getElementById(id)
let ctx,music,fx,snow,noise,theme,place='town',last=-1,previous
const active=new Set()
const prefs={music:58,fx:65,...JSON.parse(localStorage.nyMix||'{}')}
const clamp=v=>Math.max(0,Math.min(100,v))/100
function mix(){
 if(!ctx)return
 const factor=place==='final'?1.55:place==='town'?1.24:place==='talk'?.6:.8
 music.gain.setTargetAtTime(clamp(prefs.music)*factor,ctx.currentTime,.12)
 fx.gain.setTargetAtTime(clamp(prefs.fx),ctx.currentTime,.016)
}
async function load(file){
 const r=await fetch('./audio/'+file+'.mp3')
 if(!r.ok)throw Error('audio '+r.status)
 return ctx.decodeAudioData(await r.arrayBuffer())
}
function unlock(){
 if(!window.AudioContext||document.hidden)return
 if(!ctx){
 ctx=new AudioContext()
 const bus=ctx.createDynamicsCompressor()
 bus.threshold.value=-12;bus.ratio.value=5;bus.connect(ctx.destination)
 music=ctx.createGain();fx=ctx.createGain()
 music.connect(bus);fx.connect(bus);mix()
 noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
 const samples=noise.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
 load('winter').then(buf=>snow=buf).catch(()=>console.warn('Зимние эффекты недоступны'))
 load('night').then(buf=>{
 theme=ctx.createBufferSource();theme.buffer=buf;theme.loop=true
 theme.connect(music);theme.start()
 }).catch(()=>{$('mixInfo').textContent='Музыка не загрузилась. Обнови страницу.'})
 }
 if(ctx.state==='suspended')ctx.resume().catch(()=>{})
}
document.addEventListener('pointerdown',unlock,true)
document.addEventListener('keydown',unlock,true)
document.addEventListener('visibilitychange',()=>{
 if(!ctx)return
 if(document.hidden)ctx.suspend().catch(()=>{})
 else unlock()
})
const panel=$('mixer')
for(const key of ['music','fx']){
 const slider=$(key),value=$(key+'Value'),button=$(key+'Mute')
 let restore=prefs[key]||60
 function update(){
 slider.value=prefs[key];value.textContent=prefs[key]+'%'
 button.textContent=prefs[key]?'Выкл.':'Вкл.'
 button.setAttribute('aria-pressed',String(!prefs[key]))
 mix()
 }
 function set(v){
 if(v)restore=v
 prefs[key]=v;localStorage.nyMix=JSON.stringify(prefs);update()
 }
 slider.oninput=()=>set(+slider.value)
 button.onclick=()=>{set(prefs[key]?0:restore);if(key==='fx')cue('byte')}
 slider.onchange=()=>{if(key==='fx')cue('byte')}
 update()
}
document.querySelectorAll('[data-mix]').forEach(b=>b.onclick=()=>panel.showModal())
panel.onkeydown=e=>e.stopPropagation()
$('mixClose').onclick=()=>panel.close()
document.addEventListener('click',e=>{
 if(e.target.closest('button:not([data-mix])')&&!panel.open)cue('click')
},true)
export function quiet(){
 if(!ctx)return
 for(const n of active){try{n.stop()}catch{}}
 active.clear();last=-1
}
export function locationSound(name){
 place=name;quiet();mix()
}
export function sceneSound(type){
 if(!previous)previous=place
 locationSound(type==='final'?'final':'talk')
 if(type==='win')cue('win');else if(type!=='final')cue('byte')
}
$('story').addEventListener('close',()=>{
 if(previous&&['talk','final'].includes(place))locationSound(previous)
 previous=null
})
function voice(src,delay,length,volume,offset=0,filter=null){
 if(active.size>64)return
 const gain=ctx.createGain(),a=gain.gain,t=ctx.currentTime+delay
 a.setValueAtTime(0,t);a.linearRampToValueAtTime(volume,t+.009)
 a.exponentialRampToValueAtTime(.00005,t+length)
 if(filter)src.connect(filter).connect(gain);else src.connect(gain)
 gain.connect(fx);active.add(src);src.onended=()=>active.delete(src)
 if(src.buffer)src.start(t,offset);else src.start(t)
 src.stop(t+length+.01)
}
function ping(freq,dur,vol,delay=0,end=freq){
 const src=ctx.createOscillator(),t=ctx.currentTime+delay
 src.frequency.setValueAtTime(freq,t);src.frequency.exponentialRampToValueAtTime(end,t+dur)
 voice(src,delay,dur,vol)
}
function rustle(freq,dur,vol,delay=0){
 const src=ctx.createBufferSource(),bp=ctx.createBiquadFilter()
 src.buffer=noise;bp.type='bandpass';bp.frequency.value=freq;bp.Q.value=.75
 voice(src,delay,dur,vol,Math.random()*.38,bp)
}
function bell(freq,dur,vol,delay=0){
 for(const [ratio,gain] of [[1,1],[2.013,.29],[3.86,.13]])ping(freq*ratio,dur,vol*gain,delay)
}
function crunch(dig){
 if(snow){
 const src=ctx.createBufferSource();src.buffer=snow
 src.playbackRate.value=.94+Math.random()*.14
 const t=ctx.currentTime,d=dig?.58:.31,g=ctx.createGain()
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(dig?.65:2.4,t+.03)
 g.gain.setTargetAtTime(0,t+d-.09,.024);src.connect(g).connect(fx)
 active.add(src);src.onended=()=>active.delete(src)
 src.start(t,dig?1.46:.12,d)
 }
 rustle(dig?2450:900,dig?.54:.22,.065)
}
export function cue(name,arg=0){
 if(!ctx||document.hidden||!prefs.fx)return
 switch(name){
 case 'click':ping(560,.07,.025,0,320);break
 case 'byte':ping(670,.14,.05,0,1200);ping(1020,.14,.035,.1,900);break
 case 'step':crunch(false);break
 case 'dig':crunch(true);rustle(1100,.23,.09,.19);break
 case 'hit':ping(185,.22,.11,0,76);rustle(380,.14,.12);break
 case 'lamp':bell(1060+arg%4*112,.43,.042);break
 case 'star':bell(1320,1.3,.056);bell(2010,1,.04,.12);break
 case 'box':rustle(650,.35,.105);ping(390,.14,.055,.1,110);rustle(340,.27,.15,.38);break
 case 'scan':for(let i=0;i<9;i++)ping(1300,.09,.031,.18*i,940);break
 case 'sleigh':for(let j=0;j<4;j++)bell(1810+Math.random()*260,.34,.031,j*.18);rustle(870,.9,.085);break
 case 'tick':ping(770,.102,.069,0,230);rustle(3800,.085,.064);break
 case 'clock':for(let j=0;j<5;j++)ping(680,.13,.06,.42*j,192);bell(353,1.55,.09,2);break
 case 'midnight':bell(322,3,.115);bell(481,2.4,.065,.09);break
 case 'fire':{
 const delay=arg||.32
 ping(550,delay+.04,.033,0,1840)
 ping(124,.85,.155,delay,38);rustle(135,1.24,.42,delay)
 for(let i=0;i<10;i++)rustle(1800+Math.random()*2600,.17,.052,delay+.06+Math.random()*.57)
 break}
 case 'win':bell(810,.7,.061);bell(1624,.95,.038,.09);break
 case 'paper':rustle(3200,.34,.1);rustle(2500,.27,.08,.14);break
 }
}
export function actionSound(e,speed){
 if(!ctx||speed>4||e.log||e.delay)return
 if(ctx.currentTime-last<.108&&!e.star)return
 last=ctx.currentTime
 if(e.fire)cue('fire')
 else if(e.bulb)cue('lamp',e.bulb[0])
 else cue(e.star?'star':e.pos?e.hit?'hit':'step':e.dig?'dig':e.box?'box':e.report?'scan':e.address?(e.invalid?'hit':e.address%5===0?'sleigh':''):e.city?'sleigh':e.tick?'clock':'')
}
