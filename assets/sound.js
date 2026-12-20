// Local mono excerpts. The display and the filter share the same Hann-windowed FFTs.
const rate = 24000, seconds = 8, ceiling = 8000
const size = 1024, hop = size / 4, tau = 2 * Math.PI
const taper = Float32Array.from({length:size}, (_, i) => .5 - .5 * Math.cos(tau*i/size))
const cos = taper.map((_, i) => Math.cos(tau*i/size))
const sin = taper.map((_, i) => Math.sin(tau*i/size))

function fft(x, y, inverse=false) {
  for (let i=1, j=0; i<size; i++) {
    let bit = size >> 1
    while (j & bit) {j ^= bit; bit >>= 1}
    j ^= bit
    if (i < j) {
      const a=x[i], b=y[i]
      x[i]=x[j]; y[i]=y[j]; x[j]=a; y[j]=b
    }
  }
  for (let len=2; len<=size; len*=2) {
    const half=len/2
    for (let i=0; i<size; i+=len) for (let j=0; j<half; j++) {
      const a=i+j, b=a+half, k=j*size/len
      const c=cos[k], s=inverse ? sin[k] : -sin[k]
      const re=x[b]*c-y[b]*s, im=x[b]*s+y[b]*c
      x[b]=x[a]-re; y[b]=y[a]-im
      x[a]+=re; y[a]+=im
    }
  }
}

function analyze(samples) {
  const frames=[]
  // Padding on both ends gives four overlapping windows per sample.
  for(let start=hop-size; start<samples.length; start+=hop) {
    const x=new Float32Array(size), y=new Float32Array(size)
    for(let i=0;i<size;i++) x[i]=(samples[start+i] || 0)*taper[i]
    fft(x,y)
    frames.push({start,x,y})
  }
  return frames
}

function isolate(frames, length, low, high) {
  const out=new Float32Array(length)
  const x=new Float32Array(size), y=new Float32Array(size)
  const mask=taper.map((_,i)=>{
    const hz=Math.min(i,size-i)*rate/size
    const edge=Math.min(hz-low,high-hz)
    return .5+.5*Math.sin(Math.PI*Math.max(-.5, Math.min(.5,edge/100)))
  })
  for(const f of frames) {
    for(let i=0;i<size;i++){x[i]=f.x[i]*mask[i];y[i]=f.y[i]*mask[i]}
    fft(x,y,true)
    // Sum of four squared periodic Hann windows is 3/2.
    for(let i=Math.max(0,-f.start);i<Math.min(size,length-f.start);i++)
      out[f.start+i]+=x[i]*taper[i]/(1.5*size)
  }
  return out
}

