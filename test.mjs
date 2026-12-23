import app from './dist/server/index.js'
import assert from 'node:assert/strict'
const url='https://volt.test'
function request(path,signed=true,choice='Auto',country='IN',env={GEMINI_API_KEY:'mock-secret'},opts={}){
 const chat=path==='/chat'&&!opts.method
 const method=opts.method||(chat?'POST':'GET')
 const body=opts.rawBody!==undefined?opts.rawBody:(chat?JSON.stringify({choice,adult:true,messages:opts.messages||[{role:'user',content:'hello'}]}):undefined)
 const headers={
  origin:opts.origin!==undefined?opts.origin:url,
  ...(opts.omitContentLength||body===undefined?{}:{'content-length':String(opts.contentLength??Buffer.byteLength(body))}),
  'content-type':opts.contentType||'application/json',
  ...(signed?{'oai-authenticated-user-id':opts.uid||'test'}:{}),
  ...(opts.headers||{})
 }
 const req=new Request(url+path,{method,body:method==='GET'||method==='HEAD'?undefined:body,headers})
 if(country!==null)req.cf={country}
 return app.fetch(req,env)
}
globalThis.fetch=async u=>Response.json(u.includes('pageSize')?{models:[{name:'models/gemini-3.1-flash-lite',supportedGenerationMethods:['generateContent']}]}:{candidates:[{content:{parts:[{text:'response'}]}}]})
const html=await (await request('/',false)).text()
assert(html.includes('signin-with-chatgpt')&&!html.includes('mock-secret'))
assert(html.includes('id=vtext')&&html.includes('id=translate'))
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
assert(!html.includes('window.open('))
console.log('Verified in-page provider mapping, missing credentials and Auto exclusion.')

// HTTP method validation & security headers
assert.equal((await request('/models',true,'Auto','IN',{}, {method:'POST'})).status,405)
assert.equal((await request('/chat',false,'Auto','IN',{}, {method:'GET'})).status,405)
assert.equal((await request('/',false,'Auto','IN',{}, {method:'POST'})).status,405)
assert.equal((await request('/art.png',false,'Auto','IN',{}, {method:'POST'})).status,405)
const artHead=await request('/art.png',false,'Auto','IN',{}, {method:'HEAD'})
assert.equal(artHead.status,200)
assert.equal(artHead.headers.get('x-content-type-options'),'nosniff')
assert.equal((await artHead.arrayBuffer()).byteLength,0)
const notFound=await request('/missing',false)
assert.equal(notFound.status,404)
assert.equal(notFound.headers.get('x-content-type-options'),'nosniff')
const badOrigin=await request('/chat',true,'Auto','IN',{}, {origin:'https://evil.test'})
assert.equal(badOrigin.status,403)
assert((await badOrigin.json()).error)

// Content-type charset, missing content-length, spoofed content-length, invalid payloads
globalThis.fetch=async u=>Response.json(u.includes('pageSize')?{models:[{name:'models/gemini-3.1-flash-lite',supportedGenerationMethods:['generateContent']}]}:{candidates:[{content:{parts:[{text:'ok'},{thought:true,text:'skip'},{inlineData:{}}]}}]})
assert.equal((await (await request('/chat',true,'Auto','IN',{GEMINI_API_KEY:'k-charset'},{contentType:'application/json; charset=utf-8',uid:'u-charset'})).json()).answer,'ok')
assert.equal((await (await request('/chat',true,'Auto','IN',{GEMINI_API_KEY:'k-charset'},{omitContentLength:true,uid:'u-chunked'})).json()).answer,'ok')
assert.equal((await request('/chat',true,'Auto','IN',{GEMINI_API_KEY:'k-charset'},{rawBody:'x'.repeat(50001),contentLength:10,uid:'u-big'})).status,413)
assert.equal((await request('/chat',true,'Auto','IN',{GEMINI_API_KEY:'k-charset'},{rawBody:'{bad',uid:'u-json'})).status,400)
assert.equal((await request('/chat',true,'Auto','IN',{GEMINI_API_KEY:'k-charset'},{rawBody:'null',uid:'u-null'})).status,400)
assert.equal((await request('/chat',true,'Auto','IN',{GEMINI_API_KEY:'k-charset'},{messages:[null],uid:'u-msgnull'})).status,400)
assert.equal((await request('/chat',true,'Auto','IN',{GEMINI_API_KEY:'k-charset'},{messages:[{role:'user',content:'   '}],uid:'u-empty'})).status,400)
assert.equal((await request('/chat',true,'Auto','IN',{GEMINI_API_KEY:'k-charset'},{messages:[{role:'user',content:'hi'},{role:'assistant',content:'there'}],uid:'u-even'})).status,400)
assert.equal((await request('/chat',true,'Auto',null,{GEMINI_API_KEY:'k-charset'},{headers:{'cf-ipcountry':'in'},uid:'u-lower'})).status,200)
console.log('Verified method checks, headers, content-type charset, body size and payload validation.')

