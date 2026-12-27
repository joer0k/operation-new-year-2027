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
function integer(v,max=100000000){
 if(!Number.isInteger(v)||v<0||v>max)throw Error()
 return v
}
function overview(c){
 if(!Array.isArray(c.stats)||c.stats.length!==10)throw Error()
 return {scene:clean(c.scene,40),last:c.last==null?null:integer(c.last,9),
 stats:c.stats.map(r=>({
 runs:integer(r.runs),wins:integer(r.wins),stars:integer(r.stars,3),metric:clean(r.metric||'',120),
 hints:integer(r.hints),errors:integer(r.errors),seconds:integer(r.seconds)
 })),awards:integer(c.awards,9)}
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
 if(!title.trim()||d.task!=='campaign'&&!/^#task=[\w-]{4,50000}$/.test(clean(d.task,50006)))return json({},400)
 await db.prepare('INSERT INTO lessons(id,title,task,created,expires) VALUES (?,?,?,?,?)').bind(id,title,d.task,now,now+30*86400000).run()
 return json({id})
 }
 if(path==='/list'){
 const rows=await db.prepare("SELECT id,title,created,expires,closed,task='campaign' AS campaign FROM lessons WHERE expires>? ORDER BY created DESC LIMIT 200").bind(now).all()
 return json(rows.results)
 }
 if(!/^[a-f0-9-]{72}$/.test(d.id))return json({},400)
 const row=await db.prepare('SELECT * FROM lessons WHERE id=? AND expires>?').bind(d.id,now).first()
 if(!row)return json({},404)
 if(!admin&&row.closed)return json({},410)
 if(path==='/task')return json({task:row.task})
 if(path==='/sync'){
 if(!valid(d.key))return json({},403)
 const student=await digest(d.key),name=clean(d.name,32).trim()
 const campaign=row.task==='campaign'
 if(campaign!==!!d.campaign)return json({},400)
 const draft=campaign?overview(d.campaign):snapshot(d.data)
 if(!name)return json({},400)
 const solved=!campaign&&d.solved?JSON.stringify(snapshot(d.solved)):null
 const roster=db.prepare(`INSERT INTO work(lesson,student,name,draft,solved,updated)
 SELECT ?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM lessons WHERE id=? AND closed=0) AND
 ((SELECT count(*) FROM work WHERE lesson=?)<50 OR EXISTS(SELECT 1 FROM work WHERE lesson=? AND student=?))
 ON CONFLICT(lesson,student) DO UPDATE SET name=excluded.name,draft=excluded.draft,updated=excluded.updated,solved=coalesce(excluded.solved,work.solved)`)
 .bind(d.id,student,name,JSON.stringify(draft),solved,now,d.id,d.id,d.id,student)
 const queries=[roster]
 if(campaign&&d.mission!=null){
 const m=integer(d.mission,9),data=snapshot(d.data)
 const success=d.solved?JSON.stringify(snapshot(d.solved)):null
 const grade=success?integer(d.grade,3):0
 queries.push(db.prepare(`INSERT INTO mission_work(lesson,student,mission,draft,solved,best,stars,updated)
 SELECT ?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM work JOIN lessons ON lessons.id=work.lesson WHERE lesson=? AND student=? AND closed=0)
 ON CONFLICT(lesson,student,mission) DO UPDATE SET draft=excluded.draft,updated=excluded.updated,
 solved=coalesce(excluded.solved,mission_work.solved),
 best=CASE WHEN excluded.stars>=mission_work.stars AND excluded.best IS NOT NULL THEN excluded.best ELSE mission_work.best END,
 stars=max(mission_work.stars,excluded.stars)`).bind(d.id,student,m,JSON.stringify(data),success,success,grade,now,d.id,student))
 }
 const [result]=await db.batch(queries)
 return json({},result.meta.changes?200:409)
 }
 if(path==='/read'){
 const rows=await db.prepare('SELECT student,name,draft,solved,updated FROM work WHERE lesson=? ORDER BY updated DESC').bind(d.id).all()
 let detail=null
 if(row.task==='campaign'){
 const member=rows.results.find(r=>r.student===d.student)||rows.results[0]
 if(member){
 const meta=JSON.parse(member.draft)
 const m=d.mission==null?meta.last:integer(d.mission,9)
 if(m!=null)detail=await db.prepare('SELECT student,mission,draft,solved,best,updated FROM mission_work WHERE lesson=? AND student=? AND mission=?').bind(d.id,member.student,m).first()
 }}
 return json({rows:rows.results,task:row.task,closed:row.closed,detail})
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
