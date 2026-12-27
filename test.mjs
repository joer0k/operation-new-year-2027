import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',args:['--disable-gpu']})
try{
const p=await b.newPage({viewport:{width:1280,height:720}})
p.on('pageerror',e=>{throw e})
p.on('console',m=>{if(m.type()==='error')console.log(m.text())})
await p.addInitScript(()=>{
 window.audioChecks={decoded:[],sources:0}
 window.AudioContext=class extends AudioContext{
 constructor(){super();window.testContext=this}
 async decodeAudioData(data){const b=await super.decodeAudioData(data);audioChecks.decoded.push(b.duration);return b}
 createBufferSource(){audioChecks.sources++;return super.createBufferSource()}
 createDynamicsCompressor(){const node=super.createDynamicsCompressor();window.meter=this.createAnalyser();node.connect(meter);return node}
 }
})
await p.goto(process.env.GAME_URL??'http://127.0.0.1:5173/')
if(process.env.PREVIEW)await p.screenshot({path:'../../work/home.png'})
await p.click('#townSound')
await p.waitForFunction(()=>audioChecks.decoded.length===2&&testContext.state==='running')
await p.waitForFunction(()=>{const a=new Float32Array(meter.fftSize);meter.getFloatTimeDomainData(a);return a.some(x=>Math.abs(x)>.002)})
console.log('Audio ready',await p.evaluate(()=>audioChecks))
await p.click('#musicMute');await p.click('#fxMute')
await p.reload();await p.click('#townSound')
for(const id of ['music','fx']){assert.equal(await p.inputValue('#'+id),'0');await p.click('#'+id+'Mute')}
await p.click('#mixClose')
await p.waitForFunction(()=>audioChecks.decoded.length===2)
await p.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))})
await p.waitForFunction(()=>testContext.state==='suspended')
await p.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))})
await p.waitForFunction(()=>testContext.state==='running')
await p.click('#resume')
await p.waitForSelector('#story[open]')
await p.waitForTimeout(2100)
if(process.env.PREVIEW)await p.screenshot({path:'../../work/intro.png'})
await p.click('text=Что случилось?')
await p.click('text=Что у нас осталось?')
await p.click('text=К работе')
await p.click('#talk')
await p.click('text=Дай подсказку')
await p.keyboard.press('Escape')
await p.click('#toMap')
await p.click('#back')
await p.click('#explore')
await p.locator('#pins button').nth(2).click()
assert.equal(await p.innerText('#zone'),'Фабрика')
await p.locator('#pins button').nth(1).click()
if(process.env.PREVIEW)await p.screenshot({path:'../../work/map.png'})
await p.locator('#missions button').first().click()
assert.equal(await p.innerText('article h2'),'Первый двор')
await p.click('#toMap')
await p.click('#back')
await p.click('#resume')
const snow=`seen=set()
def go(x,y):
    seen.add((x,y))
    while has_snow(): clear_snow()
    for d,b,u,v in [(East,West,x+1,y),(North,South,x,y+1),(West,East,x-1,y),(South,North,x,y-1)]:
        if (u,v) not in seen and can_move(d):
            move(d)
            go(u,v)
            move(b)
go(0,0)`
const zig=`for i in range(get_size()):
    for j in range(get_size()):
        while has_snow():clear_snow()
        if j+1<get_size():move(West if i%2 else East)
    if i+1<get_size():move(North)`
const tests=['rgb','rgbybg'].map(str=>'a='+JSON.stringify([...str].map(c=>({r:'red',g:'gold',b:'blue',y:'green'})[c]))+'\nfor i in range(get_lights_count()):light(i,a[i%len(a)])\nlight_star()')
tests.push(zig,zig,snow,`while has_gift():
    w=get_weight()
    send(1 if w>=1500 else 2 if w%3==0 else 3)`,`a=weights()
p=[x+y for x,y in zip(a,a[1:]) if (x>1500)!=(y>1500)]
report((len(p),max(p,default=0)))`,`g=get_map()
routes=[]
def go(p,c):
    if p[-1]=='F':routes.append((c,p))
    for v,w in g[p[-1]].items():
        if v not in p:go(p+[v],c+w)
go(['A'],0)
for x in min(routes)[1][1:]:travel(x)`,`def clock(t):return t//3600%24,t//60%60,t%60`,`for i,c in enumerate(['red','blue','gold','green','red']):
    for x in [20,80]:firework(x,50,c,i+1)
    wait(.4)`)