// Cache isolation across regions, Gemma 12b fallback, OpenRouter pricing safety, no negative caching
const comboEnv={GEMINI_API_KEY:'k-iso',OPENROUTER_API_KEY:'r-iso'}
let gemCalls=0,orCalls=0
globalThis.fetch=async u=>{
 if(u.includes('pageSize')){
  gemCalls++
  if(gemCalls===1)return new Response('err',{status:500})
  return Response.json({models:[{name:'models/gemma-3-12b-it',supportedGenerationMethods:['generateContent']}]})
 }
 if(u.includes('openrouter.ai/api/v1/models')){
  orCalls++
  return Response.json({data:[
   {id:'broken/deepseek-missing-pricing:free'},
   {id:'empty/qwen-empty-pricing:free',pricing:{prompt:'',completion:''}},
   {id:'null/llama-null-pricing:free',pricing:{prompt:null,completion:0}},
   {id:'ok/deepseek-r1:free',pricing:{prompt:'0',completion:'0'}}
  ]})
 }
 return Response.json({candidates:[{content:{parts:[{text:'gemma'}]}}]})
}
// First call: Gemini fails transiently (must NOT cache empty), OpenRouter succeeds ignoring invalid pricing
const m1=await (await request('/models',false,'Auto','IN',comboEnv)).json()
assert.equal(m1.models.DeepSeek,'ok/deepseek-r1:free')
assert.equal(m1.models.Qwen,undefined)
assert.equal(m1.models.Llama,undefined)
assert.equal(m1.models.Gemma,undefined)
// Second call: Gemini is retried and succeeds with 12b fallback; OpenRouter served from cache
const m2=await (await request('/models',false,'Auto','IN',comboEnv)).json()
assert.equal(m2.models.Gemma,'gemma-3-12b-it')
assert.equal(m2.models.DeepSeek,'ok/deepseek-r1:free')
assert.equal(gemCalls,2)
assert.equal(orCalls,1)
// Disallowed region must NOT receive cached Gemini/Gemma models
const m3=await (await request('/models',false,'Auto','GB',comboEnv)).json()
assert.equal(m3.region,false)
assert.equal(m3.models.Gemma,undefined)
assert.equal(m3.models.DeepSeek,'ok/deepseek-r1:free')
assert.equal((await request('/chat',true,'Gemma','GB',comboEnv,{uid:'u-gb'})).status,503)

// Direct ChatGPT request must skip Gemini/OpenRouter catalog fetches
let catalogTouched=false
globalThis.fetch=async endpoint=>{
 if(endpoint.includes('pageSize')||endpoint.includes('openrouter.ai'))catalogTouched=true
 return Response.json({output:[{content:[{type:'output_text',text:'direct'}]}]})
}
const directRes=await request('/chat',true,'ChatGPT','IN',{GEMINI_API_KEY:'k-direct',OPENROUTER_API_KEY:'r-direct',OPENAI_API_KEY:'o-direct'},{uid:'u-direct'})
assert.equal((await directRes.json()).answer,'direct')
assert.equal(catalogTouched,false)

