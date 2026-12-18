import app from './dist/server/index.js'
import assert from 'node:assert/strict'
const url='https://volt.test'
function request(path,signed=true,choice='Auto',country='IN'){
 const chat=path==='/chat',body=chat?JSON.stringify({choice,adult:true,messages:[{role:'user',content:'hello'}]}):undefined
 const req=new Request(url+path,{method:chat?'POST':'GET',body,headers:{origin:url,'content-length':String(body?.length||0),'content-type':'application/json',...(signed?{'oai-authenticated-user-id':'test'}:{})}})
 req.cf={country};return app.fetch(req,{GEMINI_API_KEY:'mock-secret'})
}
globalThis.fetch=async url=>Response.json(url.includes('pageSize')?{models:[{name:'models/gemini-3.1-flash-lite',supportedGenerationMethods:['generateContent']}]}:{candidates:[{content:{parts:[{text:'response'}]}}]})
const html=await (await request('/',false)).text()
assert(html.includes('signin-with-chatgpt')&&!html.includes('mock-secret'))
assert.equal((await request('/chat',false)).status,401)
assert.equal((await request('/chat',true,'GPT')).status,503)
assert.equal((await request('/chat',true,'Auto','GB')).status,503)
assert.equal((await (await request('/chat')).json()).answer,'response')
console.log('Verified signed-out gate, secret isolation, regional and paid-model blocks, mocked chat.')
