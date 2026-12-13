// Posición solar aproximada para Madrid. Se usa la fecha local de hoy.
let solarDate=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Madrid'})
let hour=14,heights,sun,revision=0
const buildings=new Image()
buildings.onload=()=>{
 const canvas=document.createElement('canvas')
 canvas.width=2400;canvas.height=1800
 const ctx=canvas.getContext('2d')
 ctx.drawImage(buildings,0,0)
 const pixels=ctx.getImageData(0,0,2400,1800).data
 heights=new Uint8Array(2400*1800)
 for(let i=0;i<heights.length;i++)heights[i]=pixels[i*4]
 updateSun(hour)
 if(typeof routes==='function'&&page===1)routes(active,preferred)
}
buildings.src='heights.png'
function updateSun(h){
 hour=h;revision++
 const date=solarDate
 const noon=new Date(date+'T12:00Z')
 const offset=Number(noon.toLocaleTimeString('es-ES',{timeZone:'Europe/Madrid',hour:'2-digit'}))-12
 const day=Math.ceil((noon-Date.UTC(noon.getUTCFullYear(),0,1))/86400000)
 const rad=Math.PI/180,lat=40.4168*rad,b=(day-81)*2*Math.PI/365
 const eq=9.87*Math.sin(2*b)-7.53*Math.cos(b)-1.5*Math.sin(b)
 const angle=(15*(hour-offset-12+eq/60)-3.7038)*rad
 const dec=23.44*rad*Math.sin(b)
 const east=-Math.cos(dec)*Math.sin(angle)
 const north=Math.cos(lat)*Math.sin(dec)-Math.sin(lat)*Math.cos(dec)*Math.cos(angle)
 const up=Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(angle)
 const horiz=Math.hypot(north,east)
 sun={dx:east/horiz,dy:-north/horiz,rise:3.104*up/horiz,alt:Math.asin(up)/rad,az:(Math.atan2(east,north)/rad+360)%360}
 if(typeof renderSun==="function")renderSun()
}
updateSun(hour)
function exposure(a,b,length,cache){
 if(cache.revision===revision)return cache.shade
 const count=Math.ceil(length/2)
 let covered=0
 if(heights&&sun.rise>0){
 for(let k=0;k<count;k++){
 const t=(k+.5)/count,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t
 for(let d=1;d<=65&&d*sun.rise<160;d++){
 const u=Math.round(x+sun.dx*d),v=Math.round(y+sun.dy*d)
 if(u<0||u>=2400||v<0||v>=1800)break
 if(heights[v*2400+u]>1.5+d*sun.rise){covered++;break}
 }
 }
 }
 cache.revision=revision
 return cache.shade=covered/count
}
// Coordenadas del recorte de OpenFreeMap, zoom 14. Cada tesela mide 600 unidades.
function project(lat,lon){
 return [((lon+180)/360*16384-8022)*600,((1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)*8192-6176)*600]
}
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const graph=new Map()
function vertex(x,y){
 const key=x*100000+y
 if(!graph.has(key))graph.set(key,{xy:[x/10,y/10],edges:[]})
 return graph.get(key)
}
for(const road of streets){
 let a
 for(let i=0;i<road.length;i+=2){
  let b=vertex(Math.round(road[i]*10),Math.round(road[i+1]*10))
  if(a&&a!==b){
   const length=distance(a.xy,b.xy)
   const cache={}
   a.edges.push({b,length,cache})
   b.edges.push({b:a,length,cache})
  }
  a=b
 }
}
// Limitar los accesos a la red conectada principal.
const connected=new Set([nearestRaw([862,1079])])
for(const n of connected)for(const edge of n.edges)connected.add(edge.b)
function nearest(xy){return nearestRaw(xy,connected)}
function nearestRaw(xy,network=graph.values()){ 
 let best,d=Infinity
 for(const n of network){
  const m=distance(n.xy,xy)
  if(m<d){best=n;d=m}
 }
 return best
}
// A* con una cola de prioridad para búsquedas en toda la zona piloto.
function calculate(start,end,fresh){
 const source=nearest(start),dest=nearest(end),cost=new Map([[source,0]]),prev=new Map(),heap=[]
 function push(node,g){
  let i=heap.length
  const item={node,g,f:g+distance(node.xy,dest.xy)}
  while(i>0){
   const parent=(i-1)>>1
   if(heap[parent].f<=item.f)break
   heap[i]=heap[parent];i=parent
  }
  heap[i]=item
 }
 function pop(){
  const first=heap[0],last=heap.pop()
  if(heap.length){
   let i=0
   while(2*i+1<heap.length){
    let child=2*i+1
    if(child+1<heap.length&&heap[child+1].f<heap[child].f)child++
    if(heap[child].f>=last.f)break
    heap[i]=heap[child];i=child
   }
   heap[i]=last
  }
  return first
 }
 push(source,0)
 while(heap.length){
  const {node:n,g}=pop()
  if(cost.get(n)!==g)continue
  if(n===dest)break
  for(const {b,length,cache} of n.edges){
   const shade=exposure(n.xy,b.xy,length,cache)
   let c=cost.get(n)+length*(fresh?1+3*(1-shade):1)
   if(c<(cost.get(b)??Infinity)){
    cost.set(b,c);prev.set(b,{n,length,shade});push(b,c)
   }
  }
 }
 if(!prev.has(dest))return null
 let path=[dest.xy],length=0,cover=0
 for(let a=dest;a!==source;){
  const step=prev.get(a)
  length+=step.length;cover+=step.shade*step.length
  a=step.n;path.push(a.xy)
 }
 return {path,meters:length*3.104,shade:Math.round(cover/length*100)}
}
