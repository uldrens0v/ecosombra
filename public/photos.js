const captions=['Fuente rota','Fuente sin agua','Árboles talados','Banco con sombra','Acceso cerrado','Pavimento dañado']
function examplePair(type,status){
 const pair=({1:1,2:0,4:3,5:2,6:4,9:2,10:5})[status]??[5,4,2,0][type]
 const caption=captions[pair]
 return `<strong>Ejemplo · ${caption}</strong><div class="photoPair">${[pair*2,pair*2+1].map((p,i)=>
  `<button type="button" class="sample" aria-label="Ampliar ejemplo ${i+1} de ${caption}" style="background-position:${p%4*100/3}% ${Math.floor(p/4)*50}%" onclick="viewPhoto(this)"></button>`
 ).join('')}</div><small>Imágenes generadas con IA. No muestran el estado real de este lugar.</small>`
}
function viewPhoto(el){
 const viewer=document.createElement('dialog')
 viewer.className='viewer'
 const node=el.tagName==='IMG'?el.cloneNode():document.createElement('div')
 if(node.tagName!=='IMG'){node.className='sample';node.style.backgroundPosition=el.style.backgroundPosition}
 viewer.append(node)
 const close=document.createElement('button')
 close.textContent=node.tagName==='IMG'?'Cerrar foto':'Ejemplo generado con IA · Cerrar'
 close.onclick=()=>viewer.close()
 viewer.append(close)
 viewer.onclose=()=>viewer.remove()
 document.body.append(viewer);viewer.showModal()
}
function thumbnails(sources){
 const div=document.createElement('div')
 div.className='photoPair'
 sources.forEach((url,i)=>{
  if(typeof url!=='string'||!/^\/api\/fotos\/[a-f0-9-]{36}$/.test(url)&&!/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(url))return
  const b=document.createElement('button'),img=document.createElement('img')
  b.type='button';img.alt='Foto del aviso '+(i+1);img.loading='lazy';img.src=url
  b.append(img);b.onclick=()=>viewPhoto(img);div.append(b)
 })
 return div
}
async function resizePhoto(file){
 if(file.size>16000000||!/^image\/(jpeg|png|webp|heic|heif)$/.test(file.type))throw Error()
 const url=URL.createObjectURL(file)
 try{
  const img=new Image()
  img.src=url
  await img.decode()
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
  for(const max of [1200,900,640]){
   const ratio=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight))
   canvas.width=Math.max(1,Math.round(img.naturalWidth*ratio))
   canvas.height=Math.max(1,Math.round(img.naturalHeight*ratio))
   ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height)
   ctx.drawImage(img,0,0,canvas.width,canvas.height)
   const data=canvas.toDataURL('image/jpeg',.78)
   if(data.length<530000)return data
  }
  throw Error()
 }finally{URL.revokeObjectURL(url)}
}
function photoFields(form,type){
 const picker=form.querySelector('input[type=file]'),preview=form.querySelector('.preview')
 const hint=form.querySelector('[role=status]'),button=form.querySelector('.send')
 const photos=[]
 function paint(){
  preview.replaceChildren()
  photos.forEach((url,i)=>{
   const b=document.createElement('button'),img=document.createElement('img')
   img.src=url;img.alt='Vista previa '+(i+1);b.type='button'
   b.append(img,'Quitar foto');b.onclick=()=>{photos.splice(i,1);paint()}
   preview.append(b)
  })
  picker.disabled=photos.length>=2
  form.querySelector('.attach span').textContent='Añadir fotos ('+photos.length+'/2)'
 }
 picker.onchange=async()=>{
  const files=Array.from(picker.files);picker.value=''
  if(photos.length+files.length>2){hint.textContent='Puedes adjuntar hasta dos fotos.';return}
  button.disabled=picker.disabled=true;hint.textContent='Preparando fotos…'
  try{
   for(const file of files)photos.push(await resizePhoto(file))
   hint.textContent=''
  }catch{hint.textContent='No se pudo leer la imagen. Prueba con un JPEG, PNG o WebP de hasta 16 MB.'}
  finally{button.disabled=false;paint()}
 }
 form.elements.status.onchange=()=>form.querySelector('.examples').innerHTML=examplePair(type,+form.elements.status.value)
 paint()
 return photos
}
