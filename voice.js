let voiceDraft=false,method='dictate'
function micLabel(){
 const active=!!rec, label=active?'Pause':voiceDraft&&msg.value.trim()?'Resume':'Talk'
 $('mic').innerHTML=(active?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14" stroke-width="4"/></svg>':icon('mic'))+' '+label
 $('mic').setAttribute('aria-label',active?'Pause microphone':label==='Talk'?'Start talking':'Resume talking')
 $('mic').classList.toggle('on',active)
}
function cleanup(s){
 clearTimeout(s.watch);clearTimeout(s.finish);cancelAnimationFrame(s.frame)
 if(s.reader)s.reader.onaudioprocess=null
 s.stream?.getTracks().forEach(t=>t.stop())
 try{s.ctx?.close().catch(()=>{})}catch{}
 try{s.r?.abort()}catch{}
 s.decoder?.terminate()
}
function pauseMic(){
 const s=rec;rec=null
 if(s)cleanup(s)
 $('recording').hidden=true
 msg.readOnly=false;msg.placeholder='Tap Talk or type a message…'
 $('mic').disabled=false;$('done').disabled=false
 $('status').replaceChildren()
 micLabel();resize()
}
function review(s,note){
 if(rec!==s)return
 pauseMic()
 $('status').textContent=note||(s.words?'Review your words, then tap ↑ to send.':'No words detected. Tap Talk to try again.')
 msg.scrollTop=msg.scrollHeight
}
function draft(s,words){
 if(rec!==s)return
 s.words=words.trim()
 if(!s.words)return
 const full=s.prefix+[s.prefix&&!/\s$/.test(s.prefix)?' ':'',s.words].join('')
 msg.value=full.slice(0,4000);voiceDraft=true;resize();msg.scrollTop=msg.scrollHeight
 if(full.length>=4000)review(s,'Draft limit reached. Review the first 4,000 characters before sending.')
}
function wave(s){
 if(rec!==s||s.stopping)return
 const canvas=$('wave'),pen=canvas.getContext('2d'),samples=s.samples
 s.analyser.getFloatTimeDomainData(samples)
 const elapsed=Math.floor((performance.now()-s.started)/1000)
 $('clock').textContent=Math.floor(elapsed/60)+':'+String(elapsed%60).padStart(2,'0')
 let energy=0
 for(const v of samples)energy+=v*v
 const strength=Math.sqrt(energy/samples.length)
 if(strength>.01)s.heard=true
 if(!s.tick||performance.now()-s.tick>45){
  s.tick=performance.now();s.bars.shift();s.bars.push(Math.max(5,Math.min(78,Math.sqrt(strength)*245)))
  pen.clearRect(0,0,900,84);pen.strokeStyle=getComputedStyle(canvas).color;pen.lineWidth=7;pen.lineCap='round'
  pen.beginPath()
  s.bars.forEach((h,i)=>{pen.moveTo(8+i*14,42-h/2);pen.lineTo(8+i*14,42+h/2)})
  pen.stroke()
 }
 s.frame=requestAnimationFrame(()=>wave(s))
}
function stopForReview(){
 const s=rec
 if(!s||s.stopping)return
 s.stopping=true
 $('mic').disabled=true;$('done').disabled=true
 if(!s.stream)return review(s,'Microphone cancelled.')
 if(s.mode==='listen')return review(s,'Listen only ended. No transcript was created.')
 if(s.mode==='local')return transcribe(s)
 $('status').textContent='Finishing your transcript…'
 s.finish=setTimeout(()=>review(s),2500)
 try{s.r.stop()}catch{review(s)}
}
function failed(s,code){
 if(rec!==s)return
 const reasons={'not-allowed':'Speech permission was denied.','service-not-allowed':'Speech service blocked.',network:'The browser’s speech service is offline.','no-speech':'No speech detected.','audio-capture':'Speech recognition couldn’t access the microphone.','language-not-supported':'The speech service doesn’t support this language.'}
 if(s.words)return review(s,'Dictation stopped. Check the draft before sending.')
 if(s.chunks.length&&s.heard&&code!=='not-allowed'&&code!=='service-not-allowed'){
  s.mode='local';s.stopping=true;transcribe(s);return
 }
 review(s,reasons[code]||'Browser dictation stopped.')
 const b=document.createElement('button');b.textContent='Try on-device dictation · ~40 MB'
 b.onclick=()=>{method='local';voice()}
 $('status').append(b)
}
function recognize(s,R){
 const r=s.r=new R()
 r.continuous=true;r.interimResults=true;r.lang=navigator.language||'en-IN'
 r.onresult=e=>{
  if(rec!==s||s.mode!=='dictate')return
  const words=Array.from(e.results,x=>x[0].transcript.trim()).filter(Boolean).join(' ')
  if(words)draft(s,words)
 }
 r.onerror=e=>{if(rec===s&&s.mode==='dictate')failed(s,e.error)}
 r.onend=()=>{if(rec===s&&s.mode==='dictate'){if(!s.words&&s.heard&&s.length)failed(s,'no-speech');else review(s)}}
 try{r.start(s.stream.getAudioTracks()[0])}catch{try{r.start()}catch{failed(s,'unavailable')}}
}
function capture(s,source){
 if(!s.ctx.createScriptProcessor)return
 const reader=s.reader=s.ctx.createScriptProcessor(4096,1,1)
 reader.onaudioprocess=e=>{
  if(rec!==s||s.stopping)return
  const chunk=e.inputBuffer.getChannelData(0)
  if(s.mode==='local'||s.mode==='dictate'){
   s.chunks.push(chunk.slice());s.length+=chunk.length
   if(s.length>=s.ctx.sampleRate*120)stopForReview()
  }
 }
 source.connect(reader);reader.connect(s.ctx.destination)
}
async function transcribe(s){
 if(rec!==s||s.decoding)return
 s.decoding=true;cancelAnimationFrame(s.frame);clearTimeout(s.finish);clearTimeout(s.watch)
 $('recording').hidden=true
 s.stream.getTracks().forEach(t=>t.stop())
 if(s.reader)s.reader.onaudioprocess=null
 if(!s.length||!s.heard)return review(s,'No speech detected. Try again closer to your microphone.')
 $('status').textContent='Transcribing on your device…'
 const cancel=document.createElement('button');cancel.textContent='Cancel transcription';cancel.onclick=()=>review(s,'Transcription cancelled.')
 $('status').append(cancel)
 const fail=()=>review(s,'On-device transcription unavailable. Check your connection or use keyboard dictation.')
 try{
  const rate=s.ctx.sampleRate
  const offline=new OfflineAudioContext(1,Math.ceil(s.length*16000/rate),16000)
  const buf=offline.createBuffer(1,s.length,rate)
  let offset=0
  for(const chunk of s.chunks){buf.copyToChannel(chunk,0,offset);offset+=chunk.length}
  s.chunks=[]
  const src=offline.createBufferSource();src.buffer=buf;src.connect(offline.destination);src.start()
  const pcm=(await offline.startRendering()).getChannelData(0).slice()
  if(rec!==s)return
  const w=s.decoder=new Worker('speech.js',{type:'module'})
  w.onerror=fail;w.onmessage=({data})=>{
   if(rec!==s)return
   if(data.error)return fail()
   draft(s,data.text);review(s)
  }
  s.finish=setTimeout(fail,150000);w.postMessage(pcm,[pcm.buffer])
 }catch{fail()}
}
async function voice(){
 if(rec)return stopForReview()
 if(msg.value.length>=4000){$('status').textContent='Send or shorten this draft first.';return}
 const R=window.SpeechRecognition||window.webkitSpeechRecognition
 if(!consent){
  popup('<h2>Ready to talk?</h2><p>Speak, pause, and edit your words. Only the send arrow shares them with the chat.</p>'+(R?'<button class="primary big" id=dictation>Talk with live text</button><small>Your browser may process audio online. If it fails, SayListen can download a local speech model (~40 MB) to recover the draft.</small>':'')+'<button class="big" id=offline>On-device dictation</button><small>English transcript after pausing. First use downloads about 40 MB. Audio stays in memory for up to two minutes per take.</small><button class=big id=local>Listen only · no transcript</button><button class=big onclick="modal.close()">Cancel</button>')
  function choose(name){method=name;consent=true;modal.close();voice()}
  if(R)$('dictation').onclick=()=>choose('dictate')
  $('offline').onclick=()=>choose('local')
  $('local').onclick=()=>choose('listen')
  return
 }
 if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia){$('status').textContent='Open the HTTPS link directly in your browser to use the microphone.';return}
 if((document.permissionsPolicy||document.featurePolicy)?.allowsFeature?.('microphone')===false){$('status').textContent='This preview blocks the microphone. Open the app in its own browser tab.';return}
 const s=rec={mode:method,prefix:msg.value,words:'',bars:Array(64).fill(5),samples:new Float32Array(1024),chunks:[],length:0}
 msg.readOnly=true;msg.placeholder=method==='dictate'?'Your words will appear here…':method==='local'?'Your words will appear after pausing…':'Listening without transcription…';micLabel();resize()
 $('status').textContent='Allow microphone access to start…'
 try{
  s.ctx=new (window.AudioContext||window.webkitAudioContext)()
  s.ctx.resume().catch(()=>{})
  const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}})
  if(rec!==s){stream.getTracks().forEach(t=>t.stop());return}
  s.stream=stream;s.started=performance.now()
  stream.getAudioTracks()[0].onended=()=>{if(rec===s&&!s.stopping)stopForReview()}
  const src=s.ctx.createMediaStreamSource(stream)
  s.analyser=s.ctx.createAnalyser();s.analyser.fftSize=1024;src.connect(s.analyser)
  $('recording').hidden=false
  $('status').textContent=method==='dictate'?'Listening · Pause to edit':method==='local'?'Listening · Pause to transcribe':'Listen only · No transcript'
  wave(s)
  if(method!=='listen'){
   capture(s,src)
   s.watch=setTimeout(stopForReview,120000)
   if(method==='dictate')recognize(s,R)
  }
 }catch(e){review(s,({NotAllowedError:'Microphone blocked. Allow it in browser and device settings, then retry.',NotFoundError:'No microphone found. Connect one and retry.',NotReadableError:'Microphone busy. Close other audio apps and retry.'})[e.name]||'Couldn’t open the microphone. Try your keyboard’s dictation button.')}
}
$('done').onclick=stopForReview
