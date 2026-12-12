const root=document.documentElement.dataset
function paint(color,night){
 if(root.color!==color)drawFace(color==='sun')
 root.color=color
 root.night=night
 const dark=night==='yes'
 const label=color==='sun'?'Switch to lavender':'Switch to sunrise yellow'
 $('palette').title=label
 $('palette').setAttribute('aria-label',label)
 $('night').innerHTML=dark?icon('sunlight'):icon('moon')
 $('night').title=dark?'Light mode':'Dark mode'
 $('night').setAttribute('aria-label',$('night').title)
 try{localStorage.setItem('saylisten.theme',JSON.stringify([color,night]))}catch{}
}
icons.moon='M20 15A9 9 0 019 4a9 9 0 1011 11Z'
icons.sunlight='M17 12a5 5 0 11-10 0 5 5 0 0110 0M12 1v2M12 21v2M1 12h2M21 12h2M4 4l1 1M19 19l1 1M4 20l1-1M19 5l1-1'
let prefs
try{prefs=JSON.parse(localStorage.getItem('saylisten.theme'))}catch{}
paint(...(prefs||['purple',matchMedia('(prefers-color-scheme:dark)').matches?'yes':'no']))
$('palette').onclick=()=>paint(root.color==='sun'?'purple':'sun',root.night)
$('night').onclick=()=>paint(root.color,root.night==='yes'?'no':'yes')
function mode(type){
 pauseMic()
 $('msg').form.hidden=!type
 $('mic').hidden=type
 $('switch').textContent=type?'Switch to voice':'Type instead'
 $('switch').onclick=()=>{if(type)voice();else mode(true)}
 if(type)$('msg').focus()
}
