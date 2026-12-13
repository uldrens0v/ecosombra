const $=id=>document.getElementById(id)
$('modal').addEventListener('close',()=>{$('modal').replaceChildren()})
const types=[
 ['Todos','layout-grid','#007b55','#e5f6ed','Todos'],
 ['Refugios','landmark','#bb481c','#ffe8d7','Refugio interior'],
 ['Parques','trees','#146548','#deefcf','Parque'],
 ['Fuentes','droplet','#155ebe','#dfedfc','Fuente de agua']
]
const places=[
 ['Jardines de Sabatini',2,584,947],['Biblioteca Iván de Vargas',1,698,1184],
 ['Fuente junto a Sol',3,912,1086],['Fuente de Callao',3,769,975],
 ['Jardines del Thyssen',2,1104,1090],['Fuente de Correos',3,1194,986],
 ['Parque del Retiro',2,1422,1148],['Biblioteca Eugenio Trías',1,1540,1084],
 ['Biblioteca Escuelas Pías',1,878,1398],['Biblioteca Nacional de España',1,1241,833],
 ['Fuente de Cabestreros',3,858,1347],['Fuente de Santa Isabel',3,1076,1343],
 ['Jardines del COAM',2,997,818],['Parque de las Vistillas',2,500,1289],
 ['Biblioteca Mario Vargas Llosa',1,985,734],['Jardines de Lepanto',2,624,1059],
 ['Fuente de Ópera',3,715,1033],['Fuente de la zona de Gran Vía',3,875,998],
 ['Fuente del barrio de las Letras',3,1045,1275],['Fuente del entorno de la Villa',3,704,1153],
 ['Jardines del Descubrimiento',2,1263,793],['Jardines del Arquitecto Ribera',2,964,744],
 ['Jardín de la plaza de Santa Ana',2,928,1183],['Fuente de las Esfinges',3,1415,1118],
 ['Fuente de la zona de Las Cortes',3,1049,1132],['Fuente del entorno de Tirso de Molina',3,862,1242],
 ['Fuente del entorno de la Luna',3,815,901],['Parque de Atenas',2,454,1152],
 ['Parque de la Cornisa',2,547,1330],['Biblioteca Pedro Salinas',1,664,1424],
 ['Jardines del Campo del Moro',2,480,1036],['Biblioteca Conde Duque',1,666,670]
].map(([name,type,x,y],id)=>({name,type,xy:[x,y],id}))
const nav=[['map','Mapa'],['route','Rutas'],['target','Misiones'],['trophy','Ranking']]
const panel=$('panel'),map=$('map'),mobile=()=>innerWidth<=840
let origin=[862,1079],center=[862,1079],scale=1,page=0,filter=0,saved=false,query='',active=-1,gps=false,drag,timer
let data={favorites:[],done:[]}
try{data=JSON.parse(localStorage.getItem("eco-madrid-v1"))||data}catch{}
const points=()=>data.done.length*50
function persist(){try{localStorage.setItem("eco-madrid-v1",JSON.stringify(data))}catch{};$('score').textContent=points()}
function notify(msg){clearTimeout(timer);$('toast').textContent=msg;$('toast').style.display='block';timer=setTimeout(()=>$('toast').style.display='',3600)}
function dialog(title,html){
 $('modal').innerHTML='<div class="stack"><div class="row between"><h2>'+title+'</h2><button aria-label="Cerrar" onclick="$(\'modal\').close()">'+icon('x')+'</button></div>'+html+'</div>'
 $('modal').showModal()
}
function style(t){return 'style="--color:'+types[t][2]+';--bg:'+types[t][3]+'"'}
const fmt=m=>m>=1000?(m/1000).toFixed(1).replace('.',',')+' km':Math.round(m)+' m'
const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
function nearby(){
 return places.filter(p=>(!filter||p.type===filter)&&(!saved||data.favorites.includes(p.id))&&normalize(p.name+' '+types[p.type][4]).includes(normalize(query))).sort((a,b)=>distance(origin,a.xy)-distance(origin,b.xy))
}
function position([x,y],w,h){return 'left:'+((x-center[0])*scale+w/2)+'px;top:'+((y-center[1])*scale+h/2)+'px;'}
function layout(){
 if(map.hidden)return
 let w=map.clientWidth,h=map.clientHeight
 scale=Math.max(scale,w/2400,h/1800)
 center=center.map((a,i)=>Math.min([2400,1800][i]-[w,h][i]/2/scale,Math.max(a,[w,h][i]/2/scale)))
 const meters=scale>1.8?100:scale>.85?200:500
 $('ruler').textContent=meters+' m'
 $('ruler').style.width=meters/3.104*scale+'px'
 map.classList.toggle('far',scale<.7)
 $('plane').style.transform='translate('+(w/2-center[0]*scale)+'px,'+(h/2-center[1]*scale)+'px) scale('+scale+')'
 // Mantener los símbolos completos y fuera de los controles del mapa.
 const base=map.getBoundingClientRect()
 const controls=['filters','tools','cta','ruler','compass'].map(id=>$(id).getBoundingClientRect()).filter(r=>r.width)
 for(const el of $('markers').children){
  const xy=el.dataset.xy.split(',').map(Number)
  el.style.cssText=position(xy,w,h)+(el.dataset.color||'')
  if(!el.matches('.pin:not(.selected),.hood'))continue
  const x=(xy[0]-center[0])*scale+w/2,y=(xy[1]-center[1])*scale+h/2
  const dx=el.matches('.hood')?el.textContent.length*4:19
  el.hidden=x<dx||x>w-dx||y<19||y>h-24||controls.some(r=>
   x+dx>r.left-base.left&&x-dx<r.right-base.left&&y+19>r.top-base.top&&y-19<r.bottom-base.top)
 }
}
function markers(){
 let html=scale<.7?'':[[854,1106,'PUERTA DEL SOL'],[712,994,'ÓPERA'],[752,1135,'PLAZA MAYOR'],[840,839,'MALASAÑA'],[1100,901,'RECOLETOS'],[981,1186,'LAS LETRAS'],[1203,1014,'CIBELES'],[942,939,'GRAN VÍA'],[986,866,'CHUECA'],[704,1253,'LA LATINA'],[912,1348,'LAVAPIÉS'],[1370,1174,'EL RETIRO'],[1171,1386,'ATOCHA']].map(([x,y,n])=>'<span class="hood" data-xy="'+[x,y]+'">'+n+'</span>').join('')
 if(page===1){
  const to=routeTo?'<div class="pin selected destination" data-xy="'+routeTo.xy+'">B</div>':''
  $('markers').innerHTML=html+to+'<div class="pin selected departure" data-xy="'+startPoint().xy+'">A</div>'
  layout();return
 }
 for(const p of nearby()){
  let t=types[p.type]
  html+='<button class="pin '+reportClass(p.id)+' kind'+p.type+' '+(p.id===active?'selected':'')+'" data-id="'+p.id+'" data-color="--color:'+t[2]+'" data-xy="'+p.xy+'" title="'+p.name+'" aria-label="'+p.name+'" onclick="details('+p.id+')">'+icon(t[1])+'</button>'
 }
 $('markers').innerHTML=html+areaPins()+'<div class="here" data-xy="'+origin+'"></div>'
 layout()
}
function zoom(f){scale=Math.max(.18,Math.min(6,scale*f));layout()}
map.onwheel=e=>{if(!e.target.closest('#filters'))zoom(e.deltaY<0?1.12:.9)}
map.onpointerdown=e=>{if(!e.target.closest('button,a,#filters')){map.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,...center]}}
map.onpointermove=e=>{if(drag) {center=[drag[2]+(drag[0]-e.clientX)/scale,drag[3]+(drag[1]-e.clientY)/scale];layout()}}
map.onpointerup=e=>{
 if(!drag||Math.hypot(e.clientX-drag[0],e.clientY-drag[1])>5||page>1)return
 const b=map.getBoundingClientRect()
 const xy=[Math.round(center[0]+(e.clientX-b.left-b.width/2)/scale),Math.round(center[1]+(e.clientY-b.top-b.height/2)/scale)]
 pinPoint(xy)
}
map.onlostpointercapture=()=>drag=null
window.onresize=layout
function locate(){
 if(!navigator.geolocation)return notify('El GPS requiere una conexión segura.')
 navigator.geolocation.getCurrentPosition(({coords})=>{
 let xy=project(coords.latitude,coords.longitude)
 if(xy[0]<10||xy[0]>2390||xy[1]<10||xy[1]>1790)return notify('Estás fuera de la zona piloto de Madrid. Se conserva el origen actual.')
 origin=xy;gps=true;routeFrom=null;if(page===1)routes(active,preferred);else if(page===0)showPage(0);notify('Ubicación actualizada')
 },()=>notify('No se pudo acceder al GPS. Se conserva el origen actual.'),{timeout:8000})
}
function favorite(id){
 let a=data.favorites,i=a.indexOf(id)
 if(i<0)a.push(id);else a.splice(i,1)
 persist();listing()
 if(i<0&&places[id].type===3)achieve(0)
}
function focusPlace(target){
 document.querySelectorAll('.linked').forEach(el=>el.classList.remove('linked'))
 const id=target.closest('[data-id]')?.dataset.id
 if(id!==undefined)document.querySelectorAll('[data-id="'+id+'"]').forEach(el=>el.classList.add('linked'))
}
document.addEventListener('pointerover',e=>{if(e.pointerType==='mouse')focusPlace(e.target)})
document.addEventListener('focusin',e=>focusPlace(e.target))
function listing(){
 let items=nearby()
 $('list').innerHTML=items.map(({name,type,id,xy})=>{
 let fav=data.favorites.includes(id)
 return '<div class="row item" data-id="'+id+'"><div class="icon kind'+type+'" '+style(type)+'>'+icon(types[type][1])+'</div><button class="desc" onclick="details('+id+')">'+name+'<small>'+types[type][4]+'<span>'+fmt(distance(origin,xy)*3.104)+'</span></small>'+reportText(id)+'</button><button class="save '+(fav?'saved':'')+'" aria-label="Guardar '+name+'" aria-pressed="'+fav+'" onclick="favorite('+id+')">'+icon('bookmark')+'</button></div>'
 }).join('')||'<p style="padding:20px 0">No hay lugares con estos filtros.</p>'
 $('filters').innerHTML=types.map(([name,ic],i)=>'<button '+style(i)+' aria-pressed="'+(i===filter)+'" class="'+(i===filter?'on':'')+'" onclick="choose('+i+')">'+icon(ic)+name+'</button>').join('')
 markers()
}
function choose(i){filter=i;listing();panel.scrollTop=0}
function home(){
 panel.innerHTML=searchBox('home')+'<button class="weather" onclick="weather()"><span class="city">Madrid</span><strong id="temp">— °C</strong><small id="condition">Consultar tiempo</small></button><div class="row between"><h2 id="heading">Lugares cercanos</h2><button class="link" id="toggle" onclick="toggle()"></button></div><div id="list"></div>'
 panel.querySelector('[type=search]').value=query
 toggle(false);displayWeather();mountSun()
}
function toggle(change=true){
 if(change)saved=!saved
 $('heading').textContent=saved?'Guardados':'Lugares cercanos'
 $('toggle').innerHTML=icon(saved?'map':'bookmark')+(saved?'Todos':'Guardados')
 listing()
}
function details(id){
 const p=places[id]
 center=p.xy;layout()
 if(p.type===1)achieve(2)
 dialog(p.name,'<div class="row"><span class="icon" '+style(p.type)+'>'+icon(types[p.type][1])+'</span>'+types[p.type][4]+' · '+fmt(distance(origin,p.xy)*3.104)+' en línea recta</div><div class="box">'+pointInfo(p.xy)+'</div><p>'+['','Comprueba el horario y la climatización antes de ir. No se ha verificado su condición de refugio oficial.','Busca zonas arboladas y evita las horas de más calor.','Comprueba la señalización de agua potable y su estado antes de beber.'][p.type]+'</p><button class="primary" onclick="$(\'modal\').close();showPage(1,'+id+')">'+icon('route')+' Ver rutas</button>')
 attachComments('p'+id,p.xy,p.type)
}
let preferred=true
function routes(id,fresh=true){
 dismissSearch()
 preferred=fresh
 const p=typeof id==='number'?places[id]:id
 routeTo=p||null;active=routeTo
 const from=startPoint()
 const r=p?calculate(from.xy,p.xy,fresh):null
 if(fresh&&r&&p.type===2&&heights&&sun.rise>0)achieve(1)
 const gap=r?Math.max(distance(from.xy,r.path.at(-1)),distance(p.xy,r.path[0]))*3.104:0
 panel.innerHTML=`<div class="stack planner">
 <div class="row between"><h2>Planifica tu ruta</h2><button aria-label="Volver al mapa" onclick="showPage(0)">${icon('x')}</button></div>
 <div class="ends">${searchBox('from',from)}${searchBox('to',p)}
 <button class="swap" aria-label="Intercambiar origen y destino" onclick="swapEnds()" ${p?'':'disabled'}>${icon('swap')}</button></div>
 <div class="row between locationRow"><button class="link" onclick="locate()">${icon('locate-fixed')}Usar mi ubicación</button>${from.kind==='default'?'<small>Origen de ejemplo</small>':''}</div>
 ${p?`<div class="row"><button class="primary" aria-pressed="${fresh}" onclick="routes(active,true)">Más sombra</button><button class="primary" aria-pressed="${!fresh}" onclick="routes(active,false)">Más corta</button></div>
 ${r?`<div class="box" aria-live="polite"><h2>${Math.ceil(r.meters/75)} min · ${fmt(r.meters)}</h2><div class="row">${icon('trees')}${!heights?'Sin datos de altura':sun.rise<=0?'Sin sol directo':r.shade+' % de sombra estimada'}</div>${gap>25?'<small>El trazado termina en la red de calles. Puede haber hasta '+fmt(gap)+' entre un extremo y el punto elegido.</small>':''}</div>`:'<p>Los dos puntos coinciden en la red de calles. Elige otro origen o destino.</p>'}
 <div id="routeSun"></div>
 <p class="note">${p.kind==='via'||from.kind==='via'?'Para las calles se toma un punto intermedio. Toca el mapa para ajustarlo. ':''}Recorrido experimental. Comprueba los accesos. La sombra se estima sin árboles ni nubes.</p>`:
 '<div class="box"><b>¿Adónde quieres ir?</b><p>Busca una calle o un lugar del centro de Madrid, o toca el mapa para elegir los dos puntos.</p></div>'}
 </div>`
 panel.scrollTop=0
 $('line').innerHTML=r?'<polyline points="'+r.path.join(' ')+'" fill="none" stroke="white" stroke-width="9" vector-effect="non-scaling-stroke"/><polyline points="'+r.path.join(' ')+'" fill="none" stroke="#00815c" stroke-width="5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>':''
 if(!p){
  center=from.xy;scale=mobile()?1.06:1.55
  markers();return
 }
 mountSun()
 const pts=[from.xy,p.xy,...(r?.path||[])]
 const bounds=[0,1].map(i=>[Math.min(...pts.map(pt=>pt[i])),Math.max(...pts.map(pt=>pt[i]))])
 center=bounds.map(([lo,hi])=>(lo+hi)/2)
 scale=Math.max(.12,Math.min(3.2,(map.clientWidth-140)/(bounds[0][1]-bounds[0][0]+12),(map.clientHeight-85)/(bounds[1][1]-bounds[1][0]+12)))
 markers()
}
function escapeText(value){
 const el=document.createElement('span')
 el.textContent=value
 return el.innerHTML
}
function profile(){
 dialog('Guardián del Clima','<div class="box">'+points()+' puntos · Nivel '+(1+Math.floor(points()/100))+'<b>Insignias</b>'+ (data.done.map(i=>'<div class="row">'+icon(tasks[i][0])+tasks[i][1]+(data.logs?.[i]?" · "+escapeText(data.logs[i].value)+" · "+escapeText(data.logs[i].near)+" · "+new Date(data.logs[i].time).toLocaleString("es-ES"):"")+'</div>').join('')||'Completa tu primera misión para ganar una insignia.')+'</div><p>El progreso y los lugares guardados se conservan en este navegador. Las distancias de la lista son en línea recta desde '+(gps?'tu ubicación.':'el origen de ejemplo en Puerta del Sol.')+'</p>')
}
let meteo,coolest=''
function displayWeather(){
 if(!meteo||!$('temp'))return
 $('temp').textContent=Math.round(meteo.temperature_2m)+'°C'
 $('condition').textContent=(meteo.temperature_2m>=32?'Calor intenso':meteo.weather_code===0?'Despejado':meteo.weather_code<=3?'Nuboso':'Tiempo variable')+' · '+meteo.time.slice(-5)
}
function weather(){
 dialog('El tiempo en Madrid','<h2>'+$('temp').textContent+' · '+$('condition').textContent+'</h2><p>'+(meteo?'Datos de Open-Meteo para el centro de Madrid.'+coolest:'Sin conexión con el servicio meteorológico.')+'</p><p>En días de calor, evita los esfuerzos a mediodía, bebe agua y busca espacios frescos. Consulta los avisos oficiales antes de salir.</p><a href="https://www.aemet.es/es/eltiempo/prediccion/municipios/madrid-id28079" target="_blank" rel="noopener">Consultar AEMET</a>')
}
function showPage(n,id){
 $('toast').style.display='none'
 dismissSearch();page=n;active=-1;filter=0;query='';saved=false
 map.hidden=n>=2;panel.classList.toggle('full',n>=2)
 $('line').innerHTML=''
 $('nav').innerHTML=nav.map(([ic,name],i)=>'<button aria-current="'+(n===i?'page':'false')+'" class="'+(n===i?'on':'')+'" onclick="showPage('+i+')">'+icon(ic)+name+'</button>').join('')
 panel.classList.toggle('tall',n!==0)
 panel.scrollTop=0
 $('filters').style.display=$('cta').style.display=n===0?'flex':'none'
 if(n===0){center=gps?origin:mobile()?[866,1068]:[862,1079];scale=mobile()?1.06:1.55;home()}
 else if(n===1)routes(id===undefined?routeTo:id,preferred)
 else {tab=0;n===2?challenges():ranking()}

}

fetch('https://api.open-meteo.com/v1/forecast?latitude=40.4168&longitude=-3.7038&hourly=temperature_2m&forecast_days=2&current=temperature_2m,weather_code&timezone=Europe%2FMadrid')
.then(r=>r.json()).then(({current,hourly})=>{
 if(current&&current.time.slice(0,10)===new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Madrid'})){
 meteo=current;displayWeather()
 if(hourly){
 const hours=hourly.time.map((t,i)=>[t,hourly.temperature_2m[i]]).filter(([t,v])=>t>current.time&&t.slice(11,13)>='08'&&t.slice(11,13)<='19'&&Number.isFinite(v)).slice(0,12)
 const best=hours.sort((a,b)=>a[1]-b[1])[0]
 if(best)coolest=' La hora más fresca de las próximas 12 franjas diurnas es '+(best[0].slice(0,10)===current.time.slice(0,10)?'hoy':'mañana')+' a las '+best[0].slice(-5)+' ('+best[1]+' °C).'
 }
 if(meteo.temperature_2m>=32)notify('Calor intenso en Madrid. Evita el esfuerzo al sol.')
 }
}).catch(()=>{})