function demo() {
  let seed=754, wind=0, phase=0
  return Float32Array.from({length:seconds*rate}, (_,i)=>{
    const t=i/rate
    const random=((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2147483648)-1
    wind=.93*wind+.07*random
    let v=wind*.85+.024*random+.08*Math.sin(tau*125*t+3*Math.sin(5*t))
    const p=(t+.1)%2.65
    for(const [at,duration,from,to] of [[.4,.31,3550,2050],[.84,.16,2310,3730],[1.07,.15,2390,3910],[1.58,.39,3210,1840]]) {
      const u=(p-at)/duration
      if(u<0 || u>1) continue
      phase+=tau*(from+(to-from)*u+105*Math.sin(15*u))/rate
      v+=.07*Math.sin(Math.PI*u)**2*(Math.sin(phase)+.22*Math.sin(phase*2))
    }
    return v
  })
}

const $=id=>document.getElementById(id)
const low=$('low'), high=$('high'), canvas=$('gram'), listen=$('listen')
const track=$('track'), segment=$('segment')
let samples, frames, decoded, context, nodes, mode=0, pending=0, anim, job
let files=[]

function draw() {
  const ctx=canvas.getContext('2d')
  const w=canvas.clientWidth, h=canvas.clientHeight
  const scale=Math.min(2,devicePixelRatio||1)
  canvas.width=w*scale; canvas.height=h*scale
  ctx.scale(scale,scale)
  const rows=Math.floor(ceiling*size/rate)
  const heat=document.createElement('canvas')
  heat.width=frames.length; heat.height=rows
  const g=heat.getContext('2d'), pixels=g.createImageData(heat.width,rows)
  let peak=1e-9
  const energy=frames.map(({x,y})=>{
    const bins=new Float32Array(rows)
    for(let i=0;i<rows;i++){
      bins[i]=x[i]**2+y[i]**2
      peak=Math.max(peak,bins[i])
    }
    return bins
  })
  const palette=[[6,14,25],[15,31,51],[29,76,97],[55,165,159],[162,246,202],[255,223,126]]
  energy.forEach((bins,col)=>bins.forEach((v,i)=>{
    const val=Math.min(4.999,Math.max(0,5+Math.log10(v/peak)))
    const a=Math.floor(val), p=((rows-i-1)*heat.width+col)*4
    for(let k=0;k<3;k++) pixels.data[p+k]=palette[a][k]+(val-a)*(palette[a+1][k]-palette[a][k])
    pixels.data[p+3]=255
  }))
  g.putImageData(pixels,0,0)
  // First frame is centered one hop before t=0.
  const width=w-60, height=h-40
  ctx.drawImage(heat,1.5,0,samples.length/hop,rows,46,12,width,height)
  ctx.font='11px monospace'; ctx.fillStyle='#bccdda';ctx.textAlign='right'
  ctx.strokeStyle='#bdd5e52b'
  for(let k=0;k<=4;k++) {
    const y=12+height*k/4
    ctx.fillText((8-2*k)+(k===0?' kHz':''),40,y+4)
    ctx.beginPath();ctx.moveTo(46,y);ctx.lineTo(46+width,y);ctx.stroke()
  }
  for(let k=0;k<=4;k++){
    const x=46+width*k/4
    ctx.textAlign=k===4?'right':'center'
    ctx.fillText(+(k/4*samples.length/rate).toFixed(2)+'s',x,h-8)
    ctx.beginPath();ctx.moveTo(x,12);ctx.lineTo(x,12+height);ctx.stroke()
  }
}

function selectBand() {
  const lo=+low.value, hi=+high.value
  for (const knob of [low,high]) {
    const label=(+knob.value).toLocaleString('en-US')+' Hz'
    knob.previousElementSibling.value=label
    knob.setAttribute('aria-valuetext',label)
  }
  $('region').style.top=(1-hi/ceiling)*100+'%'
  $('region').style.bottom=lo/ceiling*100+'%'
  $('lab').dataset.mode=mode
  $('result').textContent=[
    'Original mix. Choose Keep band to hear just the orange range.',
    'Keeping '+lo+'–'+hi+' Hz. Lower and higher frequencies fade out.',
    'Removing '+lo+'–'+hi+' Hz. Listen for what disappears.'
  ][mode]
  for(const b of document.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed',+b.dataset.mode===mode)
  clearTimeout(job)
  if(nodes) job=setTimeout(playLayer,70)
}

function stop() {
  cancelAnimationFrame(anim)
  clearTimeout(job)
  if(nodes){
    const now=context.currentTime
    nodes.gain.gain.cancelScheduledValues(now)
    nodes.gain.gain.setTargetAtTime(0,now,.005)
    nodes.node.stop(now+.03)
    nodes=null
  }
  $('cursor').hidden=true
  listen.textContent='▶ Play loop'
}
function playLayer() {
  const clip=samples.slice()
  if(mode!==0) {
    const kept=isolate(frames,clip.length,+low.value,+high.value)
    for(let i=0;i<clip.length;i++) clip[i]=mode===1?kept[i]:clip[i]-kept[i]
  }
  const buf=context.createBuffer(1,clip.length,rate)
  let peak=0
  for(let i=0;i<clip.length;i++){
    clip[i]*=Math.min(1,i/240,(clip.length-1-i)/240)
    peak=Math.max(peak,Math.abs(clip[i]))
  }
  buf.copyToChannel(clip,0)
  const node=context.createBufferSource(), gain=context.createGain()
  node.buffer=buf;node.loop=true
  node.connect(gain).connect(context.destination)
  node.onended=()=>{node.disconnect();gain.disconnect()}
  const now=context.currentTime, start=nodes?.start??now
  stop()
  gain.gain.setValueAtTime(0,now)
  gain.gain.linearRampToValueAtTime(Math.min(.65,.18/Math.max(.001,peak)),now+.02)
  node.start(now,(now-start)%buf.duration)
  nodes={node,gain,start}
  listen.textContent='Ⅱ Stop loop'
  $('cursor').hidden=false
  function move(){
    $('cursor').style.left=((context.currentTime-start)%buf.duration)/buf.duration*100+'%'
    anim=requestAnimationFrame(move)
  }
  move()
}

function reset(){
  low.value=1500;high.value=5200;mode=0
  selectBand()
}
function excerpt() {
  stop()
  const offset=Math.max(0,segment.selectedIndex)*seconds*rate
  samples=decoded ? decoded.getChannelData(0).slice(offset,offset+seconds*rate) : demo()
  if(decoded && decoded.numberOfChannels>1) {
    for(let c=1;c<decoded.numberOfChannels;c++) {
      const data=decoded.getChannelData(c)
      for(let i=0;i<samples.length;i++) samples[i]+=data[offset+i]
    }
    for(let i=0;i<samples.length;i++) samples[i]/=decoded.numberOfChannels
  }
  frames=analyze(samples)
  draw()
  selectBand()
}
async function loadTrack(){
  stop()
  const id=++pending, file=files[track.selectedIndex-1]
  decoded=null
  segment.replaceChildren()
  $('segments').hidden=true
  $('error').hidden=true
  listen.disabled=true
  $('info').textContent='Opening recording…'
  try {
    if(file) {
      if(file.size>60*1024*1024) throw Error('Try a shorter audio file under 60 MB.')
      const decoder=new OfflineAudioContext(1,1,rate)
      const audio=await decoder.decodeAudioData(await file.arrayBuffer())
      if(id!==pending) return
      if(audio.duration<.25) throw Error('Choose at least a quarter second of sound.')
      decoded=audio
      for(let s=0;s<audio.duration;s+=seconds)
        segment.add(new Option(s+'–'+Math.min(s+seconds,audio.duration).toFixed(1)+' s'))
      $('segments').hidden=segment.options.length<2
    }
  } catch(e) {
    if(id!==pending) return
    $('error').textContent=(e.name==='Error'?e.message:'Could not decode this file. Try a WAV export from Merlin.')+' Showing the demo.'
    $('error').hidden=false
    track.selectedIndex=0
    decoded=null
  }
  if(id!==pending) return
  $('info').textContent=decoded?'Local playback only. This file never leaves your browser.':'Synthetic example, not a field recording. Open your own audio from Merlin to try it here.'
  reset()
  excerpt()
  listen.disabled=false
}
$('files').onchange=e=>{
  if(!e.target.files.length) return
  files=Array.from(e.target.files)
  track.options.length=1
  files.forEach(f=>track.add(new Option(f.name)))
  track.selectedIndex=1
  e.target.value=''
  loadTrack()
}
track.onchange=loadTrack
segment.onchange=excerpt
listen.onclick=async()=>{
  if(nodes) return stop()
  const id=pending
  try {
    context??=new AudioContext()
    await context.resume()
    if(id===pending && !document.hidden) playLayer()
  } catch {
    $('error').hidden=false
    $('error').textContent='Could not start audio. Try another browser or allow audio for this page.'
  }
}
low.oninput=()=>{
  low.value=Math.min(+low.value,high.value-100)
  selectBand()
}
high.oninput=()=>{
  high.value=Math.max(+high.value,+low.value+100)
  selectBand()
}
$('reset').onclick=reset
for(const button of document.querySelectorAll('[data-mode]')) {
  button.onclick=()=>{mode=+button.dataset.mode; selectBand()}
}
const overlay=document.querySelector('.overlay')
function frequency(event) {
  const box=overlay.getBoundingClientRect()
  return Math.max(0,Math.min(ceiling,50*Math.round(ceiling*(1-(event.clientY-box.top)/box.height)/50)))
}
let anchor
overlay.onpointerdown=e=>{
  if(!e.isPrimary) return
  overlay.setPointerCapture(e.pointerId)
  anchor=frequency(e)
}
overlay.onpointermove=e=>{
  if(!overlay.hasPointerCapture(e.pointerId)) return
  const end=frequency(e)
  if(Math.abs(end-anchor)<100) return
  low.value=Math.min(anchor,end)
  high.value=Math.max(anchor,end)
  selectBand()
}
document.addEventListener('visibilitychange',()=>{if(document.hidden) stop()})
window.addEventListener('pagehide',stop)
$('lab').hidden=false
loadTrack()
new ResizeObserver(()=>{if(frames) draw()}).observe(canvas)
