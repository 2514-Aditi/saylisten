import {pipeline,env} from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2/dist/transformers.min.js'
env.allowLocalModels=false
env.backends.onnx.wasm.numThreads=1
self.onmessage=async({data})=>{
 try{
  const speech=await pipeline('automatic-speech-recognition','Xenova/whisper-tiny.en',{device:'wasm',dtype:'q8'})
  const out=await speech(data,{chunk_length_s:25,stride_length_s:4})
  postMessage({text:out.text.trim()})
 }catch{postMessage({error:true})}
}
