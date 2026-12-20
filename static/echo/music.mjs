// Jade V2. Boundaries are sixteenth-note offsets in the 148 BPM render.
const cuts=[0,52,160,288,416].map(n=>n*15/148)
let ctx,out,buffer,loading,current,section=0
const hz=n=>440*2**((n-69)/12)
function play(n,t,d,v){
 const gain=ctx.createGain(),s=ctx.createOscillator()
 s.type='square';s.frequency.value=hz(n)
 gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(v,t+.005)
 gain.gain.exponentialRampToValueAtTime(v*.27,t+d*.75);gain.gain.linearRampToValueAtTime(0,t+d)
 s.connect(gain).connect(out);s.start(t);s.stop(t+d+.01)
}
function switchPart(){
 if(!buffer)return
 // Extend the existing loop ahead of the playhead. Playback continues
 // through every unlocked part, repeating only the newest one.
 if(current){
  if(section===4)current.loop=false
  else{
   current.loopEnd=cuts[section+1]
   current.loopStart=cuts[section]
  }
  return
 }
 const source=ctx.createBufferSource(),gain=ctx.createGain()
 source.buffer=buffer
 source.loop=section!==4
 source.loopStart=cuts[section]
 source.loopEnd=section===4?buffer.duration:cuts[section+1]
 const now=ctx.currentTime
 gain.gain.setValueAtTime(0,now)
 gain.gain.linearRampToValueAtTime(.38,now+.035)
 source.connect(gain).connect(out)
 source.start(now,0)
 current=source
}
export const running=()=>ctx?.state==='running'&&!!current
export async function enable(onChange){
 if(!ctx){
  try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
  ctx=new (window.AudioContext||window.webkitAudioContext)()
  ctx.onstatechange=onChange
  out=ctx.createGain();out.gain.value=0;out.connect(ctx.destination)
 }
 out.gain.setTargetAtTime(.82,ctx.currentTime,.01)
 const resumed=ctx.resume()
 loading??=fetch(new URL('./jade-octaves.mp3',import.meta.url))
  .then(r=>{if(!r.ok)throw Error('Jade unavailable');return r.arrayBuffer()})
  .then(bytes=>ctx.decodeAudioData(bytes))
  .catch(err=>{loading=null;throw err})
 ;[buffer]=await Promise.all([loading,resumed])
 switchPart()
}
export function mute(){if(ctx)out.gain.setTargetAtTime(0,ctx.currentTime,.01)}
export function mix(n){
 if(n<=section)return
 section=n
 switchPart()
}
export function replay(){
 current?.stop()
 current=null
 section=0
 switchPart()
}
export function cue(i,win=false){
 if(!ctx)return
 const t=ctx.currentTime
 if(win)[62,69,74,77,81].forEach((n,k)=>play(n,t+k*.08,.32,.045))
 else play([62,69,77][i],t,.23,.06)
}
