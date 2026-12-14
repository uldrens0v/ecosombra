import vm from 'node:vm'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const files=[...fs.readFileSync('public/index.html','utf8').matchAll(/script src="(.*?)"/g)].map(m=>m[1])
const el={dataset:{},addEventListener(){},style:{},classList:{toggle(){}},querySelector(){return el},getBoundingClientRect(){return {width:0}},children:[],insertAdjacentHTML(){},clientWidth:1024,clientHeight:800}
const context=vm.createContext({document:{getElementById(){return el},addEventListener(){},querySelectorAll(){return []},createElement(){return {set textContent(t){this.innerHTML=t}}}},fetch:async()=>({ok:false}),window:{addEventListener(){}},setInterval(){},Image:class{},innerWidth:1350,setTimeout(){},clearTimeout(){},console,assert})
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

// Simular el ciclo de una visita, incluyendo recarga y cambio de red.
const storage=()=>{const m=new Map();return {getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}}
const localStorage=storage(),sessionStorage=storage()
async function guideTest(network,width){
 const nodes=new Map()
 const node=id=>{
  if(!nodes.has(id))nodes.set(id,{...el,hidden:true,focus(){},contains(child){return child===this},closest(){return {dataset:{id:'2'}}},offsetWidth:330,offsetHeight:240,getBoundingClientRect:()=>({width:200,height:45,top:60,left:40,right:240,bottom:105})})
  return nodes.get(id)
 }
 let init,guard
 const ctx=vm.createContext({...context,localStorage,sessionStorage,crypto,AbortSignal,innerWidth:width,innerHeight:740,
  fetch:async path=>({ok:true,json:async()=>path==='/api/guide'?{network}:{}}),
  document:{...context.document,addEventListener(k,f,opts){if(k==="click"&&opts?.capture)guard=f},getElementById:node,querySelector:node},
  window:{addEventListener(k,f){if(k==='load')init=f},removeEventListener(){}}})
 for(const f of files)vm.runInContext(fs.readFileSync('public/'+f,'utf8'),ctx,{filename:f})
 await init()
 const click=action=>node('guideCard').onclick({target:{closest:()=>({dataset:{do:action}})}})
 const tap=id=>guard({type:'click',target:node(id),preventDefault(){},stopImmediatePropagation(){}})
 return {tap,click,visible:!node('guide').hidden,run:s=>vm.runInContext(s,ctx),node}
}
let tour=await guideTest('red1',390)
assert(tour.visible)
tour.click('next');tour.click('next')
assert.equal(tour.run('filter'),3)
tour=await guideTest('red1',390)
assert.equal(tour.run('filter'),3)
tour.click('next');tour.click('next')
assert.equal(tour.run('page'),1)
tour.click('next')
tour.tap('#nav button:nth-child(3)');assert.equal(tour.run('page'),2)
tour.tap('.tabs button:nth-child(2)');assert.equal(tour.run('tab'),1)
tour.tap('#mission0');assert.match(tour.node('panel').innerHTML,/id="missionTitle0" aria-expanded="true"/)
tour.tap('#mission0 .action');assert(tour.run('page===0 && filter===3'))
tour.click('next');assert.equal(tour.run('points()'),0)
tour.click('back');tour.tap('#list .save:not(.saved)')
assert(tour.run('data.favorites.includes(2) && points()===50'))
tour.tap('#nav button:nth-child(3)');tour.tap('.tabs button:nth-child(3)')
assert(tour.run('page===2 && tab===2'))
tour.tap('#nav button:first-child');assert.equal(tour.run('page'),0)
tour.run('showPage(2);ecoGuide.missions()')
tour.tap('.tabs button:first-child');tour.tap('#mission0')
tour.click('next');tour.click('next');tour.click('close')
assert(tour.run('page===2 && data.favorites.includes(2) && points()===50'))
assert(tour.node('guide').hidden)
tour=await guideTest('red1',1280)
assert(!tour.visible)
tour.run('showPage(1,3); updateSun(17); ecoGuide.open()')
for(let i=0;i<4;i++)tour.click('next')
tour.click('back');tour.click('close')
assert(tour.run('page===1 && routeTo.id===3 && hour===17'))
tour=await guideTest('red2',1280)
assert(tour.visible);tour.click('close')
assert(!(await guideTest('red2',1280)).visible)
console.log('OK · bienvenida, reanudación, pasos, restauración, cambio de IP y omisión')
