import html from './dashboard.html'
import dashboard from './dashboard.txt'
const common={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; script-src 'self'; connect-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"}
const json=(data,status=200)=>Response.json(data,{status,headers:common})
const valid=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s)
async function digest(key){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key))
 return [...new Uint8Array(bytes)].map(n=>n.toString(16).padStart(2,'0')).join('')
}
function clean(s,n){
 if(typeof s!=='string'||s.length>n)throw Error()
 return s
}
function snapshot(input){
 const out={code:clean(input.code,30000),status:clean(input.status,350)}
 for(const k of ['runs','wins','steps','hits','digs','actions']){
 const v=input[k]
 if(!Number.isInteger(v)||v<0||v>100000000)throw Error()
 out[k]=v
 }
 if(out.wins>out.runs)throw Error()
 return out
}
async function handle(req,env,url){
 const db=env.DB,now=Date.now(),path=url.pathname
 if(req.method==='GET'&&(path==='/'||path==='/desk.js')){
 const js=path==='/desk.js'
 return new Response(js?dashboard:html,{headers:{...common,'Content-Type':js?'text/javascript; charset=utf-8':'text/html; charset=utf-8'}})
 }
 if(req.method!=='POST'||!req.headers.get('Content-Type')?.startsWith('application/json'))return json({},405)
 const admin=!['/task','/sync'].includes(path)
 if(admin){
 const token=req.headers.get('Authorization')?.slice(7)
 if(!valid(token)||!env.OWNER_HASH||await digest(token)!==env.OWNER_HASH)return json({},401)
 }
 if(Number(req.headers.get('content-length'))>180000)return json({},413)
 const body=await req.text()
 if(body.length>140000)return json({},413)
 const d=JSON.parse(body)
 if(path==='/create'){
 const id=crypto.randomUUID()+crypto.randomUUID()
 const title=clean(d.title,70)
 if(!title.trim()||!/^#task=[\w-]{4,50000}$/.test(clean(d.task,50006)))return json({},400)
 await db.prepare('INSERT INTO lessons(id,title,task,created,expires) VALUES (?,?,?,?,?)').bind(id,title,d.task,now,now+30*86400000).run()
 return json({id})
 }
 if(path==='/list'){
 const rows=await db.prepare('SELECT id,title,created,expires,closed FROM lessons WHERE expires>? ORDER BY created DESC LIMIT 200').bind(now).all()
 return json(rows.results)
 }
 if(!/^[a-f0-9-]{72}$/.test(d.id))return json({},400)
 const row=await db.prepare('SELECT * FROM lessons WHERE id=? AND expires>?').bind(d.id,now).first()
 if(!row)return json({},404)
 if(!admin&&row.closed)return json({},410)
 if(path==='/task')return json({task:row.task})
 if(path==='/sync'){
 if(!valid(d.key))return json({},403)
 const student=await digest(d.key),draft=snapshot(d.data),name=clean(d.name,32).trim()
 if(!name)return json({},400)
 const solved=d.solved?JSON.stringify(snapshot(d.solved)):null
 const result=await db.prepare(`INSERT INTO work(lesson,student,name,draft,solved,updated)
 SELECT ?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM lessons WHERE id=? AND closed=0) AND
 ((SELECT count(*) FROM work WHERE lesson=?)<50 OR EXISTS(SELECT 1 FROM work WHERE lesson=? AND student=?))
 ON CONFLICT(lesson,student) DO UPDATE SET name=excluded.name,draft=excluded.draft,updated=excluded.updated,solved=coalesce(excluded.solved,work.solved)`)
 .bind(d.id,student,name,JSON.stringify(draft),solved,now,d.id,d.id,d.id,student).run()
 return json({},result.meta.changes?200:409)
 }
 if(path==='/read'){
 const rows=await db.prepare('SELECT student,name,draft,solved,updated FROM work WHERE lesson=? ORDER BY updated DESC').bind(d.id).all()
 return json({rows:rows.results,task:row.task,closed:row.closed})
 }
 if(path==='/close')await db.prepare('UPDATE lessons SET closed=? WHERE id=?').bind(d.closed?1:0,d.id).run()
 else if(path==='/delete')await db.prepare('DELETE FROM lessons WHERE id=?').bind(d.id).run()
 else return json({},404)
 return json({})
}
export default {
 async fetch(req,env){
 const url=new URL(req.url),origin=req.headers.get('Origin')
 const cross=origin&&origin!==url.origin
 if(cross&&(origin!==(env.GAME_ORIGIN||'https://joer0k.github.io')||!['/task','/sync'].includes(url.pathname)))return json({},403)
 let res
 try{res=req.method==='OPTIONS'?new Response(null,{status:204}):await handle(req,env,url)}catch{res=json({},400)}
 if(cross){
 res.headers.set('Access-Control-Allow-Origin',origin)
 res.headers.set('Access-Control-Allow-Headers','Content-Type')
 res.headers.set('Access-Control-Allow-Methods','POST')
 res.headers.set('Access-Control-Max-Age','600')
 }
 return res
 },
 async scheduled(event,env){await env.DB.prepare('DELETE FROM lessons WHERE expires<=?').bind(Date.now()).run()}
}
