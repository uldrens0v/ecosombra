const categories={
 via:'Calle o plaza',park:'Parque',railway:'Metro o tren',bus:'Parada de autobús',
 castle:'Edificio histórico',historic:'Lugar histórico',museum:'Museo',monument:'Monumento',
 attraction:'Lugar de interés',barrio:'Barrio',shop:'Comercio',clothing_store:'Tienda',
 restaurant:'Restaurante',fast_food:'Restaurante',cafe:'Cafetería',bar:'Bar',garden:'Jardín',
 library:'Biblioteca',drinking_water:'Fuente',hospital:'Salud',pharmacy:'Farmacia',
 college:'Universidad',school:'Centro educativo',stadium:'Estadio',theatre:'Teatro',
 cinema:'Cine',lodging:'Alojamiento',entrance:'Acceso',place_of_worship:'Lugar de culto',
 parking:'Aparcamiento',grocery:'Alimentación',office:'Oficina',bank:'Banco'
}
function cleanName(value){
 return normalize(value).replace(/[^a-z0-9]+/g,' ').trim()
}
const words=value=>cleanName(value).split(' ').filter(w=>!['el','del','la','de','las','los','en','madrid'].includes(w))
function prepareEntry(p){
 p.key=cleanName(p.name)
 p.simple=words(p.name).join(' ')
 p.label=categories[p.kind]||types[p.type]?.[4]||'Lugar'
 p.lookup=p.key+' '+cleanName(p.label)
 return p
}
const catalog=addresses.map(([name,kind,x,y])=>prepareEntry({name,kind,xy:[x,y]}))
const featured=places.map(p=>prepareEntry({...p,kind:'local'}))
function suggestions(input){
 const q=cleanName(input)
 if(!q)return []
 const tokens=words(input).filter(t=>!['c','calle','plaza','av','avenida','paseo','pza'].includes(t))
 if(!tokens.length)tokens.push(q)
 const list=[]
 for(const item of [...featured,...catalog]){
  if(tokens.some(t=>!item.lookup.includes(t)))continue
  let score=item.key===q?0:item.simple===tokens.join(' ')?3:item.key.startsWith(q+' ')?5:item.key.startsWith(q)?8:item.simple.includes(tokens.join(' '))?14:22
  score+=({local:-3,via:-2,attraction:0,museum:0,park:0,railway:1,monument:1,entrance:12,bus:10}[item.kind]??5)
  if(q==='retiro'&&item.name==='Parque del Retiro')score-=25
  if(/^(calle|c |plaza|pza|avenida|av |paseo)/.test(q)&&item.kind==='via')score-=10
  list.push([score+item.key.length*.04+distance(origin,item.xy)*.0004,item])
 }
 list.sort((a,b)=>a[0]-b[0])
 const found=[]
 for(const [,p] of list){
  if(found.some(a=>a.key===p.key&&(a.kind===p.kind&&p.kind==='bus'||distance(a.xy,p.xy)<30)))continue
  found.push(p)
  if(found.length===9)break
 }
 return found
}
let routeFrom=null,routeTo=null,typing=null,choices=[],cursor=-1
function defaultFrom(){return {name:gps?'Mi ubicación':'Puerta del Sol',xy:origin,kind:gps?'gps':'default'}}
function startPoint(){return routeFrom||defaultFrom()}
function searchBox(field,point){
 const label={home:'Buscar una calle o un sitio',from:'Origen',to:'Destino'}[field]
 return `<div class="lookup"><label>${field==='home'?icon('search'):'<span>'+label+'</span>'}
 <input type="search" aria-label="${label}" autocomplete="off" placeholder="${field==='home'?label:'Calle, plaza o lugar'}"
 value="${escapeText(point?.name||'').replaceAll('"','&quot;')}"
 onfocus="beginSearch(this,'${field}')" oninput="findPoints(this,'${field}')" onkeydown="searchKey(event)" onsearch="if(!this.value)findPoints(this,'${field}')"></label>
 <div class="suggestions" hidden></div></div>`
}
function dismissSearch(){
 if(!typing)return
 const {input,field,results}=typing
 results.hidden=true
 if(field!=='home')input.value=(field==='from'?startPoint():routeTo)?.name||''
 else input.value=''
 typing=null;choices=[];cursor=-1
}
document.addEventListener('pointerdown',e=>{
 if(typing&&!typing.input.closest('.lookup').contains(e.target))dismissSearch()
})
function beginSearch(input,field){
 if(typing?.input===input)return
 dismissSearch()
 input.select()
 findPoints(input,field,true)
}
function findPoints(input,field,initial=false){
 const results=input.closest('.lookup').querySelector('.suggestions')
 typing={input,field,results};cursor=-1
 const term=initial?'':input.value.trim()
 if(!term&&field==='home'){results.hidden=true;return}
 choices=term?suggestions(term):nearby().slice(0,5).map(p=>featured[p.id])
 let error=''
 if(!choices.length&&/\d+\s*$/.test(term)){
  choices=suggestions(term.replace(/[, ]*\d+\s*$/,''))
  if(choices.length)error='No hay datos del portal. Elige la calle o marca el punto exacto en el mapa.'
 }
 results.innerHTML=(error?'<p>'+error+'</p>':'')+(choices.length?choices.map((p,i)=>
  `<button type="button" onmousedown="event.preventDefault()" onclick="choosePoint(${i})">${icon(p.kind==='via'?'route':'map-pin')}<span>${escapeText(p.name)}<small>${p.label} · ${fmt(distance(startPoint().xy,p.xy)*3.104)}</small></span></button>`
 ).join(''):'<p>Sin resultados en el centro de Madrid. Prueba otro nombre o elige un punto en el mapa.</p>')
 results.hidden=false
 if(mobile())panel.scrollTop+=input.getBoundingClientRect().top-panel.getBoundingClientRect().top-18
}
function searchKey(e){
 if(!typing)return
 if(e.key==='Escape'){e.preventDefault();dismissSearch();e.target.blur();return}
 if(e.key==='Enter'&&choices.length){e.preventDefault();choosePoint(Math.max(cursor,0));return}
 if(!['ArrowDown','ArrowUp'].includes(e.key)||!choices.length)return
 e.preventDefault()
 cursor=(cursor+(e.key==='ArrowDown'?1:-1)+choices.length)%choices.length
 const buttons=typing.results.querySelectorAll('button')
 buttons.forEach((b,i)=>b.classList.toggle('picked',i===cursor))
 buttons[cursor].scrollIntoView({block:'nearest'})
}
function choosePoint(i){
 const p=choices[i],field=typing.field
 dismissSearch()
 if(field==='home')showPage(1,p)
 else{
  if(field==='from')routeFrom=p
  else routeTo=p
  routes(routeTo,preferred)
 }
}
function swapEnds(){
 if(!routeTo)return
 const before=startPoint()
 routeFrom=routeTo;routeTo=before
 routes(routeTo,preferred)
}
function pinPoint(xy){
 const point={name:'Punto del mapa',kind:'pin',xy}
 if(page===1){
  dialog('Punto del mapa','<p>'+pointInfo(xy)+'</p>')
 }else area(xy)
 const controls=document.createElement('div')
 controls.className='row pickPoint'
 for(const [text,from] of [['Usar como origen',true],['Cómo llegar',false]]){
  const button=document.createElement('button')
  button.className='primary';button.textContent=text
  button.onclick=()=>{
   $('modal').close()
   if(from)routeFrom=point
   else routeTo=point
   if(page===0)showPage(1,from?null:point)
   else routes(routeTo,preferred)
  }
  controls.append(button)
 }
 const anchor=$('modal').querySelector('.box')||$('modal').querySelector('p')
 anchor.after(controls)
}

persist();showPage(0);loadReports()
