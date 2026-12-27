// Galt Sub at the east end of Lambton Yard. The municipal footprint is
// 1.6 x 19.6 m and 9.9 m high. OSM railway=signal nodes 13524715055,
// 1524162371 and 13524715056 sit within 5 cm of its western edge.
// Height above rail, truss, head arrangement and orientation are estimates.
// The north pier is set back a metre to clear the fourth parallel track.
export const lambton={x:-7001.1,z:-2533,y:42.64}
export function buildLambton(it){
  const steel=[.34,.37,.38],dark=[.17,.19,.2],concrete=[.45,.43,.39]
  const south=-9.8,north=10.7,width=north-south,mid=(south+north)/2
  it.frame(lambton.x,lambton.y,lambton.z,-1,.014)
  for(const p of [south,north]){
    it.box(p,-.65,0,1.02,2.1,2,concrete)
    for(const k of [-.62,.62]){
      it.box(p,.43,k,.5,.09,.56,dark)
      it.box(p,3.52,k,.24,6.16,.24,steel)
    }
    for(let i=0;i<4;i++)it.box(p,.62+i*1.91,0,.15,.15,1.28,steel)
  }
  // Lattice girders and a walkable deck with guardrails.
  it.box(mid,6.53,0,width+.3,.09,1.52,dark)
  for(const k of [-.67,.67]){
    for(const y of [6.54,7.82])it.box(mid,y,k,width+.3,.15,.13,steel)
    const bay=width/12
    for(let i=0;i<=12;i++){
      const p=south+bay*i
      it.box(p,7.18,k,.09,1.23,.09,steel)
      if(i<12)it.bar(p,i%2?7.8:6.56,p+bay,i%2?6.56:7.8,k,.085,steel)
    }
    for(const y of [8.31,8.8])it.box(mid,y,k,width,.045,.045,steel)
    for(let i=0;i<=12;i++)it.box(south+bay*i,8.32,k,.05,1.03,.05,steel)
  }
  for(const k of [-.28,.28])it.box(south-.46,4.65,k,.055,8.35,.055,steel)
  for(let i=0;i<26;i++)it.box(south-.46,.65+i*.31,0,.04,.04,.58,steel)
  // Scenic only. No mapped direction here and no gameplay signal to duplicate.
  for(const l of [-6.13,-1.74,2.47]){
    it.box(l,8.17,-.75,.12,2.76,.13,steel)
    for(const h of [7.28,8.94])it.box(l,h,-.94,.14,.1,.4,steel)
    it.heads(l,9.29,-1.14,-1,false,.92)
  }
}
