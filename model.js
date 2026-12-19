import {pipeline,env} from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2/dist/transformers.min.js'
env.allowLocalModels=false
env.backends.onnx.wasm.numThreads=1
try{
 const generate=await pipeline('text-generation','onnx-community/Qwen2.5-0.5B-Instruct',{dtype:'q8',device:'wasm',progress_callback:p=>{
 if(p.status==='progress'&&p.file.endsWith('.onnx'))postMessage({progress:Math.round(p.progress)})
 }})
 self.onmessage=async({data:{id,instruction,messages}})=>{
  try{
   const brief=/^(what is the capital|how many|who invented|who wrote|when was|where is the)\b/i.test(messages.at(-1).content)
   if(brief)instruction='Answer the question directly in one short sentence. No background. If unsure, say so.'
   const out=await generate([{role:'system',content:instruction},...messages],{max_new_tokens:brief?52:115,do_sample:false,repetition_penalty:1.04})
   const raw=out[0].generated_text.at(-1).content.trim()
   const parts=raw.match(/[^.!?]+[.!?]+(?=\s|$)/g)
   postMessage({id,text:parts?parts.slice(0,brief?1:4).join('').trim():raw})
  }catch{postMessage({error:true})}
 }
 postMessage({ready:true})
}catch{postMessage({error:true})}