// Rate limit enforcement (6th request in same minute -> 429)
globalThis.fetch=async u=>Response.json(u.includes('pageSize')?{models:[{name:'models/gemini-3.1-flash-lite',supportedGenerationMethods:['generateContent']}]}:{candidates:[{content:{parts:[{text:'ok'}]}}]})
for(let i=0;i<5;i++)assert.equal((await request('/chat',true,'Auto','IN',{GEMINI_API_KEY:'k-rl'},{uid:'u-rl'})).status,200)
assert.equal((await request('/chat',true,'Auto','IN',{GEMINI_API_KEY:'k-rl'},{uid:'u-rl'})).status,429)

globalThis.fetch=originalFetch
console.log('Verified cache isolation, Gemma fallback, pricing guards, direct routing and rate limit.')

// --- Task 1: Expanded catalog, allowlisted routing & system prompt support ---
{
 const extEnv={GEMINI_API_KEY:'k-ext',OPENROUTER_API_KEY:'r-ext',OPENAI_API_KEY:'o-ext',ANTHROPIC_API_KEY:'a-ext'}
 let seen=[]
 globalThis.fetch=async (endpoint,options)=>{
  const urlStr=String(endpoint)
  if(urlStr.includes('pageSize')){
   return Response.json({models:[
    {name:'models/gemini-2.5-flash',supportedGenerationMethods:['generateContent']},
    {name:'models/gemini-3.1-flash-lite',supportedGenerationMethods:['generateContent']},
    {name:'models/gemini-2.5-pro',supportedGenerationMethods:['generateContent']},
    {name:'models/gemini-2.5-flash-image',supportedGenerationMethods:['generateContent']},
    {name:'models/gemini-2.5-flash-tts',supportedGenerationMethods:['generateContent']},
    {name:'models/gemini-2.5-flash-native-audio-preview',supportedGenerationMethods:['generateContent']},
    {name:'models/gemini-embedding-001',supportedGenerationMethods:['embedContent']},
    {name:'models/gemma-3-27b-it',supportedGenerationMethods:['generateContent']},
    {name:'models/gemma-3-12b-it',supportedGenerationMethods:['generateContent']}
   ]})
  }
  if(urlStr.includes('openrouter.ai/api/v1/models')){
   return Response.json({data:[
    {id:'deepseek/deepseek-r1:free',name:'DeepSeek R1',context_length:163840,pricing:{prompt:'0',completion:'0'}},
    {id:'qwen/qwen-2.5-coder-32b-instruct:free',name:'Qwen 2.5 Coder 32B',context_length:32768,pricing:{prompt:'0',completion:'0'}},
    {id:'mistralai/mistral-small-3.1-24b-instruct:free',name:'Mistral Small 3.1',context_length:128000,pricing:{prompt:'0',completion:'0'}},
    {id:'meta-llama/llama-3.3-70b-instruct:free',name:'Llama 3.3 70B',context_length:131072,pricing:{prompt:'0',completion:'0'}},
    {id:'paid/gpt-fake:free',name:'Not Free',pricing:{prompt:'0.001',completion:'0'}},
    {id:'missing/price:free',name:'No Price'},
    {id:'empty/price:free',name:'Empty Price',pricing:{prompt:'',completion:'0'}},
    {id:'openai/gpt-4.1',name:'Paid OpenRouter',pricing:{prompt:'0.002',completion:'0.008'}}
   ]})
  }
  seen.push({endpoint:urlStr,body:options?.body?JSON.parse(options.body):null,headers:options?.headers||{}})
  if(urlStr.includes('api.anthropic.com'))return Response.json({content:[{type:'text',text:'anthropic-sys'}]})
  if(urlStr.includes('api.openai.com'))return Response.json({output:[{content:[{type:'output_text',text:'openai-sys'}]}]})
  if(urlStr.includes('openrouter.ai/api/v1/chat/completions'))return Response.json({choices:[{message:{content:'or-sys'}}]})
  return Response.json({candidates:[{content:{parts:[{text:'google-sys'}]}}]})
 }

 // 1. Catalog shape, free-only OpenRouter, eligible Google free text models, direct keys
 const catRes=await (await request('/models',false,'Auto','IN',extEnv)).json()
 assert(Array.isArray(catRes.catalog),'catalog array missing')
 const ids=catRes.catalog.map(x=>x.id)
 assert(ids.includes('deepseek/deepseek-r1:free'))
 assert(ids.includes('qwen/qwen-2.5-coder-32b-instruct:free'))
 assert(ids.includes('mistralai/mistral-small-3.1-24b-instruct:free'))
 assert(ids.includes('meta-llama/llama-3.3-70b-instruct:free'))
 assert(!ids.includes('paid/gpt-fake:free'))
 assert(!ids.includes('missing/price:free'))
 assert(!ids.includes('empty/price:free'))
 assert(!ids.includes('openai/gpt-4.1'))
 assert(ids.includes('gemini-2.5-flash'))
 assert(ids.includes('gemini-3.1-flash-lite'))
 assert(ids.includes('gemma-3-27b-it'))
 assert(ids.includes('gemma-3-12b-it'))
 assert(!ids.includes('gemini-2.5-pro'))
 assert(!ids.includes('gemini-2.5-flash-image'))
 assert(!ids.includes('gemini-2.5-flash-tts'))
 assert(!ids.includes('gemini-2.5-flash-native-audio-preview'))
 assert(!ids.includes('gemini-embedding-001'))
 assert(ids.includes('gpt-4.1-mini'))
 assert(ids.includes('claude-haiku-4-5'))

 const coder=catRes.catalog.find(x=>x.id==='qwen/qwen-2.5-coder-32b-instruct:free')
 assert.equal(coder.provider,'OpenRouter')
 assert.equal(coder.free,true)
 assert.equal(coder.group,'Qwen')
 assert(coder.tags.includes('coding')&&coder.tags.includes('free'))
 const r1=catRes.catalog.find(x=>x.id==='deepseek/deepseek-r1:free')
 assert(r1.tags.includes('reasoning'))

 // Legacy models map stays populated
 assert.equal(catRes.models.Gemini,'gemini-3.1-flash-lite')
 assert.equal(catRes.models.Gemma,'gemma-3-27b-it')
 assert.equal(catRes.models.ChatGPT,'gpt-4.1-mini')
 assert.equal(catRes.models.Claude,'claude-haiku-4-5')

 // 2. Disallowed region excludes Google models from BOTH models and catalog & blocks cached direct ID
 const gbRes=await (await request('/models',false,'Auto','GB',extEnv)).json()
 assert.equal(gbRes.region,false)
 assert(!gbRes.catalog.some(x=>x.provider==='Google'))
 assert.equal(gbRes.models.Gemini,undefined)
 assert.equal((await request('/chat',true,'gemini-2.5-flash','GB',extEnv,{uid:'u-gb-cat'})).status,503)

 // 3. Unallowlisted / paid OpenRouter ID blocked with 503
 assert.equal((await request('/chat',true,'openai/gpt-4.1','IN',extEnv,{uid:'u-paid-block'})).status,503)

 // 4. Allowlisted catalog ID + system prompt forwarding across ALL 4 providers + Gemma 3 folding
 const postSys=(choice,system,uid)=>request('/chat',true,choice,'IN',extEnv,{uid,rawBody:JSON.stringify({choice,adult:true,messages:[{role:'user',content:'hi'}],...(system!==undefined?{system}:{})})})

 seen=[]
 assert.equal((await (await postSys('mistralai/mistral-small-3.1-24b-instruct:free','  Be terse.  ','u-or-sys')).json()).answer,'or-sys')
 assert.equal(seen[0].body.model,'mistralai/mistral-small-3.1-24b-instruct:free')
 assert.deepEqual(seen[0].body.messages[0],{role:'system',content:'Be terse.'})
 assert.equal(seen[0].body.messages[1].content,'hi')

 seen=[]
 assert.equal((await (await postSys('gemini-2.5-flash','Be factual.','u-gem-sys')).json()).answer,'google-sys')
 assert(seen[0].endpoint.includes('gemini-2.5-flash:generateContent'))
 assert.deepEqual(seen[0].body.systemInstruction,{parts:[{text:'Be factual.'}]})

 seen=[]
 assert.equal((await (await postSys('gemma-3-27b-it','Be poetic.','u-gemma-sys')).json()).answer,'google-sys')
 assert.equal(seen[0].body.systemInstruction,undefined)
 assert(seen[0].body.contents[0].parts[0].text.includes('Be poetic.'))
 assert(seen[0].body.contents[0].parts[0].text.includes('hi'))

 seen=[]
 assert.equal((await (await postSys('gpt-4.1-mini','Code only.','u-oai-sys')).json()).answer,'openai-sys')
 assert.equal(seen[0].body.instructions,'Code only.')

 seen=[]
 assert.equal((await (await postSys('claude-haiku-4-5','Think carefully.','u-ant-sys')).json()).answer,'anthropic-sys')
 assert.equal(seen[0].body.system,'Think carefully.')

 // 5. Whitespace-only system omitted; invalid type / oversize rejected with 400
 seen=[]
 assert.equal((await postSys('gemini-2.5-flash','   ','u-ws-sys')).status,200)
 assert.equal(seen[0].body.systemInstruction,undefined)
 assert.equal((await postSys('gpt-4.1-mini','   ','u-ws-oai')).status,200)
 assert.equal(seen[1].body.instructions,undefined)
 assert.equal((await postSys('claude-haiku-4-5','   ','u-ws-ant')).status,200)
 assert.equal(seen[2].body.system,undefined)
 assert.equal((await postSys('mistralai/mistral-small-3.1-24b-instruct:free','   ','u-ws-or')).status,200)
 assert.equal(seen[3].body.messages[0].role,'user')

 assert.equal((await postSys('gemini-2.5-flash',123,'u-bad-sys')).status,400)
 assert.equal((await postSys('gemini-2.5-flash','x'.repeat(4001),'u-long-sys')).status,400)

 // 6. Direct model ID skips Gemini/OpenRouter catalog fetches
 let touchedCatalog=false
 globalThis.fetch=async endpoint=>{
  if(String(endpoint).includes('pageSize')||String(endpoint).includes('openrouter.ai/api/v1/models'))touchedCatalog=true
  return Response.json({output:[{content:[{type:'output_text',text:'fast-direct'}]}]})
 }
 const directIdRes=await request('/chat',true,'gpt-4.1-mini','IN',{GEMINI_API_KEY:'k-skip',OPENROUTER_API_KEY:'r-skip',OPENAI_API_KEY:'o-skip'},{uid:'u-skip-cat'})
 assert.equal((await directIdRes.json()).answer,'fast-direct')
 assert.equal(touchedCatalog,false)

 globalThis.fetch=originalFetch
 console.log('Verified expanded catalog, allowlisted ID routing, native system prompts, Gemma folding and validation.')
}

