const msg=$('msg'),main=document.querySelector('main'),historyList=[]
let engine='Basic replies',worker,job=0,busy=false,ready=false,session
function pauseMic(){
 const r=rec;rec=null
 try{r?.abort()}catch{}
 $('mic').innerHTML=icon('mic')
 $('mic').classList.remove('on')
 $('mic').setAttribute('aria-label','Speak')
 $('status').textContent=''
}
function resize(){
 msg.style.height='auto';msg.style.height=msg.scrollHeight+'px'
 $('send').disabled=!busy&&!msg.value.trim()
}
function dictate(t){
 msg.value=[msg.value.trimEnd(),t.trim()].filter(Boolean).join(' ').slice(0,4000)
 resize();msg.scrollTop=msg.scrollHeight
}
function add(t,me=false){
 $('welcome').hidden=true
 const d=document.createElement('div')
 d.className=me?'me':'reply';d.textContent=t;$('log').append(d)
 historyList.push({role:me?'user':'assistant',content:t})
 main.scrollTop=main.scrollHeight
}
function setQuiet(v){
 quiet=v
 $('quiet').setAttribute('aria-pressed',v)
 $('quiet').textContent=v?'Resume replies':'Just listen'
 if(v&&busy)cancel()
}
function label(s){engine=s;$('engine').textContent=s}
function finishJob(){
 busy=false;$('send').innerHTML=icon('send');$('send').setAttribute('aria-label','Send message')
 $('status').textContent='';resize()
}
function cancel(){
 job++;clearTimeout(timer);session?.destroy();session=null
 if(worker&&busy){worker.terminate();worker=null;ready=false;label('Basic replies')}
 finishJob()
}
function reset(){
 pauseMic();cancel();setQuiet(false);historyList.length=0
 $('log').replaceChildren();msg.value='';resize();$('welcome').hidden=false;consent=false
 if(audio)$('sound').click()
}
function askClear(){
 pauseMic()
 popup('<h2>Clear this chat?</h2><p>Messages and your unsent draft will disappear from this tab.</p><button class="primary big" id=confirmClear>Clear and start over</button><button class=big onclick="modal.close()">Keep chatting</button>')
 $('confirmClear').onclick=()=>{modal.close();reset()}
}
function settings(){
 pauseMic()
 popup('<h2>Your space</h2><p>Basic replies use simple patterns and can miss context. On-device AI can answer more questions and may make mistakes.</p><button class="big primary" id=selectAI>'+engine+' · Change</button><button class=big id=silent>'+(quiet?'Resume replies':'Just listen')+'</button><button class=big id=erase>Clear chat</button><small>Messages stay in this tab until cleared or reloaded. Captions may use your browser’s online speech service. SayListen provides no emergency monitoring.</small><button class=big onclick="modal.close()">Done</button>')
 $('selectAI').onclick=options
 $('silent').onclick=()=>{setQuiet(!quiet);modal.close()}
 $('erase').onclick=askClear
}
function options(){
 pauseMic()
 popup('<h2>Choose replies</h2><p>Basic replies cover common feelings and simple questions. For broader questions, enable AI on this device.</p><button class=big id=basic>Basic replies</button>'+(window.LanguageModel?'<button class="big primary" id=native>Use browser AI</button>':'')+'<button class="big primary" id=download>Download local AI</button><small>The optional Qwen model downloads about 550 MB from Hugging Face and uses WebAssembly. It may be slow on phones. Browser AI may require its own download. Chat text stays on this device.</small><button class=big onclick="modal.close()">Back</button>')
 $('basic').onclick=()=>{cancel();worker?.terminate();worker=null;ready=false;label('Basic replies');modal.close()}
 if($('native'))$('native').onclick=async()=>{
  $('basic').click();const id=job;label('Preparing…')
  try{const m=await LanguageModel.create();m.destroy();if(id===job)label('Browser AI')}
  catch{if(id===job){label('Basic replies');$('status').textContent='Browser AI unavailable here. Try Download local AI.'}}
 }
 $('download').onclick=()=>{$('basic').click();downloadAI()}
}
function directAnswer(t){
 const query=t.trim().toLowerCase().replace(/[?.!]+$/,'')
 const place=query.match(/^(?:what(?: is|.s) |tell me )?(?:the )?capital (?:city )?of (?:the )?([a-z ]+)$/)?.[1]
 const capitals={japan:'Tokyo',india:'New Delhi',karnataka:'Bengaluru',france:'Paris',italy:'Rome',china:'Beijing',australia:'Canberra',germany:'Berlin',canada:'Ottawa',usa:'Washington, D.C.',uk:'London','united kingdom':'London','united states':'Washington, D.C.',brazil:'Brasília',spain:'Madrid',nepal:'Kathmandu',bangladesh:'Dhaka',pakistan:'Islamabad',russia:'Moscow',egypt:'Cairo','south korea':'Seoul'}
 if(place&&Object.hasOwn(capitals,place))return capitals[place]
 if(/^(?:what(?:'s| is) |calculate )?-?\d+(?:\.\d+)?\s*([+*x/÷-])\s*(-?\d+(?:\.\d+)?)$/.test(query))return basicReply(query)
}
const instruction='You are SayListen. Reply to the latest message in the user’s language. Answer direct questions accurately and admit uncertainty. For personal disclosures, reflect specific feelings gently without assuming details. Offer advice only when asked. No diagnoses, platitudes or pretend human experiences. Avoid repeating yourself. Use 1–4 short natural sentences.'
function downloadAI(){
 label('Loading AI…')
 try{
 const w=worker=new Worker('model.js',{type:'module'})
 w.onerror=()=>fail(w)
 w.onmessage=({data})=>{
  if(worker!==w)return
  if(data.error)return fail(w)
  if(data.ready){ready=true;label('Local AI');return}
  if(data.progress!==undefined){label('Loading '+data.progress+'%');return}
  if(job===data.id&&busy){clearTimeout(timer);finishJob();add(data.text||basicReply(historyList.at(-1).content))}
 }
 }catch{fail(worker)}
}
function fail(w){
 if(w!==worker)return
 w?.terminate();worker=null;ready=false;label('Basic replies')
 if(busy){cancel();add(basicReply(historyList.at(-1).content))}
 $('status').textContent='AI unavailable on this device. Using basic replies.'
}
function urgent(t){
 return /\b(suicidal|kill myself|end my life|want to die|hurt myself|harm myself|don.t want to live|about to overdose|took an overdose)\b/i.test(t)
}
function basicReply(raw){
 const t=raw.toLowerCase().replaceAll('’',"'"),prev=historyList.filter(m=>m.role==='user').at(-2)?.content
 const choose=(a,b)=>historyList.some(m=>m.role==='assistant'&&m.content===a)?b:a
 const math=t.match(/^(?:what(?:'s| is) |calculate )?(-?\d+(?:\.\d+)?)\s*([+*x/÷-])\s*(-?\d+(?:\.\d+)?)\??$/)
 if(math){let [,x,op,y]=math,a=Number(x),b=Number(y);return !b&&'/÷'.includes(op)?'Division by zero is undefined.':String(({'+':a+b,'-':a-b,'*':a*b,x:a*b,'/':a/b,'÷':a/b})[op])}
 if(/^(hi+|hey+|hello|hola|namaste|good (morning|evening))\b[!.? ]*$/.test(t))return 'Hi, I’m here. How’s your day going?'
 if(/who are you|what is saylisten|are you (a bot|real|human)/.test(t))return 'I’m SayListen, a listening app. You can talk, type, or turn on Just listen for silence.'
 if(/how are you/.test(t))return 'I don’t have feelings of my own, but I’m here with you. How are you doing?'
 if(/just (want|need) to vent|no advice|don.t give me advice/.test(t))return 'Of course. I’ll leave the advice out. You can say it however it comes.'
 if(/what (did i (say|ask)|was my last message)/.test(t))return prev?'Your previous message was “'+prev+'”':'This is the first message I can see.'
 if(/i (?:just )?(?:feel|am|'m) (?:so |really )?(?:confused|lost|stuck)/.test(t))return 'It sounds like you’re unsure where to go from here. What feels most tangled right now?'
 if(/miss (my|him|her|them)|homesick/.test(t))return 'Missing someone can show up in the smallest moments. What reminded you of them today?'
 if(/^(thank|thanks|ty\b)/.test(t))return 'You’re welcome. I’m glad you shared that with me.'
 if(/(happy|excited).*(sad|nervous|scared|anxious)|(sad|nervous|scared|anxious).*\b(happy|excited)/.test(t))return 'It sounds like you’re holding two feelings at once. There’s room for both here.'
 if(/what should i do|any advice|how (do|can) i (cope|calm|feel better)|give me advice/.test(t)){
 const context=t+' '+(prev||'').toLowerCase()
 if(/exam|study/.test(context))return 'One small starting point could be choosing a single topic and trying one practice question. Which subject feels hardest right now?'
 if(/friend|fight|argument/.test(context))return 'If it feels safe, you could start with “I’ve been thinking about what happened. Can we talk about it?”'
 return 'Could we start with the part you can influence today? One option is to name one small thing that might make the next hour a little easier.'
 }
 if(/\b(died|passed away|grieving|funeral|lost my (mom|dad|mother|father|dog|cat))\b/.test(t))return 'I’m so sorry for your loss. If you’d like to tell me about them, I’d love to hear what you remember.'
 if(/broke up|breakup|left me|heartbroken|dumped/.test(t))return 'Losing someone who was part of your everyday life can leave a big gap. What are you missing most right now?'
 if(/lost my job|laid off|fired|rejected|failed/.test(t))return 'That sounds disappointing, especially if you’d put a lot into it. What part of it is hardest to sit with?'
 if(/lonely|alone|no one cares|nobody (cares|listens)|ignored/.test(t))return choose('It hurts to feel unseen. What do you wish someone had noticed today?','I hear how much you want someone to show up for you.')
 if(/angry|furious|annoyed|frustrat|pissed|irritated/.test(t))return choose('That sounds frustrating. What happened that pushed it over the edge?','I hear the anger in that. You can say the messy parts here too.')
 if(/anxi|scared|panic|afraid|worr|nervous|stressed|overwhelm/.test(t))return /exam|interview/.test(t)?'That pressure can feel intense when the outcome matters so much. What part are you most worried about?':choose('It sounds like your mind is carrying a lot right now. What keeps coming back to you?','That uncertainty sounds hard to sit with. I’m here.')
 if(/not happy|unhappy|sad|cry|depress|upset|\blow\b|empty|miserable|worthless/.test(t))return choose('I’m sorry it feels so heavy right now. Did something happen today, or has this been building for a while?','You don’t have to put a positive spin on it here. I’m listening.')
 if(/tired|exhaust|burnt out|burned out/.test(t))return 'You sound worn out. What’s been taking the most out of you lately?'
 if(/guilt|ashamed|regret/.test(t))return 'It sounds like you’re going over it again and again. What do you wish had gone differently?'
 if(/\b(happy|excited|thrilled|proud|won|passed|promoted|got the job|got a job|got selected)\b/.test(t))return choose('That’s lovely to hear! What was the best part for you?','I’m glad you got to have that moment. Thanks for sharing it with me.')
 if(prev&&/^(why|really|yes|no|idk|i don.t know|for a while)[?.! ]*$/.test(t))return 'We can stay with what you said earlier about “'+prev.slice(0,65)+'”. What feels most important about it now?'
 if(/\?|^(what|why|how|when|where|can|is|do|will|who|tell me|explain|write)\b/.test(t))return 'I don’t have a reliable answer in Basic replies. Tap Basic replies below to try on-device AI for broader questions.'
 return choose('I’m listening. What part of that matters most to you?','Take your time. You can keep going if you’d like.')
}
async function send(){
 if(busy){cancel();return}
 let t=msg.value.trim();if(!t)return
 pauseMic();msg.value='';resize();add(t,true)
 if(urgent(t)){add('I’m glad you told me. Are you in immediate danger or have you already taken something or hurt yourself? If so, call local emergency services now or go to the nearest emergency department. If you can, move away from anything you could use to hurt yourself and ask someone you trust to stay with you.');return}
 if(/^(please )?(just listen|don.t (respond|reply)|stay silent)[.! ]*$/i.test(t)){setQuiet(true);return}
 if(/^(please )?(reply|respond|answer me|talk to me|resume replies|can you reply|can you answer)\b/i.test(t))setQuiet(false)
 if(quiet)return
 if(/^(please )?(reply|respond|answer me|can you reply|can you answer)[.!? ]*$/i.test(t)&&historyList.length>1)t=historyList.filter(m=>m.role==='user').at(-2)?.content||t
 const id=++job
 busy=true;$('send').disabled=false;$('send').textContent='■';$('send').setAttribute('aria-label','Stop reply')
 $('status').textContent='Thinking…'
 const messages=historyList.slice(-8).map(m=>({...m,content:m.content.slice(-1200)}))
 while(messages[0]?.role==='assistant')messages.shift()
 const direct=directAnswer(t)
 if(direct){finishJob();add(direct);return}
 if(ready&&worker){worker.postMessage({id,messages,instruction});timer=setTimeout(()=>fail(worker),90000);return}
 if(engine==='Browser AI'){
  try{
   timer=setTimeout(()=>{if(job===id){cancel();add(basicReply(t))}},45000)
   const model=await LanguageModel.create({initialPrompts:[{role:'system',content:instruction},...messages.slice(0,-1)]})
   if(job!==id){model.destroy();return}
   session=model;const reply=await model.prompt(t)
   if(job!==id)return
   session.destroy();session=null;clearTimeout(timer);finishJob();add(reply);return
  }catch{if(id!==job)return;clearTimeout(timer);label('Basic replies')}
 }
 timer=setTimeout(()=>{if(job===id){finishJob();add(basicReply(t))}},420)
}
$('composer').onsubmit=e=>{e.preventDefault();send()}
msg.oninput=resize
msg.onkeydown=e=>{if(!e.isComposing&&e.key==='Enter'&&!e.shiftKey&&matchMedia('(pointer:fine)').matches){e.preventDefault();if(!busy)send()}}
$('mic').onclick=()=>{if(busy)cancel();voice()}
$('clear').onclick=askClear
$('quiet').onclick=()=>setQuiet(!quiet)
$('settings').onclick=settings
$('engine').onclick=options
$('more').onclick=()=>{
 pauseMic()
 popup('<h2>Chat options</h2><button class=big id=changeVoice>Choose voice mode</button><button class=big id=changeAI>Reply settings</button><button class=big id=restart>Clear chat</button><button class=big onclick="modal.close()">Close</button>')
 $('changeVoice').onclick=()=>{consent=false;modal.close();voice()}
 $('changeAI').onclick=settings;$('restart').onclick=askClear
}
document.onvisibilitychange=()=>{if(document.hidden)pauseMic()}
window.onpagehide=()=>{reset();modal.close()}
pauseMic();finishJob()
if(window.LanguageModel?.availability)LanguageModel.availability().then(a=>{if(a==='available'&&!worker&&!historyList.length)label('Browser AI')}).catch(()=>{})
if(window.visualViewport){
 const fit=()=>{
  if(visualViewport.scale!==1)return
  document.body.style.setProperty('--usable',visualViewport.height+'px')
  if(document.activeElement===msg)main.scrollTop=main.scrollHeight
 }
 visualViewport.addEventListener('resize',fit);fit()
}
