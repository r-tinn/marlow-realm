import http from 'node:http'
import {readFile,mkdirSync,renameSync,writeFileSync,readFileSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {extname,join,resolve} from 'node:path'
import {networkInterfaces} from 'node:os'
import {randomBytes} from 'node:crypto'
import {WebSocketServer} from 'ws'
import {Game,profile} from './game.js'

const port=Number(process.env.PORT||4173), host=process.env.HOST||'0.0.0.0'
const root=fileURLToPath(new URL('./public/',import.meta.url))
const data=resolve(process.env.SAVE_DIR||'saves')
mkdirSync(data,{recursive:true})
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.ttf':'font/ttf','.svg':'image/svg+xml','.txt':'text/plain','.png':'image/png'}
const lan=()=>Object.entries(networkInterfaces()).sort(([a],[b])=>Number(!a.startsWith('en'))-Number(!b.startsWith('en'))).flatMap(([,a])=>a).filter(a=>!a.internal&&a.family==='IPv4'&&/^(192\.168\.|10\.|172\.(1[6-9]|2[0-9]|3[01])\.)/.test(a.address)).map(a=>'http://'+a.address+':'+port)
const server=http.createServer((req,res)=>{
 let path
 try{path=decodeURIComponent(req.url.split('?')[0])}catch{res.writeHead(400);res.end();return}
 if(path==='/')path='/index.html'
 const target=resolve(root,'.'+path)
 if(!target.startsWith(root)||!types[extname(target)]||path.includes('\0')){res.writeHead(404);res.end();return}
 readFile(target,(err,buf)=>{
  if(err){res.writeHead(404);res.end();return}
  res.writeHead(200,{'Content-Type':types[extname(target)],'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'})
  res.end(buf)
 })
})
const sockets=new WebSocketServer({server,path:'/play',maxPayload:2048})
const game=new Game(), active=new Map()
function save(key,p){
 try{
  const path=join(data,key+'.json')
  const value=JSON.stringify(profile(p))
  if(p.lastSave===value)return
  writeFileSync(path+'.tmp',value,{mode:0o600})
  renameSync(path+'.tmp',path);p.lastSave=value
 } catch(err){console.error('Could not write save',err.code)}
}
sockets.on('connection',(ws,req)=>{
 if(req.headers.origin && !['http://'+req.headers.host,'https://'+req.headers.host].includes(req.headers.origin)){ws.close(1008);return}
 let p,key,count=0,second=0
 const send=msg=>{if(ws.readyState===1&&ws.bufferedAmount<131072)ws.send(JSON.stringify(msg))}
 ws.alive=true;ws.on('pong',()=>ws.alive=true)
 ws.on('error',()=>ws.terminate())
 ws.on('message',raw=>{
  const now=Math.floor(Date.now()/1000)
  if(now!==second){second=now;count=0}
  if(++count>40)return
  let b
  try{b=JSON.parse(raw)}catch{return}
  if(!p){
   if(b?.type!=='join'||active.size>=24)return ws.close(1013,'World full')
   if(process.env.WORLD_KEY&&b.world!==process.env.WORLD_KEY)return ws.close(4003,'Invite required')
   key=typeof b.key==='string'&&/^[a-f0-9]{48}$/.test(b.key)&&!active.has(b.key)?b.key:randomBytes(24).toString('hex')
   const path=join(data,key+'.json')
   let saved
   if(existsSync(path)){try{saved=JSON.parse(readFileSync(path,'utf8'))}catch{ws.close(1011);return}}
   const local=/^(localhost|127\.0\.0\.1|\[::1\])(:|$)/.test(req.headers.host)
   send({type:'key',key,lan:local&&host!=='127.0.0.1'?lan():[]})
   p=game.join(saved,send);active.set(key,p)
   game.publish()
  } else game.command(p,b)
 })
 ws.on('close',()=>{if(p){save(key,p);active.delete(key);game.leave(p)}})
})
setInterval(()=>{if(active.size){game.tick();game.publish()}},100)
setInterval(()=>{for(const [key,p] of active)save(key,p)},5000)
setInterval(()=>{for(const ws of sockets.clients){if(!ws.alive)ws.terminate();else{ws.alive=false;ws.ping()}}},20000)
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>{for(const [key,p] of active)save(key,p);process.exit(0)})
server.listen(port,host,()=>console.log('Marlow • http://localhost:'+port,host==='0.0.0.0'?lan():[]))
