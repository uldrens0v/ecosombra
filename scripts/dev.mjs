import http from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import worker from '../dist/server/index.js'
const db=new DatabaseSync(':memory:')
class Query{
 constructor(sql){this.sql=sql;this.args=[]}
 bind(...params){this.args=params;return this}
 run(){return {meta:db.prepare(this.sql).run(...this.args)}}
 first(){return db.prepare(this.sql).get(...this.args)}
 all(){return {results:db.prepare(this.sql).all(...this.args)}}
}
const DB={prepare(sql){return new Query(sql)},batch(list){return list.map(q=>q.run())}}
const images=new Map()
const BUCKET={put(k,body){images.set(k,{body})},get(k){return images.get(k)},delete(keys){keys.forEach(k=>images.delete(k))}}
const env={DB,BUCKET}
if(process.argv.includes('--test')){
 const fs=await import('node:fs')
 const assert=(await import('node:assert/strict')).default
 const send=(path,body)=>worker.fetch(new Request('https://localhost'+path,body?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}:{}),env)
 const guide=async(ip,salt='a'.repeat(64))=>{
  const r=await worker.fetch(new Request('https://localhost/api/guide',{method:'POST',headers:{'X-Guide-Key':salt,...ip?{'CF-Connecting-IP':ip}:{}}}),env)
  assert.equal(r.headers.get('cache-control'),'no-store')
  return (await r.json()).network
 }
 const network=await guide('192.0.2.1')
 assert.match(network,/^[a-f0-9]{32}$/)
 assert.equal(network,await guide('192.0.2.1'))
 assert.notEqual(network,await guide('192.0.2.2'))
 assert.notEqual(network,await guide('192.0.2.1','b'.repeat(64)))
 assert.equal(await guide(null),null)
 const jpeg=fs.readFileSync('/tmp/eco-test.jpg')
 const photo='data:image/jpeg;base64,'+jpeg.toString('base64')
 const draft={key:'p1',body:'Prueba',status:9,photos:[photo,photo]}
 const res=await send('/api/avisos',draft)
 assert.equal(res.status,200)
 const [note]=await (await send('/api/avisos')).json()
 assert.equal(note.photos.length,2)
 assert.deepEqual(Buffer.from(await (await send(note.photos[1])).arrayBuffer()),jpeg)
 assert.equal((await send('/api/avisos',{...draft,photos:[photo,photo,photo]})).status,400)
 assert.equal((await send('/api/avisos',{...draft,photos:['invalid']})).status,400)
 for(const path of fs.readdirSync('public'))assert.equal((await send('/'+path)).status,200)
 console.log('OK: files, photos, limits')
}else{
 const port=Number(process.env.PORT||process.argv[process.argv.indexOf('--port')+1])||5173
 http.createServer(async(req,res)=>{
  try{
   const data=[]
   for await (const chunk of req)data.push(chunk)
   const r=await worker.fetch(new Request('http://localhost'+req.url,{headers:req.headers,method:req.method,body:data.length?Buffer.concat(data):undefined}),env)
   res.writeHead(r.status,Object.fromEntries(r.headers))
   res.end(Buffer.from(await r.arrayBuffer()))
  }catch(e){console.error(e);res.writeHead(500);res.end()}
 }).listen(port,'0.0.0.0')
}
