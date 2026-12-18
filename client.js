const $=id=>document.getElementById(id), msg=t=>($('voice').open?$('vmsg'):$('notice')).textContent=t
let choice='Auto',models={},threads=[],active=null,consent=false,serial=0,translator,rec,local,paused=matchMedia('(prefers-reduced-motion: reduce)').matches
function stop(){rec?.abort();rec=null;window.speechSynthesis?.cancel()}
function btn(parent,title,fn){const b=document.createElement('button');b.textContent=title;b.onclick=fn;parent.append(b);return b}
function popup(title,info=''){const c=$('content');c.replaceChildren();for(const [tag,v] of [['h2',title],['p',info]]){const d=document.createElement(tag);d.textContent=v;c.append(d)}$('box').showModal();return c}
$('close').onclick=()=>$('box').close()
const examples=['Plan a 7-day trip to Japan','Refactor this Python code','Explain quantum computing']
function recent(parent,term=''){
 parent.replaceChildren()
 for(const th of threads.length?threads:examples.map(title=>({title}))){if(th.title.toLowerCase().includes(term.toLowerCase()))btn(parent,'▢　'+th.title.slice(0,45),()=>{reset();if(th.items){active=th;render()}else $('prompt').value=th.title;$('box').close()})}
}
function render(){
 const log=$('conversation');log.replaceChildren()
 log.hidden=!active;$('hero').hidden=!!active;document.querySelector('h1').hidden=!!active
 for(const {role,content} of active?.items||[]){const p=document.createElement('p');p.textContent=(role==='user'?'You':'Volt')+'\n'+content;log.append(p)}
 log.scrollTop=log.scrollHeight;recent($('recent'))
}
function hide(){for(const id of ['side','panel'])$(id).classList.remove('open')}
function reset(){serial++;active=null;local?.destroy();local=null;$('send').disabled=false;stop();hide();render();msg('');$('prompt').value=''}
$('new').onclick=reset
$('search').onclick=$('library').onclick=()=>{const c=popup('Library',threads.length?'Conversations in this tab':'Try a starter prompt');const q=document.createElement('input'),d=document.createElement('div');q.placeholder='Search';c.append(q,d);q.oninput=()=>recent(d,q.value);recent(d)}
$('left').onclick=()=>$('side').classList.toggle('open')
$('right').onclick=()=>$('panel').classList.toggle('open')
$('settings').onclick=()=>{const c=popup('Settings','History stays in this tab. Browser AI uses an available device model.');btn(c,'Switch theme',()=>document.body.classList.toggle('simple'));btn(c,'Toggle lightning',()=>{paused=!paused});btn(c,'Clear chat history',()=>{threads=[];reset();$('box').close()});c.append(document.querySelector('footer a').cloneNode(true))}
$('studio').onclick=()=>$('voice').showModal()
$('exit').onclick=()=>$('voice').close()
$('voice').onclose=()=>{serial++;stop();$('send').disabled=false}
$('plus').onclick=()=>$('file').click()
$('file').onchange=async()=>{const f=$('file').files[0];if(!f)return;if(f.size>9000)return msg('Choose a text file under 9 KB.');$('prompt').value=(await f.text()).slice(0,9500);$('file').value=''}
$('mic').onclick=()=>{const R=window.SpeechRecognition||window.webkitSpeechRecognition;if(!R)return msg('Speech recognition is unavailable here.');stop();rec=new R();rec.onresult=e=>$('prompt').value+=e.results[0][0].transcript;rec.onerror=()=>msg('Microphone unavailable.');rec.start()}
document.querySelectorAll('nav button').forEach((b,i)=>b.onclick=()=>{$('prompt').value=['Help me write ','Help me code ','Explain what is known about '][i];$('prompt').focus()})
function select(m){choice=m;$('auto').textContent='✧ '+m+' ﹀';$('box').close();hide();msg(models[m]||'');list()}
function picker(){const c=popup('Free Hybrid','Auto uses the first available free cloud model. Browser AI keeps messages on device.');for(const m of ['Auto',...Object.keys(models),'Browser AI'])btn(c,m,()=>select(m))}
$('mode').onclick=$('auto').onclick=picker
const sites=['https://chat.deepseek.com/','https://chat.qwen.ai/','https://ai.google.dev/gemma','https://www.llama.com/','https://chatgpt.com/','https://claude.ai/','https://gemini.google.com/']
function official(button,title,index){
 const wrap=document.createElement('div'),a=document.createElement('a')
 button.before(wrap);wrap.append(button,a);wrap.style.position='relative'
 a.href=sites[index];a.target='_blank';a.rel='noopener noreferrer';a.textContent='↗'
 a.title='Open '+title+' official website';a.setAttribute('aria-label',a.title)
 a.style.cssText='position:absolute;right:1px;top:50%;transform:translateY(-50%);color:#bde6ff;padding:.5em .66em'
 button.style.paddingRight='2.2em'
}