// --- Task 3: Bundle, Poe bot catalog & safety checks ---
{
 const homeRes=await request('/',false)
 const csp=homeRes.headers.get('content-security-policy')||''
 assert(csp.includes("script-src 'nonce-"))
 assert(csp.includes("object-src 'none'"))
 const rendered=await homeRes.text()
 for(const id of ['id=tab-models','id=tab-bots','id=chips','id=create-bot','id=bot-editor','id=bot-bar','id=starter-row','id=catalog-list']){
  assert(rendered.includes(id),'missing '+id)
 }
 for(const cat of ['Official','Budget-friendly','Search','Image','Video','Audio','Programming','Custom']){
  assert(rendered.includes(cat),'missing category '+cat)
 }
 for(const name of [
  'Assistant','GPT-6.3-Astra','Claude-Opus-5.6','Claude-Fable-5.2','Gemini-4-Neon','Gemini-Helium','Gemini-4-Carbon','Gemini-4-Argon','Grok-4.7','Kimi-K3.1-Pro','Mistral-Large-4','Mistral-5-Flash','Mistral-5-Nano','Claude-Sonnet-5.6',
  'GPT-5.4-Nano','GPT-4o-mini','Gemini-3-Flash','GPT-4.1-mini','Gemini-3.5-Flash','GPT-OSS-120B-CS','Mistral-Small-3.1','Qwen3.5-Omni-Flash','Seed-2.0-Mini','Qwen3.5-Flash-EL',
  'Perplexity-Pro-Search','GPT-Researcher','Perplexity-Adv-Deep-Research','Perplexity-Sonar','Perplexity-Sonar-Rsn-Pro','Perplexity-Search','Exa-Search','Exa-Answer','Linkup-Standard',
  'GPT-Image-2.6-Sunburst','Nano-Banana-Pro','Nano-Banana-2','Grok-Imagine-Image','GPT-Image-2.5-Sunburst','GPT-Image-2','GPT-Image-2.6-Flare','GPT-5.5','GPT-5.4','Nano-Banana-2-Lite','GPT-5.4-Mini','GPT-Image-2.5-Flare','GPT-5.5-Pro',
  'Gemini-Omni-1.2-Flash','Grok-Imagine-Video','Kling-v3-Pro','Seedance-2.0','Veo-3.1-Fast','Wan-3.0','Seedance-2-Fast','Runway-Gen-4.5','Kling-O3','Veo-3.1-Lite','Hailuo-02-Standard','Kling-2.6-Pro','Kling-Omni','Kling-2.1-Std','Veo-3.1','Wan-2.7','MOSS-Video-and-Audio','Seedance-2.0-Pro-EL','Veo-v3.1-Fast','Pixverse-v5.6','Pixverse-v5','Kling-2.1-Pro',
  'ElevenLabs-v2.5-Turbo','Whisper-V3-Large-T','Gemini-3.1-Flash-TTS','ElevenLabs-Music-v2','Lyria-3','Hailuo-Music-v1.5','Stable-Audio-2.5','Lyria','GPT-Audio','GPT-Audio-1.5','Orpheus-TTS','Stable-Audio-2.0','GPT-Audio-Mini',
  'Gemini-3.1-Pro','GPT-5.3-Codex','GPT-5.4-Pro',
  'Code Architect','Research Brief','Writer Pro','Study Tutor','Prompt Engineer'
 ]){
  assert(rendered.includes(name),'missing bot '+name)
 }
 assert(rendered.includes('volt.customBots.v1'))
 assert(!rendered.includes('innerHTML'))
 assert(!rendered.includes('window.open('))
 assert(!rendered.includes('mock-secret'))
 console.log('Verified bundle markup, all 7 Poe categories, exact bot names, custom bot storage and DOM safety.')
}

