import {length,stops} from './service.js'
import {opposing} from './traffic.js'
import {section} from './infrastructure.js'

const clamp=x=>Math.max(0,Math.min(1,x))
const smooth=x=>{const u=clamp(x);return u*u*(3-2*u)}

// Synthesized cab sound. The acoustic response and motor tones are estimates.
// Use the same chainage and fixture spacing as the tunnel meshes.
export function environment(s,west,route){
 const z=!route&&west?length-s+1.6:s-1.6
 const type=route?route.section(z):section(z).type
 let distance=Infinity
 for(const st of route?.stops??stops)distance=Math.min(distance,Math.abs(z-st.s))
 const platform=1-smooth((distance-62)/28)
 const bore=type==='bore'
 const pitch=bore?16:12
 const fixture=(z-Math.round(z/pitch)*pitch)/2.2
 return {platform,bore,pass:(1-platform)/(1+fixture*fixture)}
}

export function trainSound(ac){
 const bus=ac.createGain()
 bus.gain.value=.82
 bus.connect(ac.destination)
 const gain=(input,out=bus)=>{
  const g=ac.createGain();g.gain.value=0;input.connect(g);g.connect(out)
  return g.gain
 }
 function tone(type){
  const o=ac.createOscillator()
  o.type=type;const level=gain(o);o.start()
  return {hz:o.frequency,level}
 }
 const motor=tone('triangle'),gear=tone('sine'),inverter=tone('sine')
 const buffer=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate)
 const samples=buffer.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=2*Math.random()-1
 const source=ac.createBufferSource();source.buffer=buffer;source.loop=true
 function band(hz,q){
  const f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=hz;f.Q.value=q
  source.connect(f)
  return {hz:f.frequency,level:gain(f)}
 }
 const passing=band(190,.75),traction=tone('triangle')
 const wheels=band(220,.85),wind=band(720,.9),vent=band(315,.7),brake=band(1800,1.9)
 source.start()

 // Short, filtered early reflections in a bore, wider and later on a platform.
 // Both taps are feed-forward so the tail cannot build up during a pause.
 function reflection(seconds,pan){
  const delay=ac.createDelay(.18),f=ac.createBiquadFilter(),p=ac.createStereoPanner()
  delay.delayTime.value=seconds;f.frequency.value=1700;p.pan.value=pan
  bus.connect(delay).connect(f).connect(p)
  return gain(p,ac.destination)
 }
 const close=reflection(.022,-.46),far=reflection(.091,.46)
 let time=-1
 function set(p,x,tau=.07){
  p.setTargetAtTime(x,time,tau)
 }
 return (t,west,platformView,opening,now=ac.currentTime,sim=null)=>{
  if(now-time<.025)return
  time=now
  const {platform,bore,pass}=environment(t.s,west,sim?.profile)
  const v=t.v,k=clamp(v/21),rolling=smooth(v/2)
  const power=clamp(t.notch/8),stop=t.emg?1:clamp(-t.notch/8)
  const load=power+.53*stop,air=platformView?1.38:1
  // Wheel and gearbox pitch follow actual speed, even at 4x simulation time.
  if(sim?.line?.train==='T1'){
   // Approximate the stepped switching pitch of a GTO drive.
   const base=32+10.4*v
   set(motor.hz,base,.045);set(gear.hz,base*2.77,.045)
   set(inverter.hz,base*(v<3?9:v<6?6:v<11?4:3),.022)
  }else{
   set(motor.hz,39+7.2*v,.045);set(gear.hz,78+14.4*v,.045)
   set(inverter.hz,405+24*v,.055)
  }
  set(motor.level,.034*rolling*load)
  set(gear.level,.009*rolling*(.25+load))
  set(inverter.level,.004*rolling*load*(1-.6*k))
  set(vent.level,.013+.023*opening*platform)
  set(wheels.hz,135+v*10)
  set(wheels.level,air*(.045*rolling+.08*k)*(.92+.08*Math.sin(1.7*t.s)))
  set(wind.hz,460+v*19+240*pass,.045)
  set(wind.level,air*k*k*(.064+(bore ? .038 : 0)+.07*pass)*(1-.38*platform),.045)
  set(brake.level,.043*rolling*stop*(1-k))
  // The other train is only audible across an open platform. Use
  // distance to the whole consist, including the last car passing.
  const nose=west?length-t.s:t.s
  const other=sim?.line?null:opposing(sim,nose)
  let level=0
  if(other?.visible){
   const eye=platformView?stops[other.index].s+(west?-53:53):nose
   const centre=(other.west?length-other.t.s:other.t.s)+(other.west?46.38:-46.38)
   const distance=Math.max(0,Math.abs(eye-centre)-46.38)
   level=(platformView?1:platform)/(1+(distance/21)**2)
   set(passing.hz,140+other.t.v*14)
   set(traction.hz,45+other.t.v*7)
  }
  const speed=other?.t.v||0
  set(passing.level,level*(.023+.055*clamp(speed/17)))
  set(traction.level,.012*level*smooth(speed/3))
  set(close,(1-platform)*(bore ? .28 : .16),.12)
  set(far,.05+.21*platform,.16)
 }
}
