import {pipeline,env} from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2/dist/transformers.min.js'
env.allowLocalModels=false
env.backends.onnx.wasm.numThreads=1
try{
 const generate=await pipeline('text-generation','onnx-community/Qwen2.5-0.5B-Instruct',{dtype:'q8',device:'wasm',progress_callback:p=>{
 if(p.status==='progress'&&p.file.endsWith('.onnx'))postMessage({progress:Math.round(p.progress)})
 }})
 self.onmessage=async({data:{id,instruction,messages}})=>{
  try{
   const out=await generate([{role:'system',content:instruction},...messages],{max_new_tokens:155,do_sample:false,repetition_penalty:1.12})
   postMessage({id,text:out[0].generated_text.at(-1).content.trim()})
  }catch{postMessage({error:true})}
 }
 postMessage({ready:true})
}catch{postMessage({error:true})}
