const groups=['DeepSeek','Qwen','Gemma','Llama']
const api='https://generativelanguage.googleapis.com/v1beta/models'
const or='https://openrouter.ai/api/v1'
const baseHeaders={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}
const encoder=new TextEncoder()
let gemCache,orCache,artBytes
const counters=new Map()
function isZero(v){return v!==null&&v!==undefined&&v!==''&&Number(v)===0}
function isFree(pricing){return !!pricing&&typeof pricing==='object'&&isZero(pricing.prompt)&&isZero(pricing.completion)}
function getArt(){return artBytes||=Uint8Array.from(atob(art),x=>x.charCodeAt(0))}
function merge(target,source){for(const [k,v] of Object.entries(source))if(!target[k])target[k]=v}
function isGoogleFreeTextModel(id){
 const low=id.toLowerCase()
 if(low.startsWith('gemma-3-'))return true
 return low.startsWith('gemini-')&&low.includes('flash')&&!/(image|tts|embedding|robotics|audio|live|computer-use)/.test(low)
}
function inferGroup(id){
 const low=id.toLowerCase()
 if(low.includes('gemini'))return 'Gemini'
 if(low.includes('gemma'))return 'Gemma'
 if(low.includes('deepseek'))return 'DeepSeek'
 if(low.includes('qwen'))return 'Qwen'
 if(low.includes('llama'))return 'Llama'
 if(low.includes('mistral')||low.includes('devstral')||low.includes('codestral'))return 'Mistral'
 if(low.includes('kimi')||low.includes('moonshot'))return 'Kimi'
 if(low.includes('claude'))return 'Claude'
 if(/(^|[-/_])(gpt|o[134])/.test(low))return 'ChatGPT'
 return 'Other'
}
function inferTags(id,free){
 const low=id.toLowerCase()
 const tags=[]
 if(free)tags.push('free')
 if(/(coder|codex|devstral|code)/.test(low))tags.push('coding')
 if(/(^|[-/_:])(r1|qwq)([-/_:.]|$)|think|reason/.test(low))tags.push('reasoning')
 if(/(flash|mini|lite|small|nano)/.test(low))tags.push('fast')
 return tags
}
function prettyName(id,raw){
 if(typeof raw==='string'&&raw.trim())return raw.trim().replace(/\s*\(free\)\s*$/i,'')
 const base=id.replace(/^[^/]+\//,'').replace(/:free$/i,'')
 return base.replace(/-/g,' ').replace(/\b\w/g,c=>c.toUpperCase())
}
function directConfig(env){
 const models={},entries=[]
 const openAiKey=env.OPENAI_API_KEY?.trim()||null
 const anthropicKey=env.ANTHROPIC_API_KEY?.trim()||null
 if(openAiKey){
  const id=env.OPENAI_MODEL?.trim()||'gpt-4.1-mini'
  models.ChatGPT=id
  entries.push({id,name:prettyName(id),group:'ChatGPT',provider:'OpenAI',free:false,contextLength:null,tags:['official',...inferTags(id,false)]})
 }
 if(anthropicKey){
  const id=env.ANTHROPIC_MODEL?.trim()||'claude-haiku-4-5'
  models.Claude=id
  entries.push({id,name:prettyName(id),group:'Claude',provider:'Anthropic',free:false,contextLength:null,tags:['official',...inferTags(id,false)]})
 }
 return {openAiKey,anthropicKey,models,entries}
}
async function catalog(g,r){
 const now=Date.now(),models={},entries=[],seenIds=new Set()
 const pushEntry=entry=>{if(entry&&!seenIds.has(entry.id)){seenIds.add(entry.id);entries.push(entry)}}
 if(g){
  if(!gemCache||gemCache.key!==g||now>=gemCache.until){
   const nextModels={},nextEntries=[]
   let ok=false
   try{
    const res=await fetch(api+'?pageSize=1000',{headers:{'x-goog-api-key':g},signal:AbortSignal.timeout(10000)})
    if(res.ok){
     const payload=await res.json()
     const ids=(Array.isArray(payload?.models)?payload.models:[])
      .filter(m=>typeof m?.name==='string'&&m.supportedGenerationMethods?.includes('generateContent'))
      .map(m=>m.name.replace(/^models\//,''))
     for(const name of ['gemini-3.5-flash-lite','gemini-3.1-flash-lite','gemini-2.5-flash-lite'])if(ids.includes(name)){nextModels.Gemini=name;break}
     for(const name of ['gemma-3-27b-it','gemma-3-12b-it','gemma-3-4b-it'])if(ids.includes(name)){nextModels.Gemma=name;break}
     for(const id of ids){
      if(!isGoogleFreeTextModel(id))continue
      const ctx=Number.isFinite(payload?.models?.find(m=>m?.name==='models/'+id)?.inputTokenLimit)?payload.models.find(m=>m?.name==='models/'+id).inputTokenLimit:null
      nextEntries.push({id,name:prettyName(id),group:inferGroup(id),provider:'Google',free:true,contextLength:ctx,tags:inferTags(id,true)})
     }
     if(!nextModels.Gemini){const firstGem=nextEntries.find(e=>e.group==='Gemini');if(firstGem)nextModels.Gemini=firstGem.id}
     if(!nextModels.Gemma){const firstGemma=nextEntries.find(e=>e.group==='Gemma');if(firstGemma)nextModels.Gemma=firstGemma.id}
     ok=true
    }
   }catch{}
   if(ok){gemCache={key:g,data:nextModels,entries:nextEntries,until:Date.now()+300000};Object.assign(models,nextModels);nextEntries.forEach(pushEntry)}
   else if(gemCache?.key===g){Object.assign(models,gemCache.data);gemCache.entries.forEach(pushEntry)}
  }else{Object.assign(models,gemCache.data);gemCache.entries.forEach(pushEntry)}
 }
 if(r){
  if(!orCache||orCache.key!==r||now>=orCache.until){
   const nextModels={},nextEntries=[]
   let ok=false
   try{
    const res=await fetch(or+'/models',{signal:AbortSignal.timeout(10000)})
    if(res.ok){
     const payload=await res.json()
     const list=Array.isArray(payload?.data)?payload.data:[]
     for(const m of list){
      if(typeof m?.id!=='string'||!m.id.endsWith(':free')||!isFree(m.pricing))continue
      const low=m.id.toLowerCase()
      for(const group of groups)if(!nextModels[group]&&low.includes(group.toLowerCase()))nextModels[group]=m.id
      nextEntries.push({
       id:m.id,
       name:prettyName(m.id,m.name),
       group:inferGroup(m.id),
       provider:'OpenRouter',
       free:true,
       contextLength:Number.isFinite(m.context_length)?m.context_length:null,
       tags:inferTags(m.id,true)
      })
     }
     ok=true
    }
   }catch{}
   if(ok){orCache={key:r,data:nextModels,entries:nextEntries,until:Date.now()+300000};merge(models,nextModels);nextEntries.forEach(pushEntry)}
   else if(orCache?.key===r){merge(models,orCache.data);orCache.entries.forEach(pushEntry)}
  }else{merge(models,orCache.data);orCache.entries.forEach(pushEntry)}
 }
 return {models,entries}
}
async function route(req,env){
 const url=new URL(req.url),path=url.pathname
 const headers={...baseHeaders}
 const json=(data,status=200)=>Response.json(data,{status,headers})
 const uid=req.headers.get('oai-authenticated-user-id')?.trim()
 const signed=!!uid
 if(path==='/art.png'){
  if(req.method!=='GET'&&req.method!=='HEAD')return json({error:'Method not allowed.'},405)
  return new Response(req.method==='HEAD'?null:getArt(),{headers:{'Content-Type':'image/png','Cache-Control':'public, max-age=86400','X-Content-Type-Options':'nosniff'}})
 }
 if(path==='/'){
  if(req.method!=='GET'&&req.method!=='HEAD')return json({error:'Method not allowed.'},405)
  const nonce=crypto.randomUUID().replaceAll('-','')
  headers['Content-Type']='text/html;charset=utf-8'
  headers['Content-Security-Policy']="default-src 'self'; connect-src 'self' https://api.github.com https://raw.githubusercontent.com https://*.puter.com https://puter.com wss://*.puter.com; frame-src https://puter.com https://*.puter.com; script-src 'nonce-"+nonce+"' https://js.puter.com; style-src 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
  const authLink=signed?'<a target="_top" href="/signout-with-chatgpt?return_to=%2F">Sign out</a>':'<a target="_top" href="/signin-with-chatgpt?return_to=%2F">Sign in / Sign up</a>'
  const body=req.method==='HEAD'?null:page.replace('NONCE',()=>nonce).replace('AUTHLINK',()=>authLink).replace('SIGNED',()=>String(signed))
  return new Response(body,{headers})
 }
 if(path!=='/chat'&&path!=='/models')return json({error:'Not found.'},404)
 const country=(req.cf?.country||req.headers.get('cf-ipcountry')||'').toUpperCase()
 const allowed=/^(US|CA|IN|PK|BD|AU|NZ|JP|KR|SG|ZA|BR|MX|PH|ID|AE|SA|MY|TR|NG|EG|TH|VN|AR|CL|CO|PE|KE|IL|TW|LK|NP)$/.test(country)
 const g=allowed?(env.GEMINI_API_KEY?.trim()||null):null
 const r=env.OPENROUTER_API_KEY?.trim()||null
 const direct=directConfig(env)
 if(path==='/models'){
  if(req.method!=='GET'&&req.method!=='HEAD')return json({error:'Method not allowed.'},405)
  const free=g||r?await catalog(g,r):{models:{},entries:[]}
  const models={...free.models,...direct.models}
  const list=[...direct.entries,...free.entries]
  return json({models,catalog:list,region:allowed})
 }
 if(req.method!=='POST')return json({error:'Method not allowed.'},405)
 const contentType=(req.headers.get('content-type')||'').split(';')[0].trim().toLowerCase()
 if(req.headers.get('origin')!==url.origin||contentType!=='application/json')return json({error:'Invalid request origin or content type.'},403)
 if(!signed)return json({error:'Sign in to chat.'},401)
 const contentLength=req.headers.get('content-length')
 if(contentLength!==null&&Number(contentLength)>50000)return json({error:'Shorten your message.'},413)
 const raw=await req.text()
 if(!raw)return json({error:'Check your message and age confirmation.'},400)
 if(encoder.encode(raw).length>50000)return json({error:'Shorten your message.'},413)
 let payload
 try{payload=JSON.parse(raw)}catch{return json({error:'Invalid JSON body.'},400)}
 if(!payload||typeof payload!=='object')return json({error:'Check your message and age confirmation.'},400)
 const {messages,choice,adult,system}=payload
 if(adult!==true||typeof choice!=='string'||!Array.isArray(messages)||!messages.length||messages.length>11||messages.length%2!==1||messages.some((x,i)=>!x||typeof x!=='object'||typeof x.content!=='string'||!x.content.trim()||x.content.length>12000||x.role!==(i%2?'assistant':'user')))return json({error:'Check your message and age confirmation.'},400)
 if(system!==undefined&&(typeof system!=='string'||system.length>4000))return json({error:'Check your system prompt (max 4,000 characters).'},400)
 const sys=typeof system==='string'?system.trim():''
 const directMatch=choice==='ChatGPT'
  ?direct.models.ChatGPT&&{id:direct.models.ChatGPT,provider:'OpenAI'}
  :choice==='Claude'
   ?direct.models.Claude&&{id:direct.models.Claude,provider:'Anthropic'}
   :direct.entries.find(e=>e.id===choice)||null
 let resolved=directMatch
 if(!resolved&&choice!=='ChatGPT'&&choice!=='Claude'){
  const free=g||r?await catalog(g,r):{models:{},entries:[]}
  let id=null
  if(choice==='Auto')id=Object.values(free.models)[0]||free.entries[0]?.id||null
  else if(Object.hasOwn(free.models,choice))id=free.models[choice]
  else{const exact=free.entries.find(e=>e.id===choice);if(exact)id=exact.id}
  if(id){
   const entry=free.entries.find(e=>e.id===id)
   resolved={id,provider:entry?.provider||(id.endsWith(':free')?'OpenRouter':'Google')}
  }
 }
 if(!resolved?.id)return json({error:'This model is unavailable here. Try Auto or browser AI.'},503)
 const {id,provider}=resolved
 const minute=Math.floor(Date.now()/60000)
 if(counters.size>2000)for(const [k,v] of counters)if(v.minute!==minute)counters.delete(k)
 const counter=counters.get(uid)?.minute===minute?counters.get(uid):{minute,n:0}
 counters.set(uid,counter)
 if(++counter.n>5)return json({error:'Please wait a minute before sending more.'},429)
 if(provider==='OpenAI'||provider==='Anthropic'){
  const claude=provider==='Anthropic'
  const input=messages.map(({role,content})=>({role,content}))
  const reqBody=claude
   ?{model:id,messages:input,max_tokens:1200,...(sys?{system:sys}:{})}
   :{model:id,input,store:false,max_output_tokens:1200,...(sys?{instructions:sys}:{})}
  const response=await fetch(claude?'https://api.anthropic.com/v1/messages':'https://api.openai.com/v1/responses',{
   method:'POST',redirect:'error',signal:AbortSignal.timeout(45000),
   headers:{'Content-Type':'application/json',...(claude?{'anthropic-version':'2023-06-01','x-api-key':direct.anthropicKey}:{Authorization:'Bearer '+direct.openAiKey})},
   body:JSON.stringify(reqBody)
  })
  if(!response.ok)return json({error:response.status===429?'Provider limit reached. Try later.':'The selected provider is unavailable.'},response.status===429?429:502)
  let result
  try{result=await response.json()}catch{return json({error:'Invalid response from provider.'},502)}
  const answer=claude
   ?(Array.isArray(result?.content)?result.content.filter(p=>p?.type==='text'&&typeof p.text==='string').map(p=>p.text).join(''):'')
   :(Array.isArray(result?.output)?result.output.flatMap(x=>Array.isArray(x?.content)?x.content:[]).filter(p=>p?.type==='output_text'&&typeof p.text==='string').map(p=>p.text).join(''):'')
  return answer.trim()?json({answer,id}):json({error:'No text response returned.'},502)
 }
 const isRouter=provider==='OpenRouter'||id.endsWith(':free')
 let reqBody
 if(isRouter){
  const msgs=messages.map(({role,content})=>({role,content}))
  if(sys)msgs.unshift({role:'system',content:sys})
  reqBody={model:id,messages:msgs,max_tokens:1200}
 }else{
  const isGemma=id.toLowerCase().startsWith('gemma-')
  const contents=messages.map((x,i)=>({
   role:x.role==='assistant'?'model':'user',
   parts:[{text:isGemma&&sys&&i===0?'Instructions:\n'+sys+'\n\nUser:\n'+x.content:x.content}]
  }))
  reqBody={contents,generationConfig:{maxOutputTokens:1600},...(!isGemma&&sys?{systemInstruction:{parts:[{text:sys}]}}:{})}
 }
 const res=await fetch(isRouter?or+'/chat/completions':api+'/'+encodeURIComponent(id)+':generateContent',{
  method:'POST',redirect:'error',signal:AbortSignal.timeout(45000),
  headers:{'Content-Type':'application/json',...(isRouter?{Authorization:'Bearer '+r}:{'x-goog-api-key':g})},
  body:JSON.stringify(reqBody)
 })
 if(!res.ok)return json({error:res.status===429?'Free quota reached. Try later.':'The provider could not complete that request.'},res.status===429?429:502)
 let data
 try{data=await res.json()}catch{return json({error:'Invalid response from provider.'},502)}
 const rawAnswer=isRouter
  ?data?.choices?.[0]?.message?.content
  :(Array.isArray(data?.candidates?.[0]?.content?.parts)?data.candidates[0].content.parts.filter(p=>p&&!p.thought&&typeof p.text==='string').map(p=>p.text).join(''):'')
 const answer=typeof rawAnswer==='string'?rawAnswer:''
 return answer.trim()?json({answer,id}):json({error:'No answer returned. Try rephrasing.'},502)
}
export default {async fetch(req,env){try{return await route(req,env||{})}catch{return Response.json({error:'Service unavailable. Try again later.'},{status:503,headers:baseHeaders})}}}
