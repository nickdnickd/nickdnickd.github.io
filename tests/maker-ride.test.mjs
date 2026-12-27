import test from 'node:test'
import assert from 'node:assert/strict'
import {duration,route,laneCenter,passage,diveTime,cooldown} from '../static/js/maker-ride.js'
import {aligned,fly,approach,padX,precision,gentle} from '../static/js/maker-flight.js'

test('Moving lanes converge on the impact point with space for a finale',()=>{
 assert.ok(duration-route.at(-1).at>=3)
 assert.ok(cooldown>diveTime)
 for(const event of route){
  for(const x of [-11,11]){
   assert.equal(laneCenter(event,x,0),x)
   if(['convoy','sweep'].includes(event.kind))assert.notEqual(laneCenter(event,x,1),x)
  }
 }
})

test('Dive protects against machines but never bedrock',()=>{
 for(const event of route){
  assert.equal(passage(event,0,false).points,0)
  assert.equal(passage(event,0,true).points>0,event.kind!=='rock')
  assert.ok(passage(event,event.width,false).points>passage(event,event.width+2,false).points)
 }
})

test('The Keep accepts both outer margins while preserving the precision target',()=>{
 for(const side of [-1,1]){
  const f={...approach(),height:0,x:padX+side*1.6}
  assert.ok(gentle(f)&&aligned(f.x)&&Math.abs(f.x-padX)>precision)
  assert.equal(fly(f,0,0,false),'landed')
  f.x=padX+side*1.85
  assert.ok(!aligned(f.x))
  assert.match(fly(f,0,0,false),/Missed/)
 }
})

test('Touchdown still requires safe descent and drift',()=>{
 const f={...approach(),x:padX,height:0}
 for(const [vx,vy] of [[.8,-.5],[0,-1.2],[0,-1.1]]){
  Object.assign(f,{vx,vy})
  assert.equal(fly(f,0,0,false)==='landed',gentle(f))
 }
})
