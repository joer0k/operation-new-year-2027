import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage({viewport:{width:1280,height:800}})
 p.on('pageerror',e=>{throw e})
 p.setDefaultTimeout(18000)
 await p.addInitScript(()=>localStorage.nyDeliveryTable='report(19)')
 await p.goto(process.env.GAME_URL+'#8')
 await p.waitForSelector('.cm-content')
 assert.match(await p.innerText('.cm-content'),/get_bounds/)
 const solve=target=>'lo,hi=get_bounds()\nfor n in range(lo,hi+1):\n    x=n\n    count=0\n    while x:\n        count+=x%3==2\n        x//=3\n    if count=='+target+': deliver(n)'
 const ids=Array.from({length:900},(_,i)=>i+100).filter(n=>n.toString(3).split('2').length===5)
 assert.equal(ids.length,69)
 await p.selectOption('#speed','9999')
 for(const [code,msg] of [['deliver(99)','целый номер'],['deliver(100)','в записи'],['deliver(161)\ndeliver(161)','уже доставлен'],['deliver(161)','пропущено домов'],['for n in ['+ids+']: deliver(n)','★☆☆'],[solve('4'),'★★☆'],[solve('get_target()'),'★★★']]){
 await p.locator('.cm-content').fill(code)
 await p.click('#run')
 await p.locator('#status').filter({hasText:msg}).waitFor()
 if(msg==='★☆☆')await p.click('#skip')
 if(msg==='★★★'&&process.env.PREVIEW)await p.locator('main canvas').screenshot({path:'../../work/addresses.png'})
 }
 assert.equal(await p.evaluate(()=>localStorage.nyDeliveryTable),'report(19)')
 console.log('Ternary delivery: validation, 69 addresses, 1–3 stars and draft isolation OK')
}finally{await b.close()}
