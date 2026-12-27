// Distance to the start of the westbound Sheppard-Yonge crossover
// limit, measured back from the station stop marker.
export const crossover={speed:9.5,fromMarker:270}
export const limitSlope=1.3,limitRange=400

// Compare where braking must begin, not just where each sign stands.
// A lower limit can govern the approach past several small reductions.
// The next stop or signal always wins if it requires earlier braking.
export function limitCue(sim,metric){
 const {t}=sim
 if(sim.auto||sim.phase!=='run'||t.v<.5||sim.emergency||t.emg)return ''
 const goal=sim.brakeDistance
 let soonest=Math.min(5*t.v,goal-t.v*t.v/1.45)
 let speed=0,distance=0
 const signs=sim.limits
 if(!signs&&(!sim.west||sim.i!==4))return ''
 for(let i=0,count=signs?signs.length:1;i<count;i++){
  const d=signs?signs[i][0]-t.s:sim.d-crossover.fromMarker
  if(d<=0)continue
  if(d>=goal||d>limitRange+5*t.v)break
  const v=signs?signs[i][1]/3.6:crossover.speed
  if(v>=t.v)continue
  const margin=d-(t.v*t.v-v*v)/limitSlope
  if(margin>=soonest)continue
  soonest=margin;speed=v;distance=d
 }
 if(!speed)return ''
 const target=metric?Math.round(speed*3.6)+' km/h':Math.round(speed/.44704)+' mph'
 const notice=target+' in '+Math.max(1,Math.round(distance))+' m'
 if(t.notch<0)return notice
 return soonest<=1.5*t.v?'Brake (S) · '+notice:notice+' · Brake soon'
}
