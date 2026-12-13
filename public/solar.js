// Cada píxel de suelo se contrasta con el perfil de edificios hacia el sol.
// El mismo muestreo que en las rutas se hace fuera del hilo de la interfaz.
function shadeJob(){
 let grid
 self.onmessage=({data:{model,sun,version}})=>{
  if(model)grid=model
  const pixels=new Uint32Array(2400*1800)
  const offsets=[],thresholds=[]
  for(let d=1;d<=65&&d*sun.rise<160;d++){
   offsets.push(Math.round(sun.dy*d)*2400+Math.round(sun.dx*d))
   thresholds.push(1.5+d*sun.rise)
  }
  for(let i=0;i<grid.length;i++){
   if(grid[i]){pixels[i]=0x191c211b;continue}
   if(sun.rise<=0){pixels[i]=0x70492817;continue}
   pixels[i]=0x665acaff
   for(let j=0;j<offsets.length;j++){
    const u=i+offsets[j]
    if((i%2400<66||i%2400>2333)&&Math.abs(i%2400-u%2400)>65)break
    if(grid[u]>thresholds[j]){pixels[i]=0x94743c20;break}
   }
  }
  self.postMessage({pixels,version},[pixels.buffer])
 }
}
let shading,drawn=-1,showShade=true,renderDelay
const clock=h=>String(Math.floor(h)).padStart(2,'0')+':'+(h%1?'30':'00')
function paintGround(){
 if(!heights||!showShade||drawn===revision)return
 if(!shading){
  const url=URL.createObjectURL(new Blob(['('+shadeJob.toString()+')()'],{type:'text/javascript'}))
  shading=new Worker(url)
  URL.revokeObjectURL(url)
  shading.onmessage=({data:{pixels,version}})=>{
   if(version!==revision)return
   $('shade').getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(pixels.buffer),2400,1800),0,0)
   drawn=version
   $('shade').style.opacity=1
  }
  shading.postMessage({model:heights,sun,version:revision})
 }else shading.postMessage({sun,version:revision})
}
function direction(angle){return ['N','NE','E','SE','S','SO','O','NO'][Math.round(angle/45)%8]}
function renderSun(){
 const daylight=sun.alt>0
 const degrees=Math.round(sun.az)%360
 const desc=daylight?'Sol al '+direction(sun.az)+' · '+degrees+'°':'Sin sol directo'
 $('compass').innerHTML=`<svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
 <circle cx="32" cy="32" r="30" fill="#fbfaf3"/><circle cx="32" cy="32" r="21" stroke="#bbc4bc" fill="none" stroke-dasharray="2 3.5"/>
 <text x="32" y="12" font-size="10" text-anchor="middle" fill="#152721">N</text>
 <g transform="rotate(${degrees} 32 32)"><path d="M32 13v34m-5-7 5 7 5-7" stroke="#173837" stroke-width="2" fill="none"/>
 <circle cx="32" cy="13" r="6" fill="${daylight?'#fa6220':'#314361'}" stroke="#fff"/></g></svg>`
 $('compass').title=desc+' · La flecha apunta hacia la sombra'
 if($('sunInfo')){
  $('solarTime').textContent=clock(hour)
  $('sunInfo').textContent=!heights?'Cargando alturas…':daylight?desc+' · Altura '+Math.round(sun.alt)+'°':desc
  $('legend').hidden=!daylight||!showShade
 }
 $('shade').hidden=!showShade
 if(drawn!==revision&&showShade){
  clearTimeout(renderDelay)
  $('shade').style.opacity=.48
  renderDelay=setTimeout(paintGround,60)
 }
}
function adjustSun(value,commit=false){
 if(hour!==+value)updateSun(+value)
 if(commit&&page===1)routes(active,preferred)
}
function changeDate(value){
 if(!value||value<'2000-01-01'||value>'2099-12-31'){$('solarDay').value=solarDate;return}
 solarDate=value;updateSun(hour)
 if(page===1)routes(active,preferred)
}
function mountSun(){
 if(page===0)panel.querySelector('.weather').insertAdjacentHTML('afterend','<section id="routeSun"></section>')
 $('routeSun').innerHTML=`<div class="row between"><button class="sunToggle" aria-pressed="${showShade}" onclick="showShade=!showShade;this.setAttribute('aria-pressed',showShade);renderSun()">${icon('sun')}Sol y sombra<span></span></button><input id="solarDay" aria-label="Fecha en Madrid" type="date" min="2000-01-01" max="2099-12-31" value="${solarDate}" onchange="changeDate(this.value)"></div>
 <div class="row"><input type="range" min="6" max="22" step=".5" value="${hour}" aria-label="Hora en Madrid" oninput="adjustSun(this.value)" onchange="adjustSun(this.value,true)"><output id="solarTime"></output></div>
 <div class="row between"><button id="sunInfo" onclick="explainSun()"></button><span id="legend"><i></i>Sol <i></i>Sombra</span></div>
 ${page===0?'<p>Toca el mapa para consultar la sombra o dejar un aviso.</p>':''}`
 renderSun()
}
function explainSun(){
 const shadow=sun.alt>0?'Un edificio de 15 m proyectaría unos '+Math.round(15*3.104/sun.rise)+' m de sombra hacia el '+direction(sun.az+180)+'.':'A esta hora no hay sol directo.'
 dialog('Sol y sombra','<p>'+shadow+'</p><p>El norte está arriba. El círculo naranja indica la posición del sol. La flecha señala hacia dónde cae la sombra. La fecha y la hora son las de Madrid.</p><p>El azul indica sombra estimada a 1,5 m del suelo y el amarillo, exposición solar. Los edificios aparecen en gris. El cálculo usa alturas cartográficas y busca obstáculos hasta 202 m. No incluye árboles, nubes, toldos ni pendientes.</p>')
}
function pointInfo([x,y]){
 if(!heights||x<0||y<0||x>=2400||y>=1800)return 'Sin datos de altura en este punto.'
 const height=heights[y*2400+x]
 if(sun.alt<=0)return 'Sin sol directo a las '+clock(hour)+'.'
 if(height)return 'Edificio de unos '+height+' m. Proyectaría '+Math.round(height*3.104/sun.rise)+' m de sombra hacia el '+direction(sun.az+180)+'.'
 for(let d=1;d<=65;d++){
  const u=Math.round(x+sun.dx*d),v=Math.round(y+sun.dy*d)
  if(u<0||u>=2400||v<0||v>=1800)break
  const h=heights[v*2400+u]
  if(h>1.5+d*sun.rise)return 'Sombra estimada a las '+clock(hour)+'. La proyecta un edificio de unos '+h+' m de altura situado a '+Math.round(d*3.104)+' m al '+direction(sun.az)+'.'
 }
 return 'Sol directo estimado a las '+clock(hour)+'. No se han considerado árboles, nubes ni toldos.'
}
