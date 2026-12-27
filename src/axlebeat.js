// Offsets behind the front coupler, matching Consist.place and the wheel
// positions in carMotion. Rebuild once after choosing the leading car.
export function axleOffsets(train){
  const offsets=[]
  let front=0
  for(const [i,car] of train.cars.entries()){
    const length=train.lens[i],{wz,flip}=car.userData
    for(const z of wz)offsets.push(front+length/2+(flip?-z:z))
    front+=length+.5
  }
  return offsets.sort((a,b)=>a-b)
}

// The offline sound viewer has a physics train but no vehicle meshes.
export function estimatedOffsets(length,cars){
  const offsets=[],pitch=length/cars
  for(let i=0;i<cars;i++)for(const f of [.155,.845]){
    const centre=pitch*(i+f)
    offsets.push(centre-1.3,centre+1.3)
  }
  return offsets
}

// Exclude the old endpoint so a wheel resting on a switch cannot repeat.
// Fractions preserve the spacing of multiple strikes in one accelerated frame.
export function axleCrossings(points,offsets,from,to,hit){
  if(from===to)return
  const low=Math.min(from,to),high=Math.max(from,to)
  for(let j=0;j<points.length;j++){
    const q=points[j]
    if(q>high||q+offsets.at(-1)<low)continue
    for(const offset of offsets){
      const crossing=q+offset
      if(crossing>high)break
      if(crossing>=low&&crossing!==from)hit(j,offset,(crossing-from)/(to-from))
    }
  }
}
