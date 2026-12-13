import vm from 'node:vm'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const files=[...fs.readFileSync('public/index.html','utf8').matchAll(/script src="(.*?)"/g)].map(m=>m[1])
const el={dataset:{},addEventListener(){},style:{},classList:{toggle(){}},querySelector(){return el},getBoundingClientRect(){return {width:0}},children:[],insertAdjacentHTML(){},clientWidth:1024,clientHeight:800}
const context=vm.createContext({document:{getElementById(){return el},addEventListener(){},querySelectorAll(){return []},createElement(){return {set textContent(t){this.innerHTML=t}}}},fetch:async()=>({ok:false}),window:{},setInterval(){},Image:class{},innerWidth:1350,setTimeout(){},clearTimeout(){},console,assert})
for(const f of files)vm.runInContext(fs.readFileSync('public/'+f,'utf8'),context,{filename:f})
vm.runInContext(`
for(const term of ['gran via','museo del prado','plaza mayor','retiro','calle de alcala','Calle de Atocha','puerta de alcala','plaza de espana','teatro real','callao']){
 const hit=suggestions(term)[0]
 assert(hit,term)
 const time=Date.now()
 const r=calculate(origin,hit.xy,true)
 console.log(term,hit.name,hit.kind,Math.round(r?.meters),Date.now()-time)
 assert(r?.meters>0)
}
showPage(1)
assert.equal(routeTo,null)
showPage(1,suggestions('gran via')[0])
assert.equal(routeTo.name,'Gran Vía')
swapEnds()
assert.equal(startPoint().name,'Gran Vía')
routes(suggestions('museo del prado')[0],false)
assert.equal(preferred,false)
assert.equal(routeTo.name,'Museo del Prado')
assert.equal(suggestions('xxyynonexistent').length,0)
for(const type of [0,1,2,3])assert.equal((examplePair(type,0).match(/class="sample"/g)||[]).length,2)
`,context)
