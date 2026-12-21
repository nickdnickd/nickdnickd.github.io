// Local mono excerpts. Frequency bins are shared by both selection tools.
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

// Time in milliseconds and frequency in Hz. Two strokes per robin phrase.
// These are editable landmarks on the recording, not pre-rendered audio.
const robinCalls=[
  [[413,2900,425,2690,430,2790,445,3100,476,3220,483,2670,490,2350,505,2200,550,2140,564,2180],[575,2700,594,2630,619,2700,648,2490,675,2490]],
  [[1382,2400,1394,3000,1410,3130,1430,3150,1450,3290,1457,2780,1470,2280,1484,2190,1528,2140],[1546,2670,1561,2720,1583,2620,1604,2650,1622,2590]],
  [[2016,2490,2024,2580,2033,3140,2050,3120,2080,3220,2087,2890,2094,2340,2106,2210,2160,2210],[2181,2700,2198,2670,2242,2540,2263,2510]],
  [[2619,2590,2639,2760,2649,3030,2671,3190,2693,3250,2700,2700,2714,2330,2736,2220,2774,2220],[2780,2530,2790,2650,2816,2660,2841,2580,2873,2550]],
  [[3421,2520,3438,2690,3445,3160,3460,3230,3489,3230,3496,2750,3505,2230,3520,2170,3574,2130],[3600,2700,3616,2660,3652,2610,3687,2540,3700,2530]]]
const robinStrokes=robinCalls.flat()

// The short Hann window follows fast sweeps. Zero padding lets us reuse
// the same FFT and frequency scale as the full-band filter.
const windowSize=384, step=rate/1000
const shortWindow=Float32Array.from({length:windowSize},(_,i)=>.5-.5*Math.cos(tau*i/windowSize))
function shortFrame(samples,ms){
  const x=new Float32Array(size), y=new Float32Array(size)
  const start=Math.round(ms*step)-windowSize/2
  for(let i=0;i<windowSize;i++) x[i]=(samples[start+i]||0)*shortWindow[i]
  fft(x,y)
  return {x,y,start}
}

