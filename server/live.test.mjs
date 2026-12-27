import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const root='https://joer0k.github.io/severograd-2027/'
const host='https://severograd-class.ryabokon-niki08.workers.dev'
const token=readFileSync('../Teacher-key.txt','utf8').trim()
const browser=await chromium.launch({channel:'chrome'})
const api=(op,body,auth=true)=>fetch(host+'/'+op,{method:'POST',headers:{'Content-Type':'application/json',...(auth?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)})
let id=null
try{
const t=await browser.newPage(),s=await browser.newPage()
for(const p of [t,s]){
 p.setDefaultTimeout(16000)
 p.on('pageerror',e=>console.log('Page error',e.message.slice(0,120)))
 if(process.env.STAGE)await p.route(root+'**',route=>{
 const file=new URL(route.request().url()).pathname.slice(new URL(root).pathname.length)
 return route.fulfill({path:'dist/'+(file||'index.html')})
 })
}
await t.goto(root+'#teacher')
await t.selectOption('#template','tree')
await t.fill('#lessonName','QA · Гирлянда')
const opened=t.context().waitForEvent('page',{timeout:10000})
await t.click('#startOnline')
const desk=await opened
desk.setDefaultTimeout(15000)
await desk.waitForURL(host+'/**')
assert.equal(new URL(desk.url()).origin,host)
await desk.waitForSelector('#key')
await desk.evaluate(key=>{document.getElementById('key').value=key},token)
await desk.click('#enter')
await desk.click('#create')
await desk.waitForFunction(()=>document.getElementById('link').value.includes('#live=')&&document.querySelector('#lessons').selectedOptions[0].textContent.startsWith('QA · Гирлянда'))
const link=await desk.inputValue('#link')
id=link.split('#live=')[1]
assert.equal((await api('read',{id},false)).status,401)
console.log('Teacher authorization and room creation OK')
await s.goto(link)
await s.waitForSelector('#joinLive')
const read=async()=>await (await api('read',{id})).json()
assert.equal((await read()).rows.length,0)
await s.fill('#liveName','Тест')
await s.click('#joinLive')
await s.locator('.cm-content').fill('print(1234)')
await desk.waitForFunction(()=>document.getElementById('code').textContent.includes('1234'))
console.log('Draft received automatically')
await s.selectOption('#speed','9999')
await s.locator('.cm-content').fill('for i in range(18): light(i, ["red","gold","blue"][i%3])\nlight_star()')
await s.click('#run')
await desk.waitForFunction(()=>document.getElementById('summary').textContent.includes('Успехи: 1'))
await s.locator('.cm-content').fill('print(99)')
await desk.waitForFunction(()=>document.getElementById('code').textContent.includes('print(99)'))
await desk.click('#solved')
assert.match(await desk.innerText('#code'),/light_star/)
await s.click('#liveStop')
await s.locator('.cm-content').fill('print(100)')
await s.waitForTimeout(1400)
assert.match((await read()).rows[0].draft,/print\(99\)/)
await desk.click('#closeRoom')
await desk.getByText('Открыть приём',{exact:true}).waitFor()
assert.equal((await api('task',{id},false)).status,410)
console.log('Statistics, solved copy, pause and teacher closure OK')
}finally{
 if(id){const r=await api('delete',{id});console.log('Deleted test room',r.status)}
 await browser.close()
}