await p.click('#vertical')
assert.match(await p.innerText('#vertical'),/Выйти/)
await p.click('#vertical')
await p.click('#vertical')
await p.keyboard.press('Escape')
await p.waitForSelector('#toMap:visible')
await p.click('#toMap');await p.locator('#pins button').nth(1).click();await p.locator('#missions button').first().click()
await p.locator('.cm-content').fill('clear_snow()\nmove(East)')
await p.click('#step');await p.waitForSelector('.lit')
await p.click('#replay');await p.getByText(/Осталось слоёв/).waitFor()
assert.ok(await p.evaluate(()=>audioChecks.sources>=3))
await p.selectOption('#speed','9999')
async function run(s){
await p.locator('.cm-content').fill(s)
await p.click('#run',{timeout:25000})
await p.waitForFunction(()=>/✓|спасён|Лимит|Строка|Проверь|Ошибка|Traceback/.test(document.querySelector('#status').textContent),null,{timeout:25000})
return p.innerText('#status')}
for(let i=0;i<10;i++){
 await p.click('#toMap')
 const zone=[0,0,1,1,1,2,2,3,4,5][i]
 await p.locator('#pins button').nth(zone).click()
 await p.locator('#missions button').nth(i-[0,2,5,7,8,9][zone]).click()
 if(process.env.PREVIEW)await p.locator('main canvas').screenshot({path:'../../work/view'+i+'.png'})
 if(i===4&&process.env.SHOT)await p.locator('main canvas').screenshot({path:process.env.SHOT})
 const t=await run(tests[i]);console.log(i,t);assert.match(t,/★★★/)
 if(i<9)await p.click('#skip')
}
await p.waitForSelector('#greeting:visible')
await p.waitForTimeout(1300)
if(process.env.PREVIEW)await p.screenshot({path:'../../work/salute.png'})
await p.click('text=Открыть письмо')
await p.locator('#story').getByText(/На карту/).click()
await p.click('#back')
await p.click('#ending')
await p.keyboard.press('Escape')
assert.equal(await p.locator('#pins .passed').count(),6)
await p.click('#profile')
assert.equal(await p.innerText('#statsTotal'),'★ 30 / 30')
assert.equal(await p.locator('#badges .earned').count(),9)
if(process.env.PREVIEW)await p.screenshot({path:'../../work/diary.png'})
await p.click('#statsClose')
if(process.env.PREVIEW)await p.screenshot({path:'../../work/final.png'})
await p.locator('#pins button').nth(1).click()
await p.locator('#missions button').first().click()
await p.click('#toMap');await p.locator('#pins button').nth(1).click();await p.locator('#missions button').first().click()
assert.match(await run('bad()'),/NameError/)
assert.match(await run('while True: pass'),/Лимит/)
assert.match(await run(zig),/✓/)
await p.reload();await p.waitForSelector('.cm-content');assert.match(await p.innerText('.cm-content'),/clear_snow/)
assert.match(await p.innerText('#rating'),/★★★/)
await p.selectOption('#speed','9999')
assert.match(await run(zig.replaceAll('get_size()','3')),/★★☆/)
assert.match(await run(zig+'\nclear_snow()'),/★☆☆/)
const prev=await p.evaluate(()=>localStorage.nyStats)
await p.click('#replay')
await p.waitForFunction(()=>document.querySelector('#status').textContent.includes('✓'))
assert.equal(await p.evaluate(()=>localStorage.nyStats),prev)
await p.click('#score')
assert.equal(await p.innerText('#statsTotal'),'★ 30 / 30')
await p.evaluate(()=>localStorage.removeItem('nyStats'))
await p.reload()
assert.match(await p.innerText('#score'),/10\/30/)
console.log('Migration, profile, rewards and replay verified')
}finally{await b.close()}