function traceAudio(samples,strokes){
  const frames=new Map()
  const binHz=rate/size
  // Work only on the milliseconds touched by a stroke and its soft edges.
  for(const points of strokes){
    const end=points.length-2
    const first=Math.max(-8,points[0]-30)
    const last=Math.min(Math.ceil(samples.length/step)+7,points[end]+95)
    const centers=new Float32Array(last-first+1)
    const shifts=new Float32Array(centers.length)
    let j=0
    for(let ms=first;ms<=last;ms++){
      if(!frames.has(ms)) frames.set(ms,shortFrame(samples,ms))
      const {x,y}=frames.get(ms)
      while(j<end && points[j+2]<=ms) j+=2
      const k=ms-first
      let hz=points[j+1]
      if(j<end && ms>points[j]) hz+=(points[j+3]-hz)*(ms-points[j])/(points[j+2]-points[j])
      centers[k]=hz
      // Pull a hand-drawn line gently toward nearby spectral peaks.
      let weight=1e-12, sum=0
      for(let i=Math.max(0,Math.floor((hz-525)/binHz));i*binHz<=hz+525;i++){
        const delta=i*binHz-hz
        const energy=(x[i]*x[i]+y[i]*y[i])*Math.exp(-.5*(delta/105)**2)
        sum+=energy*delta
        weight+=energy
      }
      shifts[k]=sum/weight
    }
    for(let k=0;k<centers.length;k++){
      for(let d=-4;d<=4;d++) centers[k]+=.08*(1+Math.cos(Math.PI*d/5))*(shifts[k+d]||0)
    }
    for(let ms=first;ms<=last;ms++){
      const frame=frames.get(ms)
      const mask=frame.mask??=new Float32Array(size/2+1)
      const k=ms-first, hz=centers[k]
      const a=Math.max(0,k-1), b=Math.min(centers.length-1,k+1)
      const slope=(centers[b]-centers[a])/(b-a)
      const width=Math.hypot(170,2.8*slope)
      const fade=Math.min(0,ms-points[0])/7+Math.max(0,ms-points[end])/23
      for(let i=Math.max(0,Math.floor((hz-5*width)/binHz));i<mask.length && i*binHz<=hz+5*width;i++){
        const distance=(i*binHz-hz)/width
        mask[i]=Math.max(mask[i],Math.exp(-.5*(distance*distance+fade*fade)))
      }
    }
  }
  const out=new Float32Array(samples.length)
  for(const {start,x,y,mask} of frames.values()){
    for(let i=0;i<size;i++){
      const gain=mask[Math.min(i,size-i)]
      x[i]*=gain; y[i]*=gain
    }
    fft(x,y,true)
    const norm=size*.375*windowSize/step
    for(let i=Math.max(0,-start);i<Math.min(windowSize,out.length-start);i++)
      out[start+i]+=x[i]*shortWindow[i]/norm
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
const builtins=track.options.length
let files=[]
const overlay=document.querySelector('.overlay'), ink=$('ink')
const modes=Array.from(document.querySelectorAll('[data-mode]'))
let tracing=true, zoomed=true, strokes=[], pencil, keptTrace, bottom=0, topHz=ceiling
const isRobin=()=>track.selectedOptions[0].hasAttribute('data-robin')
const durationMs=()=>samples.length/step
const focusCall=$('focus-call')
let viewStart=0, viewEnd=0
const viewLength=()=>viewEnd-viewStart

function drawStrokes(){
  const ctx=ink.getContext('2d')
  const scale=Math.min(2,devicePixelRatio||1)
  const w=ink.clientWidth,h=ink.clientHeight
  ink.width=w*scale; ink.height=h*scale
  ctx.scale(scale,scale)
  ctx.lineCap=ctx.lineJoin='round'
  for(const points of pencil ? [...strokes,pencil] : strokes){
    ctx.beginPath()
    for(let i=0;i<points.length;i+=2){
      const x=w*(points[i]-viewStart)/viewLength(), y=h*(topHz-points[i+1])/(topHz-bottom)
      if(!i) ctx.moveTo(x,y)
      ctx.lineTo(x+.01,y)
    }
    ctx.lineWidth=340*h/(topHz-bottom)
    ctx.strokeStyle='rgba(255,161,70,.22)'
    ctx.stroke()
    ctx.lineWidth=2
    ctx.strokeStyle='#ffae65'
    ctx.stroke()
  }
}

function draw() {
  const ctx=canvas.getContext('2d')
  const w=canvas.clientWidth, h=canvas.clientHeight
  const scale=Math.min(2,devicePixelRatio||1)
  canvas.width=w*scale; canvas.height=h*scale
  ctx.scale(scale,scale)
  const rows=Math.floor(ceiling*size/rate)
  const heat=document.createElement('canvas')
  const stride=tracing?Math.max(2,Math.ceil(durationMs()/1600)):hop/step
  heat.width=tracing?Math.ceil(durationMs()/stride)+1:frames.length
  heat.height=rows
  const g=heat.getContext('2d'), pixels=g.createImageData(heat.width,rows)
  let peak=1e-9
  const energy=Array.from({length:heat.width},(_,col)=>{
    const {x,y}=tracing?shortFrame(samples,col*stride):frames[col]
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
  // In band mode the first frame is centered one hop before t=0.
  const width=w-60, height=h-40
  bottom=tracing && zoomed ? Math.max(0,Math.floor((+low.value-500)/1000)*1000) : 0
  topHz=tracing && zoomed ? Math.min(ceiling,Math.ceil((+high.value+500)/1000)*1000) : ceiling
  const xStart=(tracing ? .5 : 1.5)+viewStart/stride
  ctx.drawImage(heat,xStart,rows*(1-topHz/ceiling),viewLength()/stride,rows*(topHz-bottom)/ceiling,46,12,width,height)
  ctx.font='11px monospace'; ctx.fillStyle='#bccdda';ctx.textAlign='right'
  ctx.strokeStyle='#bdd5e52b'
  for(let k=0;k<=4;k++) {
    const y=12+height*k/4
    ctx.fillText((topHz-(topHz-bottom)*k/4)/1000+(k===0?' kHz':''),40,y+4)
    ctx.beginPath();ctx.moveTo(46,y);ctx.lineTo(46+width,y);ctx.stroke()
  }
  for(let k=0;k<=4;k++){
    const x=46+width*k/4
    ctx.textAlign=k===4?'right':'center'
    ctx.fillText(+((viewStart+k/4*viewLength())/1000).toFixed(2)+'s',x,h-8)
    ctx.beginPath();ctx.moveTo(x,12);ctx.lineTo(x,12+height);ctx.stroke()
  }
  if(tracing) drawStrokes()
}

function updateSelection(replayFrom) {
  const lo=+low.value, hi=+high.value
  for (const knob of [low,high]) {
    const label=(+knob.value).toLocaleString('en-US')+' Hz'
    knob.previousElementSibling.value=label
    knob.setAttribute('aria-valuetext',label)
  }
  $('region').style.top=(1-hi/ceiling)*100+'%'
  $('region').style.bottom=lo/ceiling*100+'%'
  const empty=tracing && strokes.length===0
  if(empty) mode=0
  $('lab').dataset.mode=mode
  $('undo').disabled=$('clear').disabled=empty
  $('result').textContent=tracing ? [
    empty ? 'Draw a call or try “Trace all five” to compare.' : 'Original recording. Switch to Traced calls to hear your selection.',
    'Keeping the sound along your orange lines. Try Original to compare.',
    'Everything outside your traces. Can you still hear the bird?'
  ][mode] : [
    'Original mix. Choose Keep band to hear just the orange range.',
    'Keeping '+lo+'–'+hi+' Hz. Lower and higher frequencies fade out.',
    'Removing '+lo+'–'+hi+' Hz. Listen for what disappears.'
  ][mode]
  if(empty && !isRobin()) $('result').textContent='Trace a call to hear it on its own.'
  for(const b of modes){
    b.disabled=empty && +b.dataset.mode!==0
    b.setAttribute('aria-pressed',+b.dataset.mode===mode)
  }
  clearTimeout(job)
  if(nodes) job=setTimeout(()=>playLayer(replayFrom),70)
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
function playLayer(replayFrom) {
  const clip=samples.slice()
  if(mode!==0) {
    if(tracing && !keptTrace) keptTrace=traceAudio(samples,strokes)
    const kept=tracing?keptTrace:isolate(frames,clip.length,+low.value,+high.value)
    for(let i=0;i<clip.length;i++) clip[i]=mode===1?kept[i]:clip[i]-kept[i]
  }
  const from=Math.round(viewStart*step), to=Math.round(viewEnd*step)
  const buf=context.createBuffer(1,to-from,rate)
  let peak=0
  for(let i=0;i<clip.length;i++){
    // Keep comparisons at a consistent level rather than boosting the residue.
    peak=Math.max(peak,Math.abs(samples[i]))
  }
  for(let i=from;i<to;i++) clip[i]*=Math.min(1,(i-from)/240,(to-1-i)/240)
  buf.copyToChannel(clip.subarray(from,to),0)
  const node=context.createBufferSource(), gain=context.createGain()
  node.buffer=buf;node.loop=true
  node.connect(gain).connect(context.destination)
  node.onended=()=>{node.disconnect();gain.disconnect()}
  const now=context.currentTime
  if(!nodes && tracing && mode===1) replayFrom=Math.min(...strokes.map(p=>p[0]))
  const start=replayFrom==null ? nodes?.start??now : now-Math.max(0,(replayFrom-viewStart)/1000-.12)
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
  const preset=track.selectedOptions[0].dataset
  low.value=preset.low || 1500
  high.value=preset.high || 5200
  mode=0
  updateSelection()
}
function excerpt() {
  stop()
  focusCall.value='0'
  strokes=[]; pencil=null; keptTrace=null
  mode=0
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
  setTool(tracing)
}
async function loadTrack(){
  stop()
  const id=++pending, file=files[track.selectedIndex-builtins]
  const url=track.value
  decoded=null
  frames=null
  strokes=[]; pencil=null; keptTrace=null
  ink.getContext('2d').clearRect(0,0,ink.width,ink.height)
  canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height)
  segment.replaceChildren()
  $('segments').hidden=true
  $('error').hidden=true
  listen.disabled=true
  $('info').textContent='Opening recording…'
  try {
    if(url!=='demo') {
      if(file && file.size>60*1024*1024) throw Error('Choose a file of 60 MiB or less.')
      const source=file || await fetch(url)
      if(!file && !source.ok) throw Error('Could not load this recording.')
      const bytes=await source.arrayBuffer()
      if(id!==pending) return
      const decoder=new OfflineAudioContext(1,1,rate)
      const audio=await decoder.decodeAudioData(bytes)
      if(id!==pending) return
      if(audio.duration<.25) throw Error('Choose at least a quarter second of sound.')
      decoded=audio
      for(let s=0;s<audio.duration;s+=seconds)
        segment.add(new Option(s+'–'+Math.min(s+seconds,audio.duration).toFixed(1)+' s'))
      $('segments').hidden=segment.options.length<2
    }
  } catch(e) {
    if(id!==pending) return
    $('error').textContent=(e.name==='Error'?e.message:'Could not open this recording.')+' Showing the synthetic demo.'
    $('error').hidden=false
    track.value='demo'
    decoded=null
  }
  if(id!==pending) return
  $('info').textContent=!decoded ? 'Synthetic example, not a field recording.' :
    file ? 'Local playback only. This file never leaves your browser.' :
    'Recorded in Austin, TX · March 12, 2026'
  zoomed=isRobin() || (decoded && !file)
  reset()
  excerpt()
  listen.disabled=false
}
$('files').onchange=e=>{
  if(!e.target.files.length) return
  files=Array.from(e.target.files)
  track.options.length=builtins
  files.forEach(f=>track.add(new Option(f.name,'local')))
  track.selectedIndex=builtins
  e.target.value=''
  loadTrack()
}
track.onchange=loadTrack
segment.onchange=excerpt
listen.onclick=async()=>{
  if(nodes) return stop()
  const id=pending
  // Request media playback on iOS so Silent Mode doesn't mute the loop.
  try {
    if(navigator.audioSession) navigator.audioSession.type='playback'
  } catch {
    // A browser may expose the API but reject the request. Keep Web Audio usable.
  }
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
  updateSelection()
}
high.oninput=()=>{
  high.value=Math.max(+high.value,+low.value+100)
  updateSelection()
}
$('reset').onclick=reset
for(const button of modes) {
  button.onclick=()=>{mode=+button.dataset.mode; updateSelection()}
}
function setTool(value) {
  tracing=value
  pencil=null
  $('lab').dataset.tool=tracing?'trace':'band'
  $('trace').setAttribute('aria-pressed',tracing)
  $('band').setAttribute('aria-pressed',!tracing)
  $('trace-controls').hidden=ink.hidden=!tracing
  document.querySelector('.knobs').hidden=$('region').hidden=tracing
  $('example').hidden=!isRobin()
  focusCall.hidden=!tracing || !isRobin()
  $('zoom').textContent=zoomed?'0–8 kHz':'Zoom to band'
  const call=!focusCall.hidden && robinCalls[+focusCall.value-1]
  viewStart=call ? call[0][0]-150 : 0
  viewEnd=call ? Math.min(durationMs(),call[1].at(-2)+150) : frames ? durationMs() : 0
  $('guide').textContent=tracing
    ? 'Trace a bright curve from left to right. Lift between notes. Play the loop to hear your lines.'
    : 'Drag up or down across the bright streaks to select a frequency band.'
  modes[1].textContent=tracing?'Traced calls':'Keep band'
  modes[2].textContent=tracing?'Remainder':'Remove band'
  if(frames) draw()
  updateSelection(viewStart)
}
function changeStrokes(next,replayFrom){
  strokes=next
  keptTrace=null
  mode=strokes.length?1:0
  drawStrokes()
  updateSelection(replayFrom)
}
$('trace').onclick=()=>setTool(true)
$('band').onclick=()=>setTool(false)
$('example').onclick=()=>{
  focusCall.value='0'
  zoomed=true
  setTool(true)
  changeStrokes(robinStrokes,robinStrokes[0][0])
}
focusCall.onchange=()=>{
  mode=0
  setTool(true)
}
$('clear').onclick=()=>changeStrokes([])
$('undo').onclick=()=>changeStrokes(strokes.slice(0,-1))
$('zoom').onclick=()=>{zoomed=!zoomed;setTool(true)}

function point(event){
  const box=overlay.getBoundingClientRect()
  const x=Math.max(0,Math.min(1,(event.clientX-box.left)/box.width))
  const y=Math.max(0,Math.min(1,(event.clientY-box.top)/box.height))
  return [Math.round(viewStart+x*viewLength()),Math.round(topHz-y*(topHz-bottom))]
}
let anchor
overlay.onpointerdown=e=>{
  if(!frames || !e.isPrimary || e.button!==0) return
  overlay.setPointerCapture(e.pointerId)
  if(tracing){
    pencil=point(e)
    drawStrokes()
  }else anchor=50*Math.round(point(e)[1]/50)
}
overlay.onpointermove=e=>{
  if(!frames || !overlay.hasPointerCapture(e.pointerId)) return
  if(tracing){
    if(!pencil) return
    pencil.push(...point(e))
    drawStrokes()
    return
  }
  const end=50*Math.round(point(e)[1]/50)
  if(Math.abs(end-anchor)<100) return
  low.value=Math.min(anchor,end)
  high.value=Math.max(anchor,end)
  updateSelection()
}
overlay.onpointerup=e=>{
  if(!pencil || !overlay.hasPointerCapture(e.pointerId)) return
  pencil.push(...point(e))
  // One frequency per millisecond; accept right-to-left strokes and small reversals.
  const path=new Map()
  for(let i=0;i<pencil.length;i+=2) path.set(pencil[i],pencil[i+1])
  pencil=null
  const stroke=Array.from(path).sort((a,b)=>a[0]-b[0]).flat()
  changeStrokes([...strokes,stroke],stroke[0])
}
overlay.onlostpointercapture=()=>{
  if(pencil){pencil=null;drawStrokes()}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden) stop()})
window.addEventListener('pagehide',stop)
$('lab').hidden=false
loadTrack()
new ResizeObserver(()=>{if(frames) draw()}).observe(canvas)
