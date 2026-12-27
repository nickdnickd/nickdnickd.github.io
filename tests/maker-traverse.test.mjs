import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn,step,ledges,bluffIndex,hill,stormAt,crystals,seekers,seekerAt,dodgeCue} from '../static/js/maker-traverse.js'

function advance(r,dt,until,steer=-1){
 for(let i=0;i<200;i++){
  const event=step(r,dt,steer)
  if(until(event))return event
 }
 assert.fail('Rider did not reach the expected position')
}

function cross(fps,waitForLift,goForSpice){
 const r=spawn(),picked=new Set(),dt=1/fps
 let fronts=0
 function move(steer=-1){
  const clear=!stormAt(r.u)
  const event=step(r,dt,steer)
  if(clear&&stormAt(r.u))fronts++
  if(!r.hit)crystals.forEach((c,i)=>{
   if(Math.hypot(r.u-c.u,r.y+1.2-c.y)<.86)picked.add(i)
  })
  return event
 }
 function reach(u){
  while(r.u>u&&r.elapsed<16){
   const result=move()
   if(result==='strike'||result==='fall')return result
  }
  assert.ok(r.elapsed<16)
 }
 function jump(u){
  assert.equal(reach(u),undefined)
  assert.ok(r.grounded)
  r.buffer=.13
 }
 jump(ledges[0].edge+.8)
 jump(seekers[0].u+3)
 jump(ledges[1].edge+.8)
 jump(ledges[2].edge+.8)
 if(waitForLift){
  reach(28)
  while(r.elapsed<8.2)move(0)
  assert.equal(dodgeCue(r),'Run under')
 }else jump(seekers[1].u+3)
 if(goForSpice)jump(ledges[3].edge+.8)
 const result=reach(ledges[4].edge+.8)
 if(!result){
  assert.equal(r.index,4)
  r.buffer=.13
  while(r.index!==bluffIndex&&r.elapsed<16&&!r.hit)move()
 }
 return {r,picked,fronts,result}
}

for(const fps of [20,60,120]){
 test('Jumping low seekers and dropping under the last reaches the flag at '+fps+' fps',()=>{
  const {r,picked,fronts}=cross(fps,false,false)
  assert.equal(r.index,bluffIndex)
  assert.equal(r.y,hill(r.u))
  assert.ok(r.elapsed<11)
  assert.equal(fronts,1)
  assert.equal(stormAt(r.u),0)
  assert.ok(!picked.has(2))
 })
 test('Waiting for the rising seeker opens a route to all the spice at '+fps+' fps',()=>{
  const {r,picked}=cross(fps,true,true)
  assert.equal(r.index,bluffIndex)
  assert.equal(picked.size,crystals.length)
 })
}

test('Jumping into the last seeker costs the optional pickup',()=>{
 const {r,picked,result}=cross(60,false,true)
 assert.equal(result,'strike')
 assert.equal(r.checkpoint,3)
 assert.ok(!picked.has(2))
})

test('Running into the low seeker briefly freezes contact and retries on safe ground',()=>{
 const r=spawn(1)
 assert.equal(advance(r,.02,event=>event),'strike')
 const u=r.u
 assert.equal(step(r,.05,-1),undefined)
 assert.equal(r.u,u)
 assert.equal(advance(r,.02,event=>event),'retry')
 const retry=spawn(r.checkpoint)
 assert.equal(retry.index,1)
 assert.ok(retry.u>seekers[0].u+4)
})

test('Blindly running through the middle patrol during a low pass hits the seeker',()=>{
 const r=spawn(3)
 r.elapsed=2.7
 assert.equal(advance(r,.02,event=>event),'strike')
 assert.ok(Math.abs(r.u-seekerAt(seekers[1],r.elapsed).u)<1)
})

test('Walking into a gap preserves the last solid checkpoint',()=>{
 const r=spawn()
 assert.equal(advance(r,.05,event=>event),'fall')
 assert.deepEqual(spawn(r.checkpoint),spawn())
})

test('A slightly late jump works once and cannot turn into a double jump',()=>{
 const r=spawn()
 advance(r,.02,()=>!r.grounded)
 step(r,.02,-1)
 r.buffer=.13
 step(r,.02,-1)
 const launch=r.vy
 assert.ok(launch>0)
 r.buffer=.13
 step(r,.02,-1)
 assert.ok(r.vy<launch)
 assert.equal(advance(r,.02,event=>event),'land')
 assert.equal(r.index,1)
})

test('An early jump press is remembered across touchdown',()=>{
 const r=spawn()
 r.buffer=.13
 for(let i=0;i<17;i++)step(r,.05,0)
 r.buffer=.13
 advance(r,.01,event=>event==='land',0)
 step(r,.01,0)
 assert.ok(r.vy>0)
})

test('A cracked ledge collapses and retains the last solid checkpoint',()=>{
 const index=ledges.findIndex(l=>l.brittle)
 const r=spawn(index-1)
 advance(r,.02,()=>r.u<=seekers[0].u+3)
 r.buffer=.13
 assert.equal(advance(r,.02,event=>event),'land')
 advance(r,.02,()=>r.u<=ledges[index-1].edge+.8)
 r.buffer=.13
 assert.equal(advance(r,.02,event=>event),'land')
 assert.equal(r.index,index)
 assert.equal(advance(r,.02,event=>event,0),'fall')
 assert.equal(r.checkpoint,index-1)
 assert.equal(spawn(r.checkpoint).cracks.size,0)
})
