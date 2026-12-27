// The distance to the marker is signed: positive means room to pull up.
// An accuracy penalty is based on distance, not the number of doors in use.
export function stopPrompt(sim,available){
 const {d,canOpen}=sim
 if(!canOpen&&sim.lights?.held)return 'Stop signal · Wait'
 const pull='Pull up '+Math.round(d)+' m (W)'
 if(!canOpen)return d>0&&d<400?pull:'Add power (W)'
 const doors=(available?available+' ':'')+sim.next.side+' doors (D)'
 if(d>4)return pull+' or open '+doors
 const past=d< -4?Math.round(-d)+' m past marker · ':''
 return past+'Open '+doors
}

function markerPosition(error){
 return error===null?'Missed':Math.abs(error)<.01?'On marker':
  Math.abs(error).toFixed(2)+' m '+(error<0?'short':'past')
}

// Use the recorded arrival, even if the driver changes modes during boarding.
export function boardingLabel(sim){
 if(sim.wait<=0)return 'Close doors (D) to depart'
 const label='Boarding · '+Math.ceil(sim.wait)+' s'
 const j=sim.i-1
 if(!Number.isFinite(sim.errors[j])||sim.assisted[j])return label
 return label+' · '+markerPosition(sim.errors[j])+' · '+sim.points(j)+' pts'
}

function speedPenalty(sim){
 return Math.floor(sim.fine)-sim.redCount*25-sim.earlierFine
}

export function penaltySummary(sim){
 const missed=sim.errors.filter(e=>e===null).length
 const notes=[]
 if(missed)notes.push(missed+(missed===1?' missed stop':' missed stops')+' (0 pts)')
 if(sim.redCount)notes.push('Red signals −'+sim.redCount*25+' pts')
 const speed=speedPenalty(sim)
 if(speed)notes.push('Speeding −'+speed+' pts')
 if(sim.earlierFine)notes.push('Earlier penalties −'+sim.earlierFine+' pts')
 return notes.length?' '+notes.join(' · ')+'.':''
}

export function scoreLabel(sim,points){
 const total=points+' pts'
 if(sim.speeding)return total+' · Speed −'+speedPenalty(sim)
 if(sim.phase==='run')return total+(sim.byAuto?' · Auto':' · Pace '+sim.pace(sim.i-1,sim.running)+'/10')
 const j=sim.i-1
 if(!Number.isFinite(sim.errors[j]))return total
 return total+(sim.assisted[j]?' · Auto':' · Pace '+sim.pace(j,sim.runs[j])+'/10')
}

export function stopResult(sim,j){
 const error=sim.errors[j],points=sim.points(j)
 const position=markerPosition(error)
 const pace=error===null||sim.assisted[j]?null:sim.pace(j,sim.runs[j])
 const lost=pace===null?0:90-(points-pace)
 return [sim.stops[j+1].name,position+(lost?' · −'+lost+' pts':''),
  error===null?'—':pace===null?'Autopilot':'Pace '+pace+'/10',
  points+' pts']
}
