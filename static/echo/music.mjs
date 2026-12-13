// A four-channel chip arrangement. The low pulse uses the voice memo's attack spacing.
let ctx,out,noise,next,count=0,level=0
const hz=n=>440*2**((n-69)/12)
function play(n,t,d,v,type='square',bend=false){
 const gain=ctx.createGain(),s=type==='noise'?ctx.createBufferSource():ctx.createOscillator()
 if(type==='noise')s.buffer=noise
 else{s.type=type;s.frequency.value=hz(n);if(bend){s.frequency.setValueAtTime(hz(n),t);s.frequency.exponentialRampToValueAtTime(52,t+.085)}}
 gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(v,t+.005)
 gain.gain.exponentialRampToValueAtTime(v*.27,t+d*.75);gain.gain.linearRampToValueAtTime(0,t+d)
 s.connect(gain).connect(out);s.start(t);s.stop(t+d+.01)
}
function schedule(){
 if(!ctx||ctx.state!=='running')return
 if(next<ctx.currentTime)next=ctx.currentTime+.03
 while(next<ctx.currentTime+.14){
  const i=count%24,bar=Math.floor(count/24)%8,base=[38,34,41,36,38,34,43,36][bar],t=next
  const rhythm=[0,2,4,6,7,8,10,13,14,16,19]
  if(rhythm.includes(i))play(base+(i===19?12:0),t,i%2?.087:.16,.13,'triangle')
  if(level>=1){
   if([0,7,12,19].includes(i))play(52,t,.12,.10,'sine',true)
   if(i%6===3)play(0,t,.09,.055,'noise')
   else if(i%2===0)play(0,t,.025,.021,'noise')
  }
  if(level>=2&&i<20&&i%2===0)play(base+24+[0,7,12,7,bar%2?4:3][i/2%5],t,.073,.021)
  if(level>=3&&i%3===0){
   const note=[[74,0,77,81,0,79,77,0],[74,0,72,74,0,69,0,0],[77,79,81,0,84,0,81,0],[79,0,76,0,72,0,0,0]][bar%4][i/3]
   if(note)play(note,t,.23,.034)
  }
  count++;next+=2.6/24
 }
}
export async function enable(){
 if(!ctx){
  ctx=new AudioContext();out=ctx.createGain();out.gain.value=.62;out.connect(ctx.destination)
  noise=ctx.createBuffer(1,ctx.sampleRate*.2,ctx.sampleRate)
  const data=noise.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  next=0;setInterval(schedule,35)
 }
 await ctx.resume();out.gain.setTargetAtTime(.62,ctx.currentTime,.015);schedule()
}
export function mute(){if(ctx)out.gain.setTargetAtTime(0,ctx.currentTime,.01)}
export function mix(n){level=n}
export function cue(i,win=false){
 if(!ctx)return
 const t=ctx.currentTime
 if(win)[62,69,74,77,81].forEach((n,k)=>play(n,t+k*.08,.32,.08))
 else play([62,69,77][i],t,.23,.09)
}