function list(){
 $('free').replaceChildren();$('paid').replaceChildren()
 const names=['DeepSeek','Qwen','Gemma','Llama','GPT','Claude','Gemini']
 for(const [i,m] of names.entries()){
 if(!m.toLowerCase().includes($('filter').value.toLowerCase()))continue
 const b=btn($(i<4?'free':'paid'),m,()=>{if(i<4&&models[m])select(m);else popup(m,i<4?'No free endpoint available right now.':'Paid access is locked. Free Gemini options appear under Free models when available.')})
 b.className='model'+(m===choice&&i<4?' active':'')
 const icon=document.createElement('i'),e=document.createElement('em')
 icon.style.backgroundPosition='-59.65em -'+([259,331,404,476,614,687,757][i]/21.42)+'em';b.prepend(icon);e.textContent=i<4?'':'🔒';b.append(e);official(b,m,i)
 }
 if(models.Gemini&&'gemini'.includes($('filter').value.toLowerCase()))btn($('free'),'✦　Gemini Flash-Lite　›',()=>select('Gemini')).className='model'
}
async function refresh(){try{const r=await fetch('/models');if(!r.ok)throw Error();const d=await r.json();models=d.models;$('status').textContent=Object.keys(models).length?'Updated just now':'Cloud unavailable here'}catch{$('status').textContent='Refresh failed'}list()}
$('filter').oninput=list;$('refresh').onclick=refresh
async function send(){
 const t=$('prompt').value.trim(),n=serial,m=choice
 if(!t||$('send').disabled)return
 const browser=m==='Browser AI'
 if(!browser&&!signed){const c=popup('Welcome to Volt','Sign in with ChatGPT or create an account to use cloud chat. No provider key required.');c.append(document.querySelector('footer a').cloneNode(true));return}
 if(!browser&&!consent){const c=popup('Cloud chat · 18+','Your messages and recent context go to Google or the selected free provider. Google may review and use free-tier data for training. Do not share sensitive information.');btn(c,'I am 18+ and agree to send',()=>{consent=true;$('box').close();send()});return}
 $('send').disabled=true;msg('Thinking…')
 const messages=[...(active?.items||[]).slice(-10),{role:'user',content:t}]
 try{
 let answer,id
 if(browser){if(!window.LanguageModel)throw Error('Browser AI unavailable. Try Auto.');local ||= await LanguageModel.create();answer=await local.prompt(t);id=m}
 else{const r=await fetch('/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({choice:m,adult:true,messages})});const data=await r.json();if(!r.ok)throw Error(data.error||'Sign in again.');answer=data.answer;id=data.id}
 if(n!==serial)return
 if(!active){active={title:t,items:[]};threads.unshift(active)}
 active.items.push(messages.at(-1),{role:'assistant',content:answer});render();$('prompt').value='';msg(id)
 }catch(e){if(n===serial)msg(e.message)}finally{if(n===serial)$('send').disabled=false}
}
$('send').onclick=send;$('prompt').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();send()}}
const cv=document.querySelector('canvas'),ctx=cv.getContext('2d')
let pointer
cv.onpointermove=e=>{pointer=[e.offsetX,e.offsetY]};cv.onpointerleave=()=>pointer=null
setInterval(()=>{if(document.hidden||active)return;const w=cv.width=cv.clientWidth,h=cv.height=cv.clientHeight;if(paused)return
ctx.shadowColor='#108aff';ctx.shadowBlur=12;ctx.strokeStyle='#8feaff'
for(let i=0;i<55;i++){ctx.fillStyle='#badfff';ctx.fillRect((i*137.32)%w,(i*43+Date.now()/65)%h,1.5,1.5)}
if(pointer)for(let j=0;j<3;j++){ctx.beginPath();ctx.moveTo(w*.49,h*.54);for(let k=1;k<=24;k++){const f=k/24;ctx.lineTo(w*.49*(1-f)+pointer[0]*f,h*.54*(1-f)+pointer[1]*f+(k===24?0:(Math.random()-.5)*18))}ctx.stroke()}},55)
reset();list();refresh();setInterval(refresh,300000)
for(const [k,v] of Object.entries({en:'English',hi:'Hindi',ur:'Urdu',es:'Spanish',fr:'French',de:'German',ar:'Arabic',zh:'Chinese',ja:'Japanese',pt:'Portuguese'}))for(const id of ['from','to'])$(id).add(new Option(v,k))
$('to').value='hi';$('from').onchange=$('to').onchange=()=>{stop();translator=null}
async function runVoice(mic){
 const n=serial,a=$('from').value,b=$('to').value
 try{
 if(a===b)throw Error('Choose two different languages.')
 if(!window.Translator)throw Error('This browser lacks the Translator API. Try a supported desktop Chrome browser.')
 msg('Preparing language pack…')
 const tr=translator||await Translator.create({sourceLanguage:a,targetLanguage:b})
 if(n!==serial)return
 translator=tr
 async function line(t){const out=await tr.translate(t);if(n!==serial)return;$('caption').textContent=t;$('result').textContent=out;if($('speak').checked){const u=new SpeechSynthesisUtterance(out);u.lang=b;speechSynthesis.speak(u)}}
 if(!mic){await line($('prompt').value);if(n===serial)msg('');return}
 const R=window.SpeechRecognition||window.webkitSpeechRecognition
 if(!R)throw Error('Microphone recognition unavailable. Type instead.')
 stop();const r=rec=new R();r.lang=a;r.continuous=true
 r.onresult=e=>{if(rec===r)line(e.results[e.resultIndex][0].transcript).catch(()=>msg('Translation failed.'))}
 r.onerror=e=>{if(rec===r){rec=null;msg('Microphone: '+e.error)}}
 r.onend=()=>{if(rec===r){rec=null;msg('Microphone stopped.')}}
 r.start();msg('Listening…')
 }catch(e){if(n===serial)msg(e.message)}
}
$('listen').onclick=()=>runVoice(true);$('stop').onclick=()=>{serial++;stop();msg('Stopped.')}


