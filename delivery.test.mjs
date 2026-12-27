import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {levels} from './levels.js'
const {roads,order}=levels[7]
const edges=new Set(roads.flatMap(([a,b])=>[a+b,b+a]))
function matches(seq,left){
 if(!left.length)return +roads.every(([a,b])=>edges.has(seq[order.indexOf(a)]+seq[order.indexOf(b)]))
 return [...left].reduce((n,c)=>n+matches(seq+c,left.replace(c,'')),0)
}
assert.equal(matches('',order),1)
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage({viewport:{width:1280,height:800}})
 p.on('pageerror',e=>{throw e})
 p.setDefaultTimeout(16000)
 await p.addInitScript(()=>localStorage.nyCode7='get_map()')
 await p.goto(process.env.GAME_URL+'#8')
 await p.waitForSelector('.cm-content')
 assert.match(await p.innerText('.cm-content'),/ac \+ ce/)
 await p.selectOption('#speed','9999')
 for(const [args,msg] of [['1','Проверь три дороги'],['19','★☆☆'],['19,6','★★☆'],['19,6,1','★★★']]){
 await p.locator('.cm-content').fill('report('+args+')')
 await p.click('#run')
 await p.locator('#status').filter({hasText:msg}).waitFor()
 if(args==='19')await p.click('#skip')
 if(args==='1'&&process.env.PREVIEW)await p.locator('main canvas').screenshot({path:'../../work/delivery.png'})
 }
 assert.equal(await p.evaluate(()=>localStorage.nyCode7),'get_map()')
 console.log('Unique mapping, wrong answer, 1–3 stars and draft isolation OK')
}finally{await b.close()}
