import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn,step,ledges,bluffIndex,hill} from '../static/js/maker-traverse.js'

function advance(r,dt,until,steer=-1){
 for(let i=0;i<200;i++){
  const event=step(r,dt,steer)
  if(until(event))return event
 }
 assert.fail('Rider did not reach the expected position')
}

for(const fps of [20,60,120]){
 test('Holding forward and jumping at each marker reaches the flag at '+fps+' fps',()=>{
  const r=spawn(),dt=1/fps
  for(let i=0;i<bluffIndex;i++){
   // Leave enough room after landing to set up the next jump.
   assert.ok(r.u-ledges[i].edge>1.6)
   advance(r,dt,()=>r.u<=ledges[i].edge+.9)
   r.buffer=.13
   assert.equal(advance(r,dt,event=>event),'land')
   assert.equal(r.index,i+1)
  }
  assert.equal(r.y,hill(r.u))
 })
}

test('Walking off a rock drops the rider and preserves the last checkpoint',()=>{
 for(let i=0;i<bluffIndex;i++){
  const r=spawn(i)
  assert.equal(advance(r,.05,event=>event),'fall')
  assert.deepEqual(spawn(r.index),spawn(i))
 }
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
