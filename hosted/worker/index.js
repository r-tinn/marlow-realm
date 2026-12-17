import {play,validPacket} from './realm.js'

// The build embeds a closed list of browser assets. Simulation internals,
// credentials, source files and database contents have no static route.
const response=(data,status=200)=>Response.json(data,{status,headers:{'cache-control':'no-store'}})
async function readPacket(request){
 const reader=request.body?.getReader()
 if(!reader)throw new Error()
 const decoder=new TextDecoder()
 let bytes=0,body=''
 for(;;){
  const {done,value}=await reader.read()
  if(done)return JSON.parse(body+decoder.decode())
  bytes+=value.length
  if(bytes>4096){await reader.cancel();throw new Error()}
  body+=decoder.decode(value,{stream:true})
 }
}
export default {
 async fetch(request,env){
  const {pathname}=new URL(request.url)
  if(pathname==='/play'){
   if(request.method!=='POST'||!/^application\/json(?:;|$)/i.test(request.headers.get('content-type')||''))return response({error:'invalid'},400)
   if(request.headers.get('sec-fetch-site')==='cross-site')return response({error:'invalid'},403)
   let input
   try{input=await readPacket(request)}catch{return response({error:'invalid'},400)}
   if(!validPacket(input))return response({error:'invalid'},400)
   try{return response(await play(env.DB,input))}
   catch(e){
    console.error('World update failed',e.name)
    return response({error:'retry'},503)
   }
  }
  const path=pathname==='/index.html'?'/':pathname
  if(!Object.hasOwn(assets,path)||!['GET','HEAD'].includes(request.method))return new Response('Not found',{status:404})
  const [type,data]=assets[path]
  const body=request.method==='HEAD'?null:type==='font/ttf'?Uint8Array.from(atob(data),c=>c.charCodeAt(0)):data
  return new Response(body,{headers:{'content-type':type,'cache-control':'no-cache','x-content-type-options':'nosniff','referrer-policy':'no-referrer'}})
 }
}
