const localNotes='eco-notas-madrid',api='/api/avisos'
let reports=[],shared=false,ready=false,loading=false
const statuses=['Comentario','Sin agua','Fuente rota','Funciona de nuevo','Sombra de árboles','Sin sombra','Acceso cerrado','Acceso abierto','Otra incidencia','Árboles talados','Pavimento dañado']
const closed=[1,2,6,8,9,10]
const validKey=key=>typeof key==='string'&&/^(p\d{1,3}|z\d{1,4}_\d{1,4})$/.test(key)
function latest(key){return reports.find(r=>r.key===key&&[1,2,3,6,7,8,9,10].includes(r.status)&&Date.now()-r.time<7*86400000)}
function reportClass(id){const note=latest('p'+id);return note&&closed.includes(note.status)?'warning':''}
function reportText(id){
 const note=latest('p'+id)
 return note?'<small class="flag">'+statuses[note.status]+' · Aviso vecinal</small>':''
}
function areaPins(){
 if(page!==0||filter||saved||query)return ''
 const keys=new Set(reports.map(r=>r.key).filter(k=>validKey(k)&&k.startsWith('z')))
 return Array.from(keys,k=>{
  const xy=k.slice(1).split('_').map(Number)
  return `<button class="pin memo" aria-label="Comentarios de la zona" data-xy="${xy}" onclick="area([${xy}])"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><path d="M3 4H21V17H11L6 21V17H3ZM7 9H17M7 13H14"/></svg></button>`
 }).join('')
}
function area(xy){
 const point=xy.map(n=>Math.max(0,Math.round(n)))
 if(point[0]>=2400||point[1]>=1800)return
 const near=places.slice().sort((a,b)=>distance(a.xy,point)-distance(b.xy,point))[0]
 dialog('Punto del mapa','<p>A '+fmt(distance(near.xy,point)*3.104)+' de '+near.name+'</p><div class="box">'+pointInfo(point)+'</div>')
 attachComments('z'+point.join('_'),point,0)
}
async function loadReports(){
 if(loading)return
 loading=true
 try{
  if(!['http:','https:'].includes(location.protocol))throw Error()
  const res=await fetch(api,{cache:'no-store',signal:AbortSignal.timeout(4500)})
  if(!res.ok)throw Error()
  const incoming=await res.json()
  if(!Array.isArray(incoming))throw Error()
  reports=incoming;shared=true
 }catch{
  if(shared){loading=false;return}
  try{reports=JSON.parse(localStorage.getItem(localNotes)||'[]')}catch{reports=[]}
 }
 ready=true;loading=false
 if(page===0&&$('list'))listing()
 if($('reportForm')?.dataset.pending)attachComments(...pendingThread)
}
let pendingThread
function attachComments(key,xy,type){
 pendingThread=[key,xy,type]
 const list=reports.filter(n=>n.key===key)
 const section=$('reportForm')||document.createElement('section')
 section.id='reportForm'
 $('modal').querySelector('.stack').append(section)
 if(!ready){section.dataset.pending=1;section.textContent='Consultando avisos…';return}
 delete section.dataset.pending
 const options=type===3?[0,1,2,3,8]:type===0?[0,1,2,3,4,5,6,7,8,9,10]:[0,4,5,6,7,8,9,10]
 section.innerHTML=`<h3>Avisos y comentarios (${list.length})</h3>
 <div class="history">${list.map(n=>`<div><b>${statuses[n.status]}</b><small>${new Date(n.time).toLocaleString('es-ES',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Madrid'})}</small><p>${escapeText(n.body)}</p></div>`).join('')}</div>
 <form><select name="status" aria-label="Tipo de aviso">${options.map(n=>'<option value="'+n+'">'+statuses[n]+'</option>').join('')}</select>
 <textarea name="body" aria-label="Comentario" maxlength="400" placeholder="¿Qué has observado?"></textarea>
 <label class="attach">${icon('camera')}<span>Añadir fotos</span><input type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" multiple></label>
 <div class="preview"></div><small>Evita caras y matrículas. Se eliminan los metadatos de ubicación.</small>
 <small>${shared?'Aviso público durante un máximo de 30 días. No incluyas datos personales.':'Solo se guardará en este navegador.'} Avisos sin verificar. No se envían al Ayuntamiento.</small>
 <p role="status"></p><button type="submit" class="primary send">${shared?'Publicar aviso':'Guardar en este dispositivo'}</button><div class="examples">${examplePair(type,0)}</div></form>`
 section.querySelectorAll('.history>div').forEach((el,i)=>{if(list[i].photos?.length)el.append(thumbnails(list[i].photos))})
 const photos=photoFields(section.querySelector('form'),type)
 section.querySelector('form').onsubmit=async e=>{
  e.preventDefault()
  const form=e.target,btn=form.querySelector('.send'),msg=form.querySelector('[role=status]')
  const draft={key,photos,status:+form.elements.status.value,body:form.elements.body.value.trim()}
  if(!draft.status&&!draft.body&&!photos.length){msg.textContent='Escribe un comentario o elige una incidencia.';return}
  btn.disabled=true
  try{
   if(shared){
    const res=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(draft)})
    if(res.status===429){btn.disabled=false;msg.textContent="Espera cinco segundos antes de publicar otro aviso.";return}
    if(!res.ok)throw Error()
    reports=await res.json()
   }else{
    const next=[{...draft,time:Date.now()},...reports].slice(0,500)
    localStorage.setItem(localNotes,JSON.stringify(next));reports=next
   }
   if(page===0)listing()
   if(form.isConnected){
    attachComments(key,xy,type)
    section.querySelector('[role=status]').textContent=shared?'Aviso publicado.':'Aviso guardado.'
    section.scrollIntoView({block:'nearest'})
   }
  }catch{btn.disabled=false;msg.textContent='No se ha podido guardar. Inténtalo de nuevo.'}
 }
}
setInterval(()=>{if(shared&&!document.hidden&&!$('modal').open&&page===0)loadReports()},60000)
