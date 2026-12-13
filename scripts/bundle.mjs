import fs from 'node:fs'
const assets={}
for (const name of fs.readdirSync('public')){
 const mime={png:'image/png',woff2:'font/woff2',js:'application/javascript',css:'text/css',html:'text/html',txt:'text/plain',webp:'image/webp',svg:'image/svg+xml'}[name.split('.').pop()]
 if(!mime)throw Error('Unknown file '+name)
 assets['/'+name]=[mime,fs.readFileSync('public/'+name).toString('base64')]
}
fs.writeFileSync('worker/index.js', 'const assets='+JSON.stringify(assets)+';\n'+fs.readFileSync('worker/handler.js','utf8'))
