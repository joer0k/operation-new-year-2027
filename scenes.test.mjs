import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',args:['--disable-gpu']})
try{
 const p=await b.newPage({viewport:{width:1280,height:800}})
 p.on('pageerror',e=>{throw e})
 const base=process.env.GAME_URL||'http://127.0.0.1:8233/'
 await p.goto(base+'#2')
 await p.waitForFunction(()=>performance.getEntriesByType('resource').some(a=>a.name.includes('scenes.webp')&&a.decodedBodySize>0))
 for(const id of [2,5,6,7,8,9,10]){
 await p.goto(base+'#'+id)
 await p.waitForFunction(n=>document.querySelector('#city').textContent.endsWith(' '+n),id)
 await p.waitForTimeout(320)
 const canvas=p.locator('main canvas')
 assert.equal(await canvas.evaluate(el=>el.width),960)
 if(process.env.PREVIEW)await canvas.screenshot({path:'../../work/scene'+id+'.png'})
 }
 await p.locator('.cm-content').fill('for color in ["red","gold","blue"]:\n    firework(30,60,color,4)\n    firework(70,60,color,4)\n    wait(0.25)')
 await p.click('#run')
 await p.getByText('Выполнение…',{exact:true}).waitFor()
 await p.waitForTimeout(1250)
 assert(!await p.isVisible('#story'))
 if(process.env.PREVIEW)await p.locator('main canvas').screenshot({path:'../../work/burst.png'})
 await p.waitForSelector('#story[open]',{timeout:8000})
 console.log('Scene artwork loaded and all locations rendered')
}finally{await b.close()}
