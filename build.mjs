import fs from 'node:fs'
const read=p=>fs.readFileSync(p,'utf8')
fs.mkdirSync('dist/server',{recursive:true})
fs.mkdirSync('dist/.openai',{recursive:true})
if(fs.existsSync('.openai/hosting.json')) fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json')
const template=read('page.html')
if(!template.includes('/*APP*/'))throw new Error('Missing /*APP*/ placeholder in page.html')
const script=read('client.js').replace(/<\/script/gi,'<\\/script')
const html=template.replace('/*APP*/',()=>script)
const art=fs.readFileSync('futuristic.png').toString('base64')
fs.writeFileSync('dist/server/index.js','const art='+JSON.stringify(art)+',page='+JSON.stringify(html)+';\n'+read('server.js'))

