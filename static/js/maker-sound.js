// Construct the audio graph only when the player switches on sound.
export function desertSound(ac){
 const noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate)
 const samples=noise.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
 const source=ac.createBufferSource(),filter=ac.createBiquadFilter(),wind=ac.createGain()
 source.buffer=noise;source.loop=true
 filter.type='bandpass';filter.frequency.value=380
 wind.gain.value=0
 source.connect(filter).connect(wind).connect(ac.destination);source.start()
 let last=-1
 return {
  breeze(strength){
   if(last===strength)return
   last=strength
   wind.gain.setTargetAtTime(.19*strength,ac.currentTime,.14)
   filter.frequency.setTargetAtTime(240+strength*640,ac.currentTime,.2)
  },
  grit(duration,volume){
   const puff=ac.createBufferSource(),sand=ac.createBiquadFilter(),mix=ac.createGain()
   const t=ac.currentTime
   puff.buffer=noise;sand.type='lowpass'
   sand.frequency.setValueAtTime(3300,t);sand.frequency.exponentialRampToValueAtTime(130,t+duration)
   mix.gain.setValueAtTime(volume,t);mix.gain.exponentialRampToValueAtTime(.001,t+duration)
   puff.connect(sand).connect(mix).connect(ac.destination)
   puff.start(t);puff.stop(t+duration)
  },
  hooks(){
   const t=ac.currentTime
   for(const hz of [678,1270,2120,3150]){
    const strike=ac.createOscillator(),ring=ac.createGain()
    strike.frequency.value=hz
    ring.gain.setValueAtTime(.043,t);ring.gain.exponentialRampToValueAtTime(.0001,t+.45)
    strike.connect(ring).connect(ac.destination);strike.start();strike.stop(t+.47)
   }
  }
 }
}
