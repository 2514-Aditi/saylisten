const msg=$('msg'),main=document.querySelector('main'),historyList=[]
let engine='Basic replies',worker,job=0,busy=false,ready=false,session
function resize(){
 msg.style.height='auto';msg.style.height=msg.scrollHeight+'px'
 $('send').disabled=!!rec||(!busy&&!msg.value.trim())
}
function add(t,me=false){
 $('welcome').hidden=true
 const d=document.createElement('div')
 d.className=me?'me':'reply';d.textContent=t;$('log').append(d)
 historyList.push({role:me?'user':'assistant',content:t})
 main.scrollTop=main.scrollHeight
}
let nativeReady=false
function hints(){
 $('modeHint').textContent=quiet?'Your words appear here. No replies.':'I’ll respond when you send a message.'
 $('notice').textContent=quiet?('Speech may be processed online or use a ~40 MB local download.'+(!nativeReady&&!ready?' Reply to me may download ~550 MB.':'')):(ready||engine==='Browser AI'?'On-device AI can make mistakes.':worker?engine+' · Using built-in responses for now.':'Using built-in responses.')+' Browser dictation may run online.'
}
function setQuiet(v){
 quiet=v
 $('quiet').setAttribute('aria-pressed',String(v))
 $('respond').setAttribute('aria-pressed',String(!v))
 if(v){
  if(busy)cancel()
  if(worker&&!ready){worker.terminate();worker=null;label('Basic replies')}
 }else if(!worker){
  if(nativeReady)label('Browser AI')
  else downloadAI()
 }
 hints()
}
function label(s){engine=s;hints()}
function finishJob(){
 busy=false;$('send').innerHTML=icon('send');$('send').setAttribute('aria-label','Send message')
 $('status').textContent='';resize()
}
function cancel(){
 job++;clearTimeout(timer);session?.destroy();session=null

 finishJob()
}
function reset(){
 voiceDraft=false;pauseMic();cancel();setQuiet(true);historyList.length=0
 $('log').replaceChildren();msg.value='';resize();$('welcome').hidden=false;consent=false
 if(audio)$('sound').click()
}
function askClear(){
 pauseMic()
 popup('<h2>Clear this chat?</h2><p>Messages and your unsent draft will disappear from this tab.</p><button class="primary big" id=confirmClear>Clear and start over</button><button class=big onclick="modal.close()">Keep chatting</button>')
 $('confirmClear').onclick=()=>{modal.close();reset()}
}
function directAnswer(t){
 const query=t.trim().toLowerCase().replace(/[?.!]+$/,'')
 const place=query.match(/^(?:what(?: is|.s) |tell me )?(?:the )?capital (?:city )?of (?:the )?([a-z ]+)$/)?.[1]
 const capitals={japan:'Tokyo',india:'New Delhi',karnataka:'Bengaluru',france:'Paris',italy:'Rome',china:'Beijing',australia:'Canberra',germany:'Berlin',canada:'Ottawa',usa:'Washington, D.C.',uk:'London','united kingdom':'London','united states':'Washington, D.C.',brazil:'Brasília',spain:'Madrid',nepal:'Kathmandu',bangladesh:'Dhaka',pakistan:'Islamabad',russia:'Moscow',egypt:'Cairo','south korea':'Seoul'}
 if(place&&Object.hasOwn(capitals,place))return capitals[place]
 if(/^(?:what(?:'s| is) |calculate )?-?\d+(?:\.\d+)?\s*([+*x/÷-])\s*(-?\d+(?:\.\d+)?)$/.test(query))return basicReply(query)
}
const basePrompt='You are SayListen. Reply to the latest message in the user’s language. Answer direct questions accurately and admit uncertainty. For personal disclosures, reflect specific feelings gently without assuming details. Offer advice only when asked. No diagnoses, platitudes or pretend human experiences. Avoid repeating yourself. Use 1–4 short natural sentences.'
function downloadAI(){
 label('Loading AI…')
 try{
 const w=worker=new Worker('model.js?v=9',{type:'module'})
 w.onerror=()=>fail(w)
 w.onmessage=({data})=>{
  if(worker!==w)return
  if(data.error)return fail(w)
  if(data.ready){ready=true;label('Local AI');return}
  if(data.progress!==undefined){label('Loading '+data.progress+'%');return}
  if(!quiet&&job===data.id&&busy){clearTimeout(timer);finishJob();add(checked(data.text,historyList.at(-1).content))}
 }
 }catch{fail(worker)}
}
function fail(w){
 if(w!==worker)return
 w?.terminate();worker=null;ready=false;label('Basic replies')
 if(busy&&!quiet){cancel();add(basicReply(historyList.at(-1).content))}
 if(!quiet&&!rec)$('status').textContent='AI unavailable on this device. Using built-in responses.'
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
 if(/interview/.test(context))return 'One way to make the interview feel more familiar is to practise telling the story of a project you know well. Would it help to try one question here?'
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
 if(/\?|^(what|why|how|when|where|can|is|do|will|who|tell me|explain|write)\b/.test(t))return 'I’m not sure of the answer, and I don’t want to guess.'
 return choose('I’m listening. What part of that matters most to you?','Take your time. You can keep going if you’d like.')
}
async function send(){
 if(rec)return
 if(busy){cancel();return}
 let t=msg.value.trim();if(!t)return
 voiceDraft=false;pauseMic();msg.value='';resize();add(t,true)
 if(quiet)return
 if(urgent(t)){add('I’m glad you told me. Are you in immediate danger or have you already taken something or hurt yourself? If so, call local emergency services now or go to the nearest emergency department. If you can, move away from anything you could use to hurt yourself and ask someone you trust to stay with you.');return}
 if(/^(please )?(just listen|don.t (respond|reply)|stay silent)[.! ]*$/i.test(t)){setQuiet(true);return}
 const id=++job
 busy=true;$('send').disabled=false;$('send').textContent='■';$('send').setAttribute('aria-label','Stop reply')
 $('status').textContent='Thinking…'
 const messages=[]
 for(const m of historyList.slice(-7)){
  if(m.role==='user'&&messages.at(-1)?.role==='user')messages.at(-1).content=(messages.at(-1).content+'\n'+m.content).slice(-1800)
  else messages.push({...m,content:m.content.slice(-1200)})
 }
 const instruction=basePrompt+' Use one concrete detail they actually shared. Never invent feelings, people or backstory. Do not start with I understand. Ask at most one gentle question, only when it helps. If the user wants comfort, avoid instructions or a list.'
 while(messages[0]?.role==='assistant')messages.shift()
 const direct=directAnswer(t)||reflection(t)
 if(direct){timer=setTimeout(()=>{if(id===job){finishJob();add(direct)}},300);return}
 if(ready&&worker){worker.postMessage({id,messages,instruction});timer=setTimeout(()=>fail(worker),90000);return}
 if(engine==='Browser AI'){
  try{
   timer=setTimeout(()=>{if(job===id){cancel();add(basicReply(t))}},45000)
   const model=await LanguageModel.create({initialPrompts:[{role:'system',content:instruction},...messages.slice(0,-1)]})
   if(job!==id){model.destroy();return}
   session=model;const reply=await model.prompt(messages.at(-1).content)
   if(job!==id)return
   session.destroy();session=null;clearTimeout(timer);finishJob();add(checked(reply,t));return
  }catch{if(id!==job)return;clearTimeout(timer);label('Basic replies')}
 }
 timer=setTimeout(()=>{if(job===id){finishJob();add(basicReply(t))}},420)
}
$('composer').onsubmit=e=>{e.preventDefault();send()}
msg.oninput=()=>{if(!msg.value.trim())voiceDraft=false;micLabel();resize()}
msg.onkeydown=e=>{if(!e.isComposing&&e.key==='Enter'&&!e.shiftKey&&matchMedia('(pointer:fine)').matches&&!voiceDraft){e.preventDefault();if(!busy&&!rec)send()}}
$('mic').onclick=()=>{if(busy)cancel();voice()}
$('clear').onclick=askClear
$('quiet').onclick=()=>setQuiet(true)
$('respond').onclick=()=>{if(quiet)setQuiet(false)}
document.onvisibilitychange=()=>{if(document.hidden&&rec)pauseMic()}
window.onpagehide=()=>{reset();modal.close()}
pauseMic();finishJob();hints()
if(window.LanguageModel?.availability)LanguageModel.availability().then(a=>{if(a==='available'){nativeReady=true;hints()}}).catch(()=>{})
if(window.visualViewport){
 const fit=()=>{
  if(visualViewport.scale!==1)return
  document.body.style.setProperty('--usable',visualViewport.height+'px')
  if(document.activeElement===msg)main.scrollTop=main.scrollHeight
 }
 visualViewport.addEventListener('resize',fit);fit()
}

// Prefer grounded reflections for situations where a small model often misses the nuance.
function reflection(raw){
 const t=raw.toLowerCase().replaceAll('’',"'")
 const prior=historyList.slice(0,-1).filter(m=>m.role==='user').slice(-2).map(m=>m.content.toLowerCase()).join(' ')
 const recent=historyList.filter(m=>m.role==='assistant').slice(-5).map(m=>m.content)
 const fresh=(...choices)=>choices.find(line=>!recent.includes(line))
 const advice=/what (can|should|do) i do|advice|suggest|how (can|do|should) i|help me (with|to)/.test(t)&&!/no advice|don.t (want|give)/.test(t)
 if(advice)return
 const follow=/^(i |it|that|they|he|she|yes|no|and|but|still|i just|i can.t|i feel|because|again|mostly|why|the |my parents|i don.t|i did|i tried)/.test(t)
 const exam=/\b(exam\w*|test|gate|results?|interview|finals)\b/
 const loss=/\b(died|passed away|funeral|lost my (dad|mom|mother|father|dog|cat|friend|grandma|grandpa))\b/
 const job=/\b(job|offer|promot\w*|hired|workplace)\b/
 const scared=/nervous|fear|afraid|scared|anxi|panic|stress|worr|terrified/
 const success=/\b(passed|cleared|aced|got selected|selected me|finally did it|made it|got (the |a |my )?(job|offer)|promoted|hired me)\b/
 const failed=/\b(failed|rejected|didn.t (get|pass|make|clear)|not selected|couldn.t (pass|clear))\b/
 const lonely=/alone|lonely|nobody|no one|left out|invisible/
 const sad=/sad|crying|upset|heartbroken|hurt|lonely|empty|miss (my|him|her|them)/
 const joy=/happy|thrilled|excited|proud|relieved/
 if(/not (sad|angry|upset|anxious|scared|nervous) anymore/.test(t))return fresh('It sounds like something has shifted for you. What feels different now?')
 if(/not (?:even )?happy/.test(t)&&!success.test(t+' '+prior))return 'It sounds like things haven’t been feeling good lately. What’s been weighing on you?'
 if(loss.test(t)){
  const who=t.match(/\b(?:my|our) (dad|mom|mother|father|dog|cat|friend|grandma|grandpa|brother|sister|partner)\b/)?.[1]
  if(who)return fresh('I’m so sorry about your '+who+'. If there’s a memory of them you’d like to put into words, there’s space for it here.','I’m sorry. You don’t have to explain how much your '+who+' meant to you.')
 }
 if(loss.test(prior)&&/miss|remember|their voice|call (him|her|them)|still|every day/.test(t))return fresh('It’s those ordinary moments when you’d reach for them that can make the loss feel so present.','What’s one little thing about them you wish more people knew?')
 if(/not (even )?happy|don.t feel happy|should be happy|feel nothing/.test(t)&&success.test(t+' '+prior))return fresh('Getting something you worked for doesn’t mean you have to feel happy right away. What did you notice when you heard the news?')
 if(/(got|accepted|starting|start|new|first|offered)/.test(t)&&job.test(t)&&scared.test(t)&&!failed.test(t))return fresh('A new job can feel like a big unknown, even when you wanted it. What part of starting is making you nervous?','You can want this opportunity and still feel unsure about stepping into it.')
 if(/moving|leaving home|moving away/.test(t)&&joy.test(t)&&sad.test(t))return fresh('You can be excited for the place you’re going and already miss what you’re leaving behind. Both make sense.')
 if(/parents|mom|dad|family/.test(t)&&/disappoint|let .*down|tell|expect/.test(t)&&exam.test(t+' '+prior))return fresh('It sounds like you’re carrying two things here — the result itself and what it might mean to your family. What do you wish they understood about your effort?','Their reaction seems to be weighing on you as much as the result.')
 if(/wish i could tell|can.t tell|nobody to tell/.test(t)&&job.test(prior))return fresh('It sounds like you want to share the news about work, but something is getting in the way. What makes it hard to tell them?')
 if(exam.test(t)||follow&&exam.test(prior)&&!job.test(t)){
  const name=/interview/.test(t+' '+prior)?'interview':/\bgate\b/.test(t+' '+prior)?'GATE exam':'exam'
  if(failed.test(t)&&!/(if i|might|scared i|afraid i|think i) failed/.test(t))return fresh('I’m sorry the '+name+' didn’t go the way you hoped.'+(/hard|studied|months|prepared/.test(t)?' It hurts when the result doesn’t show the effort you put in.':' What’s been hardest since you found out?'),'That result can sting. You don’t have to figure out the next step right now.')
  if(success.test(t)&&!/(haven.t|not|wish|if|hope) /.test(t))return fresh('You did it!'+(scared.test(prior)?' After all that worry about the '+name+', what was it like to see the result?':' What was the first thing you did when you found out?'))
  if(scared.test(t)||/what if i fail|blank out/.test(t))return fresh('It sounds like your mind keeps jumping ahead to what could go wrong in the '+name+'. Which thought keeps coming back?','That pressure around the '+name+' is still there. What feels most at stake for you?')
  if(/worked|studied|tried|prepared|months|hours/.test(t)&&failed.test(prior))return fresh('That’s what makes this sting. You know how much time you gave it, and the result doesn’t show that.')
 }
 if(/birthday/.test(t)&&/forgot|nobody|no one|didn.t (call|wish|remember)/.test(t))return fresh('It hurts to spend your birthday waiting for someone to remember. Was there a particular person you hoped to hear from?')
 if(/friend|group|party|everyone/.test(t)&&/without me|left out|didn.t invite|excluded|not invited/.test(t))return fresh('Finding out they made plans without you can make you wonder where you stand with them. That’s a painful question to be left with.')
 if(/ignored|left me on read|didn.t (text|reply)|hasn.t replied|not replying/.test(t))return fresh('Waiting for a reply leaves so much room to wonder what happened. What were you hoping they’d say?','You reached out and got silence back. That can hurt.')
 if(lonely.test(t)&&/surrounded|around|people|friends|crowd/.test(t))return fresh('There’s a particular loneliness in being around people and still feeling unseen. What do you wish someone there had noticed?')
 if(/miss/.test(t)&&/broke up|breakup|ex\b/.test(t+' '+prior))return fresh('Missing them after a breakup makes sense. Is it a particular moment together that keeps coming back?')
 if(/lost my job|laid off|got fired/.test(t))return fresh('I’m sorry you lost your job. That can change so much about an ordinary day all at once. What’s on your mind most right now?')
 if(/rejected|didn.t get|turned down/.test(t)&&job.test(t))return fresh('I’m sorry about the rejection. It can hurt to let go of the future you’d started picturing in that job.')
 if(success.test(t)&&job.test(t)&&!failed.test(t)&&!sad.test(t)&&!/wish|hope|if i|haven.t|not /.test(t))return fresh('You got it!'+(/finally|after|months|waiting/.test(t)?' That sounds like a long wait coming to an end.':' How did you find out?'))
 if(/happy for/.test(t)&&/jealous|envious|sad|behind/.test(t))return fresh('You can genuinely be happy for them and ache for something you want for yourself. One feeling doesn’t cancel out the other.')
 if(/tired|exhaust|drained/.test(t)&&/pretend|strong|everyone|taking care/.test(t))return fresh('It sounds exhausting to keep showing up for everyone while holding so much in. You don’t have to sound okay here.')
 if(/no advice|just (listen|vent)|don.t (want|give).*advice/.test(t))return 'I’ll leave the advice out. Go ahead, I’m listening.'
 if(/^(i don.t know|idk|not sure)[.! ]*$/.test(t))return 'That’s okay. We can leave it unfinished for a moment.'
}
function checked(text,t){
 const line=String(text||'').trim()
 const repetitive=historyList.some(m=>m.role==='assistant'&&m.content===line)
 if(!line||repetitive||/as an ai|language model|i know exactly|you should|everything happens for a reason|i.ve been there|<\|/i.test(line))return basicReply(t)
 return line
}
