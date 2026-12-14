// Recorrido sobre los controles reales. Solo se guarda una fuente si se toca el marcador de guardado.
const ecoGuide=(()=>{
 const root=$('guide'),card=$('guideCard'),ring=$('guideRing'),help=$('guideHelp')
 const key='ecosombra.guide.1'
 const read=(name,session=false)=>{try{return (session?sessionStorage:localStorage).getItem(name)}catch{return null}}
 function write(name,value,session=false){
  try{const store=session?sessionStorage:localStorage
   if(value===null)store.removeItem(name);else store.setItem(name,value)
  }catch{}
 }
 let network='',step=-1,snapshot,target,frame,used=false
 const originals=[
  ['#filters button:last-child','Toca «Fuentes»','Busca el botón con la gota de agua. Tócalo para ver solo las fuentes en el mapa.','droplet'],
  ['#markers .pin.kind3:not([hidden])','Toca la gota azul','Se abrirá la ficha de la fuente. Baja hasta «Avisos y comentarios» para indicar si está rota o añadir fotos. Cierra la ficha con la X para seguir.','camera'],
  ['#routeSun','Desliza la hora','Arrastra el círculo de la barra hacia la derecha. Mira el mapa. El amarillo indica sol y el azul indica sombra.','sun'],
  ['.planner .row:has(button[aria-pressed])','Prueba «Más corta»','Esta ruta sale de Sol. Toca «Más corta» y mira los minutos. Después toca «Más sombra» para comparar. Puedes cambiar las calles en Origen y Destino.','route'],
  ['#nav button:nth-child(3)','Toca «Misiones»','Busca la bandera en la barra de navegación. Toca el botón marcado para abrir la lista de retos.','target'],
  ['.tabs button:nth-child(2)','Toca «Pendientes»','Encima de las tarjetas hay tres pestañas. Toca la del medio para ver las misiones que te quedan.','target'],
  ['#mission0','Abre «Guarda una fuente»','Cada dibujo es una misión. Toca el dibujo de la gota o el título de la tarjeta para leer las instrucciones.','droplet'],
  ['#mission0 .action','Toca «Empezar»','El botón está debajo de las instrucciones. Al tocarlo volverás al mapa y verás la lista de fuentes.','target'],
  ['#list .save:not(.saved)','Guarda una fuente','Toca el marcador a la derecha del nombre. Se rellenará y ganarás 50 puntos. Si prefieres dejarlo para luego, pulsa «Siguiente».','bookmark'],
  ['#nav button:nth-child(3)','Vuelve a «Misiones»','Toca otra vez la bandera para comprobar qué retos has terminado.','target'],
  ['.tabs button:nth-child(3)','Toca «Completadas»','Es la última pestaña. Aquí puedes consultar los retos que ya te han dado puntos.','check'],
  ['#nav button:first-child','Toca «Mapa» para volver','Para hacer otro reto, abre Misiones, toca Pendientes y elige otra tarjeta. Si necesitas ayuda, toca el botón «?».','map']
 ]
 const steps=originals.map(row=>[...row])
 function history(){
  try{const a=JSON.parse(read(key)||'[]');return Array.isArray(a)?a:[]}catch{return []}
 }
 function remember(){
  const list=history()
  if(network)write(key,JSON.stringify([network,...list.filter(v=>v!==network)].slice(0,32)))
  write(key+'.seen','1')
  write(key+'.step',null,true)
 }
 async function init(){
  const busy=()=>{used=true}
  for(const event of ['pointerdown','keydown','wheel'])window.addEventListener(event,busy,{capture:true,once:true})
  try{
   let salt=read(key+'.salt')
   if(!salt){
    salt=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('')
    write(key+'.salt',salt)
   }
   const response=await fetch('/api/guide',{method:'POST',headers:{'X-Guide-Key':salt},cache:'no-store',signal:AbortSignal.timeout(2400)})
   if(response.ok)network=(await response.json()).network||''
  }catch{}
  for(const event of ['pointerdown','keydown','wheel'])window.removeEventListener(event,busy,true)
  if(used||step!==-1||page!==0||$('modal').open)return
  const resume=Number(read(key+'.step',true))
  if(resume>=1&&resume<=steps.length){open(resume);return}
  if(network&&read(key+'.seen')&&!history().length){remember();return}
  if(network?history().includes(network):read(key+'.seen'))return
  open()
 }
 function open(n=0){
  if(step!==-1)return
  used=true
  root.hidden=false
  render(n)
 }
 function render(n){
  if(n>steps.length){close();return}
  if($('modal').open)$('modal').close()
  step=n
  if(n&&!snapshot){
   snapshot={page,routeFrom,routeTo,preferred,hour,showShade,solarDate,filter,saved,center:[...center],scale,scroll:panel.scrollTop,tab}
   showShade=true
   updateSun(14)
  }
  if(n)write(key+'.step',String(n),true)
  else write(key+'.step',null,true)
  if(n>=1&&n<=3){
   showPage(0)
   if(n===2){choose(3);center=[882,1050];scale=mobile()?1.2:2;layout()}
  }
  if(n===4){
   updateSun(14)
   routeFrom={name:'Puerta del Sol',xy:[862,1079],kind:'via'}
   preferred=true;showPage(1,1)
  }
  if(n===5||n===10)showPage(0)
  const done=data.done.includes(0)
  if(n)steps[n-1]=[...originals[n-1]]
  if(n===10&&done)steps[9][2]='¡Fuente guardada! Ya tienes los 50 puntos de esta misión. Toca la bandera para ver el resultado.'
  if(n===10&&!done)steps[9][2]='No has guardado ninguna fuente. El reto sigue pendiente. Toca la bandera para ver dónde consultar los resultados.'
  if(n>=6&&n<=8||n===11||n===12){
   showPage(2)
   tab=n===12?2:n===7||n===8?(done?0:1):0
   challenges(n===8?0:-1)
  }
  if(n===9){showPage(0);choose(3)}
  if(done&&n===6)steps[5]=['.tabs button:first-child','Toca «Todas»','Ya has guardado una fuente. Abre «Todas» para repasar esa misión junto a las pendientes.','target']
  if(done&&n===8)steps[7]=['#mission0 .action','Ya la completaste','Este botón ahora dice «Completada». En los retos pendientes, toca «Empezar» para iniciar la misión. Pulsa «Siguiente» para repasar el mapa.','check']
  if(done&&n===9)steps[8]=['#list .save','Busca el marcador','Un marcador relleno indica que guardaste esa fuente. Ya has ganado los puntos de esta misión. Pulsa «Siguiente».','bookmark']
  if(n===12&&!data.done.length)steps[11][2]='Aún no has terminado ningún reto. Para probarlo después, toca Misiones, Pendientes y «Guarda una fuente».'
  if(n===12&&data.done.length)steps[11][2]='Has completado '+data.done.length+' de 6 misiones. Toca «Mapa» para salir. Puedes repetir la guía con el botón «?».'

  const [selector,title,copy,ic]=steps[n-1]||['','Madrid a la sombra','Toca lo que se ilumina para practicar. Si solo quieres mirar, pulsa «Siguiente». Puedes repetir la guía con el botón «?».','sun']
  root.classList.toggle('welcome',!n)
  root.classList.toggle('practice',n===3||n===4||n===8||n===9||n===12)
  card.scrollTop=0
  card.innerHTML=`${n?'':'<div class="guideArt"></div>'}
   <div class="guideInner">
   <div class="row between"><span class="guideLabel">${icon(ic)}${n?'Paso '+n+' de '+steps.length:'Guía de EcoSombra'}</span><button class="guideSkip" data-do="close">${n?'Salir':'Saltar'} ${icon('x')}</button></div>
   ${n?'<div class="guideProgress">'+steps.map((_,i)=>'<i class="'+(i<n?'passed':'')+'"></i>').join('')+'</div>':''}
   <h2 tabindex="-1" id="guideTitle">${title}</h2><p id="guideText">${copy}</p>
   <div role="status" id="guideHint"></div>
   <div class="guideActions">${n?'<button data-do="back">Atrás</button>':''}<button data-do="next">${!n?'Empezar':n===steps.length?'Terminar':'Siguiente'} ${icon(n===steps.length?'check':'arrow')}</button></div></div>`
  target=selector?document.querySelector(selector):null
  if(n===2&&!target)target=document.querySelector('#list .item .desc')
  if(target&&panel.contains(target)){
   const box=panel.getBoundingClientRect(),r=target.getBoundingClientRect()
   const lead=n===8?Math.min(r.top-$('mission0').getBoundingClientRect().top,box.height-r.height-20):0
   panel.scrollTop+=r.top-box.top-lead-10
  }
  place()
  $('guideTitle').focus({preventScroll:true})
 }
 function close(){
  remember()
  step=-1;root.hidden=true;target=null
  if($('modal').open)$('modal').close()
  if(snapshot){
   const s=snapshot;snapshot=null
   routeFrom=s.routeFrom;routeTo=s.routeTo;preferred=s.preferred;showShade=s.showShade;solarDate=s.solarDate;updateSun(s.hour)
   showPage(s.page)
   if(s.page===0){saved=s.saved;filter=s.filter;toggle(false)}
   if(s.page===2&&s.tab){tab=s.tab;challenges()}
   center=s.center;scale=s.scale;layout();panel.scrollTop=s.scroll
  }
  help.focus({preventScroll:true})
 }
 function place(){
  if(step<0)return
  if(step)target=document.querySelector(steps[step-1][0])||(step===2?document.querySelector('#list .item .desc'):null)
  ring.hidden=!target
  ring.classList.toggle('tap',step===1||step===2||step>=5&&step!==7&&!(data.done.includes(0)&&(step===8||step===9)))
  const w=innerWidth,h=innerHeight,g=12
  const fit=(x,max)=>Math.max(g,Math.min(x,max-g))
  const b=card.offsetWidth
  card.style.maxHeight=(h-2*g)+'px'
  let x=(w-b)/2,y=(h-card.offsetHeight)/2
  if(target){
   const r=target.getBoundingClientRect(),p=5
   let top=Math.max(2,r.top-p),bottom=Math.min(h-2,r.bottom+p)
   if(panel.contains(target)){
    const a=panel.getBoundingClientRect()
    top=Math.max(top,a.top);bottom=Math.min(bottom,a.bottom)
   }
   Object.assign(ring.style,{left:r.left-p+'px',top:top+'px',width:r.width+2*p+'px',height:Math.max(0,bottom-top)+'px'})
   ring.classList.toggle('fromLeft',r.right>w-40)
   x=fit(r.left+(r.width-b)/2,w-b)
   if(w-r.right>b+32||r.left>b+32){
    x=w-r.right>b+32?r.right+20:r.left-b-20
    y=fit((top+bottom-card.offsetHeight)/2,h-card.offsetHeight)
   }else{
    const below=h-bottom>=top,space=(below?h-bottom:top)-g-16
    card.style.maxHeight=Math.max(128,space)+'px'
    y=fit(below?bottom+16:top-card.offsetHeight-16,h-card.offsetHeight)
   }
  }
  card.style.left=x+'px';card.style.top=y+'px'
 }
 function refresh(){if(step>=0){cancelAnimationFrame(frame);frame=requestAnimationFrame(place)}}
 function hint(text){$('guideHint').textContent=text;refresh()}
 card.onclick=e=>{
  const action=e.target.closest('button')?.dataset.do
  if(action==='close')close()
  if(action==='back')render(step-1)
  if(action==='next')render(step+1)
 }
 function allowed(el){
  if(card.contains(el)||$('modal').open&&$('modal').contains(el))return true
  if(step===2||step>=5)return !!target?.contains(el)
  return !!el.closest(steps[step-1]?.[0]||'#guideCard')
 }
 function guard(e){
  if(step<0)return
  if(e.type==='click'&&step>=5&&target?.contains(e.target)){
   e.stopImmediatePropagation();e.preventDefault()
   if(step===9&&!data.done.includes(0)){
    const id=Number(target.closest('[data-id]').dataset.id)
    if(!data.favorites.includes(id))favorite(id)
   }
   if(step===steps.length){close();showPage(0);return}
   render(step+1)
   return
  }
  if(allowed(e.target))return
  e.stopImmediatePropagation();if(e.cancelable)e.preventDefault()
 }
 for(const evt of ['pointerdown','click','wheel','touchstart'])document.addEventListener(evt,guard,{capture:true,passive:false})
 document.addEventListener('click',e=>{
  if(step<1||card.contains(e.target))return
  if(step===1&&e.composedPath().includes($('filters'))&&filter===3)render(2)
  if(step===4&&e.target.closest('button[aria-pressed]'))hint(preferred?'La ruta da prioridad a la sombra.':'Ahora ves la ruta más corta.')
 })
 document.addEventListener('input',e=>{
  if(step===3&&e.target.matches('input[type=range]'))hint('Así se vería el mapa a las '+clock(hour)+'.')
 })
 document.addEventListener('keydown',e=>{
  if(step<0||$('modal').open)return
  if(e.key==='Escape'){e.preventDefault();close();return}
  if(e.key==='Tab'){
   const nodes=[...card.querySelectorAll('button'),...document.querySelectorAll('header button,main button,main input')].filter(el=>allowed(el)&&el.getClientRects().length&&!el.disabled)
   const i=nodes.indexOf(document.activeElement)
   e.preventDefault();nodes[(i+(e.shiftKey?-1:1)+nodes.length)%nodes.length]?.focus({preventScroll:true})
  }
 })
 $('modal').addEventListener('close',()=>{if(step===2&&page!==0){snapshot=null;close();return}if(step===2){hint('¡Bien! Ahora toca «Siguiente».');card.querySelector('[data-do=next]').focus()}})
 window.addEventListener('resize',refresh)
 panel.addEventListener('scroll',refresh)
 if('ResizeObserver' in window)new ResizeObserver(refresh).observe(card)
 if('MutationObserver' in window)new MutationObserver(refresh).observe(document.querySelector('main'),{childList:true,subtree:true})
 window.addEventListener('load',init,{once:true})
 return {open:()=>open(),missions:()=>open(6)}
})()
