const respond=(body,status=200)=>Response.json(body,{status,headers:{'cache-control':'no-store'}})
const retention=30*86400000
function photoBytes(data){
 if(typeof data!=='string'||!data.startsWith('data:image/jpeg;base64,')||data.length>530000)return null
 let bytes
 try{bytes=decode(data.slice(23))}catch{return null}
 if(bytes[0]!==255||bytes[1]!==216||bytes[2]!==255||bytes.at(-2)!==255||bytes.at(-1)!==217)return null
 // Solo JPEG recodificado por el navegador, sin bloques de GPS/EXIF.
 let size=false,scan=false
 for(let i=2;i+4<bytes.length;){
  if(bytes[i]!==255)return null
  const tag=bytes[i+1],len=bytes[i+2]*256+bytes[i+3]
  if(len<2||i+len+2>bytes.length||tag===225||tag===237||tag===254)return null
  if(tag===192||tag===194){
   const h=bytes[i+5]*256+bytes[i+6],w=bytes[i+7]*256+bytes[i+8]
   if(!w||!h||h>1200||w>1200)return null
   size=true
  }
  if(tag===218){scan=true;break}
  i+=2+len
 }
 return size&&scan?bytes:null
}
async function notes(req,db,bucket){
 if(!db)return respond({},503)
 const now=Date.now(),cutoff=now-retention
 if(!['GET','POST'].includes(req.method))return respond({},405)
 let record,images=[]
 if(req.method==='POST'){
  if(req.headers.get('sec-fetch-site')==='cross-site'||!req.headers.get('content-type')?.startsWith('application/json'))return respond({},403)
  if(Number(req.headers.get('content-length'))>1100000)return respond({},413)
  const {key,status,body,photos=[]}=await req.json().catch(()=>null)||{}
  if(typeof key!=='string'||!Number.isInteger(status)||status<0||status>10||typeof body!=='string'||body.length>400||
     !Array.isArray(photos)||photos.length>2||(!status&&!body.trim()&&!photos.length))return respond({},400)
  const area=/^z(\d{1,4})_(\d{1,4})$/.exec(key)
  if(!/^p([0-9]|[12][0-9]|3[01])$/.test(key)&&!(area&&+area[1]<2400&&+area[2]<1800))return respond({},400)
  if(photos.length&&!bucket)return respond({},503)
  images=photos.map(photoBytes)
  if(images.some(img=>!img))return respond({},400)
  record=[key,status,body.trim(),now]
 }
 await db.batch([
  db.prepare('CREATE TABLE IF NOT EXISTS notes (key TEXT NOT NULL,status INTEGER NOT NULL,body TEXT NOT NULL,time INTEGER NOT NULL)'),
  db.prepare('CREATE TABLE IF NOT EXISTS media (id TEXT PRIMARY KEY, note INTEGER, created INTEGER)')
 ])
 if(record){
  const tooSoon=await db.prepare('SELECT 1 FROM notes WHERE (key=? AND time>?) OR time>? LIMIT 1').bind(record[0],now-5000,now-800).first()
  if(tooSoon)return respond({},429)
  const ids=images.map(()=>crypto.randomUUID())
  const actions=[db.prepare('INSERT INTO notes(key,status,body,time) VALUES(?,?,?,?)').bind(...record)]
  for(const id of ids)actions.push(db.prepare('INSERT INTO media SELECT ?,max(rowid),? FROM notes').bind(id,now))
  actions.push(db.prepare('DELETE FROM notes WHERE time<? OR rowid NOT IN (SELECT rowid FROM notes ORDER BY rowid DESC LIMIT 500)').bind(cutoff))
  try{
   for(let i=0;i<ids.length;i++)await bucket.put(ids[i],images[i])
   await db.batch(actions)
  }catch(err){
   if(ids.length)await bucket.delete(ids)
   throw err
  }
 }
 if(bucket){
  const old=await db.prepare('SELECT id FROM media m WHERE created<? OR NOT EXISTS(SELECT 1 FROM notes n WHERE n.rowid=m.note AND n.time=m.created) LIMIT 100').bind(cutoff).all()
  if(old.results.length){
   await bucket.delete(old.results.map(x=>x.id))
   await db.batch(old.results.map(x=>db.prepare('DELETE FROM media WHERE id=?').bind(x.id)))
  }
 }
 const {results}=await db.prepare("SELECT n.key,n.status,n.body,n.time,group_concat(m.id) AS ids FROM notes n LEFT JOIN media m ON m.note=n.rowid AND m.created=n.time WHERE n.time>=? GROUP BY n.rowid ORDER BY n.rowid DESC LIMIT 500").bind(cutoff).all()
 return respond(results.map(({ids,...n})=>({...n,photos:ids?ids.split(',').map(id=>'/api/fotos/'+id):[]})))
}
async function imageResponse(path,env){
 const id=path.slice(11)
 if(!/^[a-f0-9-]{36}$/.test(id))return respond({},404)
 const exists=await env.DB.prepare("SELECT 1 FROM media m JOIN notes n ON n.rowid=m.note AND n.time=m.created WHERE m.id=? AND n.time>=?").bind(id,Date.now()-retention).first()
 if(!exists)return respond({},404)
 const obj=await env.BUCKET.get(id)
 if(!obj)return respond({},404)
 return new Response(obj.body,{headers:{'Content-Type':'image/jpeg','X-Content-Type-Options':'nosniff','Cache-Control':'private, max-age=60'}})
}
// Cada navegador aporta una clave aleatoria. No persistimos la IP ni el resultado.
async function guideNetwork(req){
 if(req.method!=='POST')return respond({},405)
 const ip=req.headers.get('CF-Connecting-IP')
 if(!ip)return respond({network:null})
 const salt=req.headers.get('X-Guide-Key')
 if(!/^[a-f0-9]{64}$/.test(salt||''))return respond({},400)
 const encoder=new TextEncoder()
 const key=await crypto.subtle.importKey('raw',encoder.encode(salt),{name:'HMAC',hash:'SHA-256'},false,['sign'])
 const bytes=new Uint8Array(await crypto.subtle.sign('HMAC',key,encoder.encode(ip)))
 const network=Array.from(bytes.slice(0,16),b=>b.toString(16).padStart(2,'0')).join('')
 return respond({network})
}
export default {
 async fetch(req,env){
  const path=new URL(req.url).pathname
  if(path==='/api/guide')return guideNetwork(req)
  if(path==='/api/avisos')return notes(req,env.DB,env.BUCKET)
  if(path.startsWith("/api/fotos/"))return imageResponse(path,env)
  const file=assets[path==='/'?'/index.html':path]
  if(!file)return new Response('No encontrado',{status:404})
  const [type,data]=file
  return new Response(req.method==='HEAD'?null:decode(data),{headers:{'Content-Type':type+(type.startsWith('text/')||type.includes('javascript')?'; charset=utf-8':''),'Cache-Control':'public,max-age=0,must-revalidate','X-Content-Type-Options':'nosniff'}})
 }
}
function decode(data){
 if(Uint8Array.fromBase64)return Uint8Array.fromBase64(data)
 const str=atob(data),buf=new Uint8Array(str.length)
 for(let i=0;i<buf.length;i++)buf[i]=str.charCodeAt(i)
 return buf
}
