let captions=false
function problem(message){
 pauseMic()
 $('status').textContent=message
}
function voice(){
 if(rec){pauseMic();return}
 clearTimeout(timer)
 if(!window.isSecureContext)return problem('Open the HTTPS site or localhost to use your microphone.')
 if((document.permissionsPolicy||document.featurePolicy)?.allowsFeature?.('microphone')===false){
  problem('This page blocks microphone access. Open SayListen directly in a new tab.')
  if(window.top!==window.self){
   const a=document.createElement('a')
   a.href=location.href;a.target='_blank';a.rel='noopener';a.textContent=' Open SayListen'
   $('status').append(a)
  }
  return
 }
 const R=window.SpeechRecognition||window.webkitSpeechRecognition
 if(!consent){
  popup('<h2>Ready to talk?</h2><p>Listen only detects sound levels on this device and gives no answers. No recording or transcript. Tap Pause at any time.</p><button class="primary big" id=local>Listen only</button>'+(R?'<small>To dictate a message for a reply, your browser may send audio to its speech service.</small><button class=big id=caption>Talk with captions</button>':'')+'<button class=big onclick="modal.close();msg.focus()">Type instead</button>')
  const choose=value=>{modal.close();consent=true;captions=value;voice()}
  $('local').onclick=()=>choose(false)
  if(R)modal.querySelector('h2').after($('caption'));if(R)$('caption').onclick=()=>choose(true)
  return
 }
 $('mic').innerHTML='Ⅱ';$('mic').setAttribute('aria-label','Pause microphone')
 $('mic').classList.add('on')
 $('status').textContent='Allow microphone access if prompted…'
 if(!captions||!R)return listenLocal()
 let r
 function fallback(reason){
  if(rec!==r)return
  captions=false
  problem(reason+' Tap Talk to listen without captions.')
 }
 try{
  r=new R();rec=r;r.continuous=true;r.lang=navigator.language||'en-US'
  r.onstart=()=>{if(rec===r)$('status').textContent='Listening · Pause to review, then send'}
  r.onresult=e=>{if(rec===r)for(let j=e.resultIndex;j<e.results.length;j++)if(e.results[j].isFinal)dictate(e.results[j][0].transcript)}
  r.onspeechstart=()=>{if(rec===r)clearTimeout(timer)}
  r.onerror=e=>fallback(({network:'Couldn’t reach the caption service.','no-speech':'No speech detected.','not-allowed':'Speech permission denied. Check site permissions.','audio-capture':'No microphone input available.'})[e.error]||'Captions unavailable ('+e.error+').')
  r.onend=()=>fallback('The browser ended captions.')
  r.start()
 }catch(e){if(!r)r=null;fallback('Captions failed ('+e.name+').')}
}
async function listenLocal(){
 if(!navigator.mediaDevices?.getUserMedia)return problem('Microphone unavailable. Open the HTTPS link directly in Chrome or Safari.')
 let stream,ctx,frame
 const release=s=>s?.getTracks().forEach(t=>t.stop())
 const session=rec={abort(){
  cancelAnimationFrame(frame);release(stream);ctx?.close().catch(()=>{})
  $('level')?.remove()
 }}
 try{
  ctx=new (window.AudioContext||window.webkitAudioContext)()
  ctx.resume().catch(()=>{})
  stream=await navigator.mediaDevices.getUserMedia({audio:true})
  if(rec!==session){release(stream);return}
  const track=stream.getAudioTracks()[0]
  track.onended=()=>{if(rec===session)problem('Microphone disconnected. Reconnect it and tap Talk.')}
  const meter=ctx.createAnalyser()
  meter.fftSize=1024
  ctx.createMediaStreamSource(stream).connect(meter)
  const data=new Float32Array(meter.fftSize)
  $('status').textContent='Listening · Sound levels only'
  $('status').insertAdjacentHTML('afterend','<progress id=level aria-label="Microphone level" max="1" value="0" style="accent-color:var(--accent);height:12px;width:65%"></progress>')
  let last=0,heard=false
  function update(){
   if(rec!==session)return
   meter.getFloatTimeDomainData(data)
   let sum=0
   for(const v of data)sum+=v*v
   const volume=Math.sqrt(sum/data.length)
   $('level').value=Math.min(1,volume*8)
   const now=performance.now()
   if(volume>.025){last=now;heard=true}
   if(heard&&now-last>3500){
    heard=false
    if(!quiet)$('status').textContent='I’m here · Sound levels only'
   }
   frame=requestAnimationFrame(update)
  }
  if(ctx.state!=='running')return problem('Audio is paused by the browser. Tap Talk again.')
  update()
 }catch(e){
  if(rec!==session)return
  problem(({NotAllowedError:'Microphone blocked. Allow microphone access in browser site settings and device privacy settings, then tap Talk.',NotFoundError:'No microphone detected. Connect a microphone and tap Talk.',NotReadableError:'Microphone busy or unavailable. Close other audio apps and retry.',SecurityError:'Browser security settings block microphone access.'})[e.name]||'Couldn’t start audio ('+e.name+'). Open the site directly in your browser.')
 }
}
