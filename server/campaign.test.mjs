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
await t.goto(host+'/#campaign')
await t.evaluate(key=>{document.getElementById('key').value=key},token)
await t.click('#enter')
await t.fill('#groupName','QA · campaign')
await t.click('#newCampaign')
await t.waitForFunction(()=>document.getElementById('link').value.includes('#campaign=')&&document.querySelector('#lessons').selectedOptions[0].textContent.startsWith('QA · campaign'))
const link=await t.inputValue('#link')
id=link.split('#campaign=')[1]
assert.equal((await api('read',{id},false)).status,401)
await s.goto(link)
await s.waitForSelector('#campJoin')
await s.evaluate(()=>localStorage.nyCode0='private data')
await s.fill('#campName','Север')
await s.click('#campJoin')
await s.click('#resume')
await s.click('#skip')
assert.equal(s.url(),link)
assert.ok(!(await s.innerText('.cm-content')).includes('private data'))
await s.selectOption('#speed','9999')
await s.click('#help summary')
await s.locator('.cm-content').fill('bad()')
await s.click('#run')
await t.waitForFunction(()=>document.getElementById('summary').textContent.includes('NameError'))
console.log('Campaign enrollment, error, separate draft OK')
await s.locator('.cm-content').fill('for i in range(get_lights_count()):light(i,["red","gold","blue"][i%3])\nlight_star()')
await s.click('#run')
await s.click('#skip')
await t.waitForFunction(()=>document.getElementById('totals').textContent.includes('3/30'))
await s.locator('.cm-content').fill('print(160)')
await s.click('#toMap');await s.locator('#pins button').nth(1).click();await s.locator('#missions button').first().click()
await s.locator('.cm-content').fill('print(333)')
await t.waitForFunction(()=>document.getElementById('code').textContent.includes('333'))
await t.locator('#missions button').first().click()
await t.waitForFunction(()=>document.getElementById('code').textContent.includes('160'))
await t.click('#best')
assert.match(await t.innerText('#code'),/light_star/)
assert.match(await t.innerText('#totals'),/Ошибки 1/)
assert.match(await t.innerText('#totals'),/Подсказки 1/)
console.log('Auto follow, stars, stats, inspect, best OK')
await s.click('#toMap')
await t.waitForFunction(()=>document.getElementById('totals').textContent.includes('Карта'))
await s.reload()
await s.fill('#campName','Север')
await s.click('#campJoin')
await s.click('#resume')
await s.waitForSelector('#toMap:visible')
assert.equal(await s.innerText('article h2'),'Первый двор')
assert.match(await s.innerText('.cm-content'),/333/)
await t.click('#follow')
await t.waitForFunction(()=>document.getElementById('code').textContent.includes('333'))
await s.click('#campToggle')
await s.locator('.cm-content').fill('print(444)')
await s.waitForTimeout(3000)
assert.match(await t.innerText('#code'),/333/)
console.log('Reload, map, pause OK')

}finally{
 if(id){const r=await api('delete',{id});console.log('Deleted test room',r.status)}
 await browser.close()
}
