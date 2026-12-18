import app from './dist/server/index.js'
import assert from 'node:assert/strict'
const url='https://volt.test'
function request(path,signed=true,choice='Auto',country='IN',env={GEMINI_API_KEY:'mock-secret'}){
 const chat=path==='/chat',body=chat?JSON.stringify({choice,adult:true,messages:[{role:'user',content:'hello'}]}):undefined
 const req=new Request(url+path,{method:chat?'POST':'GET',body,headers:{origin:url,'content-length':String(body?.length||0),'content-type':'application/json',...(signed?{'oai-authenticated-user-id':'test'}:{})}})
 req.cf={country};return app.fetch(req,env)
}
globalThis.fetch=async url=>Response.json(url.includes('pageSize')?{models:[{name:'models/gemini-3.1-flash-lite',supportedGenerationMethods:['generateContent']}]}:{candidates:[{content:{parts:[{text:'response'}]}}]})
const html=await (await request('/',false)).text()
assert(html.includes('signin-with-chatgpt')&&!html.includes('mock-secret'))
assert.equal((await request('/chat',false)).status,401)
assert.equal((await request('/chat',true,'GPT')).status,503)
assert.equal((await request('/chat',true,'Auto','GB')).status,503)
assert.equal((await (await request('/chat')).json()).answer,'response')
console.log('Verified signed-out gate, secret isolation, regional and paid-model blocks, mocked chat.')
const originalFetch=globalThis.fetch
const secrets={OPENAI_API_KEY:'mock-a',ANTHROPIC_API_KEY:'mock-b'}
for(const choice of ['ChatGPT','Claude']){
 const claude=choice==='Claude'
 let called=false
 globalThis.fetch=async (endpoint,options)=>{
  called=true
  assert.equal(endpoint,claude?'https://api.anthropic.com/v1/messages':'https://api.openai.com/v1/responses')
  assert.equal(options.headers[claude?'x-api-key':'Authorization'],claude?'mock-b':'Bearer mock-a')
  const req=JSON.parse(options.body)
  assert.equal((req.messages||req.input)[0].content,'hello')
  return Response.json(claude?{content:[{type:'text',text:'Claude'}]}:{output:[{content:[{type:'output_text',text:'ChatGPT'}]}]})
 }
 assert.equal((await request('/chat',true,choice,'IN',{})).status,503)
 assert.equal((await request('/chat',true,'Auto','IN',secrets)).status,503)
 assert.equal((await (await request('/chat',true,choice,'IN',secrets)).json()).answer,choice)
 assert(called)
}
globalThis.fetch=originalFetch
assert(!html.includes('window.open('))
console.log('Verified in-page provider mapping, missing credentials and Auto exclusion.')

