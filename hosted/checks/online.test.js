import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {play,validPacket} from '../worker/realm.js'

function storage(){
 const sql=new DatabaseSync(':memory:')
 sql.exec(readFileSync(new URL('../drizzle/0000_realm.sql',import.meta.url),'utf8'))
 return {
  prepare(q){
   const stmt=sql.prepare(q)
   let params=[]
   return {
    bind(...args){params=args;return this},
    first(){return stmt.get(...params)},
    run(){return {meta:stmt.run(...params)}}
   }
  },
  async batch(statements){
   sql.exec('BEGIN')
   try{const changes=statements.map(x=>x.run());sql.exec('COMMIT');return changes}
   catch(e){sql.exec('ROLLBACK');throw e}
  }
 }
}
const person=d=>({join:true,session:d.repeat(32),key:d.repeat(64),seq:0,ack:0,commands:[]})
test('overlapping public joins, chat and duplicate gifts, then return after expiry',async()=>{
 const db=storage(),a=person('a'),b=person('b')
 const [one,two]=await Promise.all([play(db,a,1000),play(db,b,1000)])
 assert.notEqual(one.id,two.id)
 const deal={type:'deal',choice:'give',item:'coins',id:two.id}
 const turn={...a,join:false,seq:1,commands:[deal,{type:'chat',msg:'Hello from the bridge'}]}
 const replies=await Promise.all([play(db,turn,1200),play(db,turn,1200),play(db,{...b,join:false},1200)])
 for(const res of replies.slice(0,2))assert.equal(res.frame.me.coins,20)
 const received=await play(db,{...b,join:false},1500)
 assert.equal(received.frame.me.coins,30)
 assert.ok(received.events.find(e=>e.type==='chat'&&e.msg==='Hello from the bridge'))
 const pub=JSON.stringify(received.frame.players)
 assert.ok(!pub.includes('owner')&&!pub.includes('coins')&&!pub.includes('bag')&&!pub.includes('session'))
 assert.ok(!JSON.stringify(received).includes(a.key))
 assert.deepEqual((await play(db,{...b,join:false,ack:received.ack},1700)).events,[])
 const c=await play(db,person('c'),22000)
 assert.equal(c.frame.players.length,1)
 assert.equal((await play(db,{...b,session:'d'.repeat(32)},23000)).frame.me.coins,30)
 assert.equal((await play(db,{...a,session:'e'.repeat(32)},23500)).frame.me.coins,20)
})
test('D1 preserves movement, messages are bounded, stale tabs cannot spend money',async()=>{
 const db=storage(),a=person('a')
 const first=await play(db,a,100)
 const cmd={...a,join:false,seq:1,commands:[{type:'walk',x:0,z:-14}]}
 const start=await play(db,cmd,200)
 let next
 for(let t=400;t<=3000;t+=200)next=await play(db,{...cmd,commands:[]},t)
 assert.equal(next.id,first.id)
 assert.ok(next.frame.players[0].z<start.frame.players[0].z-10)
 const back=await play(db,{...a,session:'2'.repeat(32)},3100)
 assert.equal(back.id,first.id)
 assert.equal((await play(db,{...cmd,seq:2},3250)).error,'rejoin')
 assert.equal(validPacket(cmd),true)
 for(const c of [{type:'walk',x:Infinity},{type:'use',item:[]},{type:'edit',color:{}},{type:'chat',msg:'a'.repeat(151)},{type:'qa'},null])
  assert.ok(!validPacket({...cmd,commands:[c]}))
})
