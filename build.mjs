import fs from 'node:fs'
const read=p=>fs.readFileSync(p,'utf8')
fs.mkdirSync('dist/server',{recursive:true})
fs.mkdirSync('dist/.openai',{recursive:true})
if(fs.existsSync('.openai/hosting.json')) fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json')
const html=read('page.html').replace('/*APP*/',()=>read('client.js'))
const art=fs.readFileSync('futuristic.png').toString('base64')
fs.writeFileSync('dist/server/index.js','const art='+JSON.stringify(art)+',page='+JSON.stringify(html)+';\n'+read('server.js'))