// Exercise the bundled browser router without loading the SDK or making billable calls.
{
 const {runInNewContext}=await import('node:vm')
 const html=await (await request('/')).text()
 const code=html.slice(html.indexOf('const puterModels='),html.indexOf('function findProvider('))
 const model=(id,price=0)=>({id,modalities:{input:['text'],output:['text']},costs:{i:0,o:price},input_cost_key:'i',output_cost_key:'o'})
 const calls=[]
 const puter={auth:{isSignedIn:()=>true},ai:{
  listModels:async()=>[model('first:free'),model('paid'),model('costly:free',1),model('second:free')],
  chat:async(_,opts)=>{calls.push(opts.model);if(opts.model==='first:free')throw {status:429};return {message:{content:[{type:'text',text:'ok'}]}}}
 }}
 const auto=runInNewContext(code+";authorizedModel='Auto';()=>voltCloud('Auto',[{role:'user',content:'hello'}],'',1)",{puter,serial:1,window:{},msg(){},list(){}})
 assert.equal((await auto()).answer,'ok')
 assert.equal((await auto()).id,'second:free')
 assert.deepEqual(calls,['first:free','second:free','second:free'])
 puter.ai.chat=async()=>{throw Error('daily account limit')}
 await assert.rejects(auto,/account limit/)
 puter.ai.listModels=async()=>[model('paid'),model('costly:free',1)]
 await assert.rejects(auto,/No eligible/)
 console.log('Verified free-only routing, cooldown, account limits and paid exclusion.')
}
