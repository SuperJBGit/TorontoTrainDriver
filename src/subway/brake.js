import {Rocket} from './service.js'

// Run a second train with the brake held. Keep its force limits separate:
// Rocket.step adjusts the spec as speed changes. Positive error means past.
export function stopError(probe,train,distance){
 probe.s=0
 probe.v=train.v
 probe.te=train.te
 probe.br=train.br
 probe.notch=train.notch
 probe.grip=train.grip
 probe.hold=train.hold
 for(let i=0;i<90*150&&probe.v>0;i++){
  probe.step(1/90)
  if(probe.s>distance+400)return Infinity
 }
 return probe.s-distance
}

export function brakeGuide(){
 let probe=new Rocket(0)
 let source,stop,notch,stamp,error
 return sim=>{
  const {t}=sim
  if(sim.phase!=='run'||sim.auto||sim.emergency||t.emg||sim.speeding||
     sim.time<sim.noticeUntil||t.v<.05||t.notch>=0||sim.d>350||sim.d< -sim.reach){
   source=null
   return null
  }
  if(source!==sim||stop!==sim.i||notch!==t.notch||sim.time<stamp||sim.time-stamp>=.25){
   if(probe.spec!==t.spec||probe.k.len!==t.k.len)probe=new Rocket(0,sim.line?.cars,sim.line?.train)
   error=stopError(probe,t,sim.d)
   source=sim;stop=sim.i;notch=t.notch;stamp=sim.time
  }
  return error
 }
}

export function brakeLabel(notch,error){
 const metres=Math.abs(error)
 const value=metres>400?'400+':metres.toFixed(metres<10?1:0)
 return 'B'+(-notch)+' stop · '+(metres<.01?'on marker':metres<.1?'near marker':value+' m '+(error>0?'past':'short'))
}
