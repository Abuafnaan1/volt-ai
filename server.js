const groups=['DeepSeek','Qwen','Gemma','Llama']
const api='https://generativelanguage.googleapis.com/v1beta/models'
const or='https://openrouter.ai/api/v1'
let cache,until=0
const counters=new Map()
async function catalog(g,r){
 if(cache&&Date.now()<until)return cache
 const out={}
 if(g){
 const res=await fetch(api+'?pageSize=1000',{headers:{'x-goog-api-key':g}})
 if(res.ok){
 const ids=(await res.json()).models.filter(m=>m.supportedGenerationMethods?.includes('generateContent')).map(m=>m.name.slice(7))
 for(const name of ['gemini-3.5-flash-lite','gemini-3.1-flash-lite','gemini-2.5-flash-lite'])if(ids.includes(name)){out.Gemini=name;break}
 const gem=ids.filter(x=>/^gemma-3-(27|12|4)b-it$/.test(x)).sort().find(x=>x.includes('27b'))
 if(gem)out.Gemma=gem
 }}
 if(r){
 const res=await fetch(or+'/models')
 if(res.ok)for(const m of (await res.json()).data)for(const group of groups)
 if(!out[group]&&m.id.endsWith(':free')&&m.id.toLowerCase().includes(group.toLowerCase())&&+m.pricing.prompt===0&&+m.pricing.completion===0)out[group]=m.id
 }
 cache=out;until=Date.now()+300000;return out
}
async function route(req,env){
 const url=new URL(req.url),path=url.pathname
 const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}
 const json=(data,status=200)=>Response.json(data,{status,headers})
 const uid=req.headers.get('oai-authenticated-user-id')
 const signed=!!uid
 if(path==='/art.png')return new Response(Uint8Array.from(atob(art),x=>x.charCodeAt(0)),{headers:{'Content-Type':'image/png','Cache-Control':'public, max-age=86400'}})
 if(path==='/'&&req.method==='GET'){
 const nonce=crypto.randomUUID().replaceAll('-','')
 headers['Content-Type']='text/html;charset=utf-8'
 headers['Content-Security-Policy']="default-src 'self'; script-src 'nonce-"+nonce+"'; style-src 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
 return new Response(page.replace('NONCE',nonce).replace('AUTHLINK',signed?'<a target="_top" href="/signout-with-chatgpt?return_to=%2F">Sign out</a>':'<a target="_top" href="/signin-with-chatgpt?return_to=%2F">Sign in / Sign up</a>').replace('SIGNED',String(signed)),{headers})
 }
 if(req.method==='POST'&&(req.headers.get('origin')!==url.origin||req.headers.get('content-type')!=='application/json'))return json({},403)
 
 if(!['/chat','/models'].includes(path))return json({},404)
 if(path==='/chat'&&!signed)return json({error:'Sign in to chat.'},401)
 const country=req.cf?.country||req.headers.get('cf-ipcountry')
 const allowed=country&&/^(US|CA|IN|PK|BD|AU|NZ|JP|KR|SG|ZA|BR|MX|PH|ID|AE|SA|MY|TR|NG|EG|TH|VN|AR|CL|CO|PE|KE|IL|TW|LK|NP)$/.test(country)
 const g=allowed?env.GEMINI_API_KEY:null
 const r=env.OPENROUTER_API_KEY
 const models=g||r?await catalog(g,r):{}
 if(path==='/models')return json({models,region:!!allowed})
 if(req.method!=='POST')return json({},405)
 if(!Number(req.headers.get('content-length'))||Number(req.headers.get('content-length'))>50000)return json({error:'Shorten your message.'},413)
 const {messages,choice,adult}=await req.json()
 if(!adult||!Array.isArray(messages)||messages.length>11||!messages.length||messages.some((x,i)=>typeof x.content!=='string'||x.content.length>12000||x.role!==(i%2?'assistant':'user')))return json({error:'Check your message and age confirmation.'},400)
 const id=choice==='Auto'?Object.values(models)[0]:Object.hasOwn(models,choice)&&models[choice]
 if(!id)return json({error:'This model is unavailable here. Try Auto or browser AI.'},503)
 const minute=Math.floor(Date.now()/60000)
 if(counters.size>2000)for(const [k,v] of counters)if(v.minute!==minute)counters.delete(k)
 const counter=counters.get(uid)?.minute===minute?counters.get(uid):{minute,n:0}
 counters.set(uid,counter)
 if(++counter.n>5)return json({error:'Please wait a minute before sending more.'},429)
 const isRouter=id.endsWith(':free')
 const res=await fetch(isRouter?or+'/chat/completions':api+'/'+id+':generateContent',{method:'POST',redirect:'error',headers:{'Content-Type':'application/json',...(isRouter?{Authorization:'Bearer '+r}:{'x-goog-api-key':g})},body:JSON.stringify(isRouter?{model:id,messages:messages.map(({role,content})=>({role,content})),max_tokens:1200}:{contents:messages.map(x=>({role:x.role==='assistant'?'model':'user',parts:[{text:x.content}]})),generationConfig:{maxOutputTokens:1600}})})
 if(!res.ok)return json({error:res.status===429?'Free quota reached. Try later.':'The provider could not complete that request.'},res.status===429?429:502)
 const data=await res.json()
 const answer=isRouter?data.choices?.[0]?.message?.content:data.candidates?.[0]?.content?.parts?.filter(p=>!p.thought).map(p=>p.text).join('')
 return answer?json({answer,id}):json({error:'No answer returned. Try rephrasing.'},502)
}
export default {async fetch(req,env){try{return await route(req,env)}catch{return Response.json({error:'Service unavailable. Try again later.'},{status:503})}}}

