const tasks=[
 ['droplet','Guarda una fuente','Busca una fuente de agua y guárdala para tu próxima salida.',3],
 ['trees','Paseo a la sombra','Consulta la ruta con más sombra hacia un parque.',2],
 ['landmark','Un lugar fresco','Abre la ficha de una biblioteca y lee las recomendaciones.',1],
 ['thermometer','Termómetro de barrio','Registra la temperatura de un sensor portátil en la zona piloto.'],
 ['bolt','Detecta una incidencia','Anota una fuga de energía o un desperfecto en un espacio público.'],
 ['camera','Retrata la sombra','Fotografía un rincón con sombra sin personas ni matrículas.']
]
// Seis dibujos a dos tintas, con tramas de impresión.
const prints=[
 '<path fill="#2575cf" d="M66 3Q48 33 37 52a33 33 0 1 0 58 2Z"/><path d="M48 54q-13 25 12 32" stroke="#fcf6da" stroke-width="7" fill="none"/><path d="M25 86q37 28 72 0l-7 12q-26 16-57 0Z" fill="#162927"/>',
 '<circle cx="87" cy="33" r="22" fill="#ff642a"/><path d="M16 82q21 2 44-1l-2-29h-7q-31 13-38-10Q9 25 29 18q19-22 39-2 23 0 26 18 2 20-25 20l-1 26 42 13-53 9Z" fill="#1b6240"/><path d="M45 31l17 15 13-19-13 11Z" fill="#fbf8eb"/>',
 '<path fill="#f06436" d="M8 33 58 6l51 24v64H8Z"/><path d="M8 33h55v61H8z" fill="#fcaa5b"/><path d="M22 94V64a13 13 0 0 1 26 0v30h15V33l46-3v64Z" fill="#263835"/><path d="M71 45v18m13-19v18m13-19v18" stroke="#fcefcc" stroke-width="6"/>',
 '<circle cx="67" cy="55" r="41" fill="#ffb629"/><g transform="rotate(19 55 56)"><path d="M27 72V23a15 15 0 0 1 30 0v49a22 22 0 1 1-30 0" fill="#fff5d9" stroke="#1b3435" stroke-width="5"/><path d="M42 35v46" stroke="#fc5425" stroke-width="9"/><circle cx="42" cy="86" r="12" fill="#fc5425"/><path d="M63 28h20M63 44h11M63 60h20" stroke="#1b3435" stroke-width="5"/></g>',
 '<path d="M8 26h97v67H8Z" fill="#174438"/><path fill="#91b894" d="M14 33h85v40H14Z"/><path fill="#ffb52e" stroke="#172c25" stroke-width="3" d="M80 5 31 63h22l-9 44 43-59H67Z"/>',
 '<path d="M16 41h93v54H16Z" fill="#1e6db0"/><path d="M10 28h28l6-14h28l6 14h25v55H10Z" fill="#1b3435"/><circle cx="57" cy="55" r="23" fill="#fbf6df"/><circle cx="57" cy="55" r="16" fill="#1e6db0"/><circle cx="63" cy="49" r="6" fill="#fff"/><path d="M17 37h15" stroke="#ff6c30" stroke-width="5"/>'
]
function scene(i){
 return `<svg class="scene" aria-hidden="true" viewBox="0 0 120 112"><defs><pattern id="screen${i}" width="3" height="3" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".7" fill="#123" opacity=".25"/></pattern></defs>${prints[i]}<path d="M8 72h100v32H8Z" fill="url(#screen${i})"/></svg>`
}
let tab=0
function achieve(i){
 if(data.done.includes(i))return
 data.done.push(i);persist();notify('Misión completada · +50 pts')
}
const instructions=[
 'Pulsa «Empezar». En la lista de fuentes, toca el marcador que hay a la derecha del nombre. Cuando se rellene, la fuente estará guardada.',
 'Pulsa «Empezar», toca un parque y elige «Ver rutas». Selecciona «Más sombra» a una hora con luz solar.',
 'Pulsa «Empezar» y toca una biblioteca del mapa o de la lista para abrir su ficha.',
 'Pulsa «Empezar», escribe la temperatura de tu sensor en grados y toca «Comprobar GPS y registrar».',
 'Pulsa «Empezar», elige lo que has visto y toca «Comprobar GPS y registrar».',
 'Pulsa «Empezar», elige una foto sin personas ni matrículas y toca «Comprobar GPS y registrar».'
]
function expandTask(i){
 const btn=$('missionTitle'+i),detail=$('missionInfo'+i)
 detail.hidden=!detail.hidden
 btn.setAttribute('aria-expanded',String(!detail.hidden))
 if(!detail.hidden)detail.scrollIntoView({block:'nearest'})
}
function challenges(expanded=-1){
 panel.innerHTML=`<div class="page">
 <div class="missionTop"><div><h1>Misiones</h1><p>Guardián del Clima · Nivel ${1+Math.floor(points()/100)}</p></div>
 <div class="meter"><div class="row between"><b>${data.done.length} de 6 completadas</b><b>${points()} pts</b></div><div class="segments">${tasks.map((_,i)=>'<span class="'+(i<data.done.length?'fill':'')+'"></span>').join('')}</div></div></div>
 <button class="missionHelp" onclick="ecoGuide.missions()">${icon('target')} ¿Cómo se hace una misión?</button>
 <div class="tabs">${['Todas','Pendientes','Completadas'].map((s,i)=>`<button aria-pressed="${tab===i}" onclick="tab=${i};challenges()">${s}</button>`).join('')}</div>
 <div class="cards">${tasks.map(([ic,title,body],i)=>{
 const done=data.done.includes(i)
 if(tab===1&&done||tab===2&&!done)return ''
 return `<article id="mission${i}" onclick="if(!event.target.closest('button'))expandTask(${i})">${scene(i)}<div class="inside">
 <h2><button class="missionTitle" id="missionTitle${i}" aria-expanded="${expanded===i}" aria-controls="missionInfo${i}" onclick="expandTask(${i})">${title}<span aria-hidden="true"></span></button></h2>
 <p>${body}</p><div id="missionInfo${i}" class="missionInfo" ${expanded===i?'':'hidden'}>${done?'Ya has conseguido los 50 puntos de esta misión. ':''}${instructions[i]}</div>
 <div class="row"><button class="action" onclick="begin(${i})" ${done?'disabled':''}>${done?'Completada'+icon('check'):'Empezar'}</button><span class="reward">${i<3?'':'GPS · '}50 pts</span></div></div></article>`
 }).join('')||'<p>'+(tab===2?'Todavía no has completado ninguna misión.':'¡Has completado las seis misiones!')+'</p>'}</div>
 <p class="footnote">Las actividades de barrio se registran en este dispositivo. Las fotos y las incidencias no se envían a terceros.</p></div>`
}
function begin(i){
 if(i<3){showPage(0);choose(tasks[i][3]);notify(tasks[i][2]);return}
 const fields=[
 '<label>Temperatura <input required name="value" type="number" step="0.1" min="-30" max="60" placeholder="°C"></label>',
 '<select name="value"><option>Climatización con puertas abiertas</option><option>Luces encendidas de día</option><option>Fuente averiada</option><option>Árbol dañado</option></select>',
 '<input required name="photo" type="file" accept="image/*" capture="environment" onchange="previewPhoto(this)"><img id="photo" alt="Vista previa" hidden>'
 ]
 dialog(tasks[i][1],`<form class="stack" onsubmit="register(event,${i})"><p>${tasks[i][2]}</p>${fields[i-3]}<p>Usaremos el GPS para comprobar que estás en la zona piloto. Solo se guardará el registro local con la hora y el lugar de referencia más cercano. La foto se descarta al terminar.</p><p role="status" id="status"></p><button class="primary">Comprobar GPS y registrar</button></form>`)
}
function previewPhoto(input){
 const img=$('photo')
 img.hidden=true
 if(!input.files.length)return
 const url=URL.createObjectURL(input.files[0])
 img.onload=()=>{img.hidden=false;URL.revokeObjectURL(url)}
 img.onerror=()=>{URL.revokeObjectURL(url);input.value='';$('status').textContent='Selecciona una imagen válida.'}
 img.src=url
}
function register(event,i){
 event.preventDefault()
 const form=event.target,status=$('status'),button=form.querySelector('button')
 if(i===5&&$('photo').hidden){status.textContent='Espera a que se cargue la foto.';return}
 const value=i===5?'Foto revisada en pantalla':form.elements.value.value+(i===3?' °C':'')
 if(!navigator.geolocation){status.textContent='El GPS necesita HTTPS.';return}
 status.textContent='Buscando tu ubicación…';button.disabled=true
 const fail=msg=>{status.textContent=msg;button.disabled=false}
 navigator.geolocation.getCurrentPosition(({coords})=>{
 if(!form.isConnected||!$('modal').open)return
 const xy=project(coords.latitude,coords.longitude)
 if(distance(xy,[862,1079])>500)return fail('Estás fuera de la zona piloto del centro de Madrid.')
 if(coords.accuracy>120)return fail('La precisión del GPS es insuficiente. Vuelve a intentarlo.')
 const near=places.slice().sort((a,b)=>distance(xy,a.xy)-distance(xy,b.xy))[0]
 data.logs??={}
 data.logs[i]={value,time:Date.now(),near:near.name}
 $('modal').close();achieve(i);challenges()
 },()=>fail('No se pudo acceder al GPS. Revisa el permiso de ubicación.'),{timeout:10000,enableHighAccuracy:true})
}
function ranking(){
 panel.innerHTML=`<div class="page narrow"><p>Madrid · Demostración</p><h1>Ranking de barrios</h1><p>Tus puntos cuentan para Sol. Los demás resultados son de ejemplo.</p><div class="board">${[['Cortes',220],['Justicia',150],['Palacio',95],['Sol · Tú',points()]].sort((a,b)=>b[1]-a[1]).map(([n,s],i)=>`<div class="row ${n.includes('Tú')?'mine':''}"><span>${i+1}</span><div class="bar"><b>${n}</b><div style="width:${100*s/300}%"></div></div><strong>${s} pts</strong></div>`).join('')}</div></div>`
}
