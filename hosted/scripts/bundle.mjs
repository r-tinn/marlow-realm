// Bundle the existing game's modules, stylesheet, pixel font and local
// dependency licences in the Worker. Only the explicit asset URLs are served.
import {build} from 'esbuild'
import {readFile, mkdir, cp, writeFile} from 'node:fs/promises'
import {clear} from '../engine/nav.js'
const read=path=>readFile('engine/public/'+path,'utf8')
const vendor=async path=>await read('vendor/'+path)
const [client]= (await build({
  entryPoints:['engine/public/main.js'],bundle:true,format:'esm',target:'es2022',
  alias:{three:'./engine/public/vendor/three.module.min.js'},minify:true,write:false
})).outputFiles
const html=(await read('index.html')).replace(/<script type="importmap">.*?<\/script>/,'')
const assets={
 '/':['text/html; charset=utf-8',html],
 '/main.js':['text/javascript; charset=utf-8',client.text],
 '/game.css':['text/css; charset=utf-8',await read('game.css')],
 '/vendor/three.LICENSE':['text/plain; charset=utf-8',await vendor('three.LICENSE')],
 '/vendor/Jersey10-OFL.txt':['text/plain; charset=utf-8',await vendor('Jersey10-OFL.txt')],
 '/vendor/Jersey10.ttf':['font/ttf',(await readFile('engine/public/vendor/Jersey10.ttf')).toString('base64')]
}
// The server and browser use identical geometry. Compute the routing
// grid at build time instead of rasterising 160,000 tiles per cold start.
const W=403
const cells=Buffer.alloc(W*W)
for(let z=-200;z<=200;z++)for(let x=-200;x<=200;x++)
 if(clear(x,z))cells[(z+201)*W+x+201]=1
const nav=await readFile('engine/nav.js','utf8')
const fast=nav.slice(0,nav.indexOf('const cells='))+
 'const cells=Uint8Array.from(atob("'+cells.toString('base64')+'"),c=>c.charCodeAt(0))\n'+nav.slice(nav.indexOf('export function clear'))
await mkdir('dist/.openai',{recursive:true})
await mkdir('dist/server',{recursive:true})
await writeFile('dist/.openai/hosting.json',JSON.stringify({d1:'DB'}))
await cp('drizzle','dist/.openai/drizzle',{recursive:true})
await build({
  entryPoints:['worker/index.js'],bundle:true,format:'esm',target:'es2022',platform:'browser',outfile:'dist/server/index.js',
  banner:{js:'const assets='+JSON.stringify(assets)+';'},
  plugins:[{name:'precompute-grid',setup(api){api.onLoad({filter:/\/engine\/nav\.js$/},()=>({contents:fast,loader:'js'}))}}]
})
console.log('Packed game, '+client.contents.length+' browser bytes and '+Object.keys(assets).length+' public files.')
