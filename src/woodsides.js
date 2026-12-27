// Additional understorey in mapped woods only. Coordinates here are local
// metres (z south), except for power spans and signal positions (world).
import {TS} from './corridor_tile.js'

export function powerIndex({towers,spans}){
  const bins=new Map()
  for(const [a,b] of spans){
    const [x,y]=towers[a],[u,v]=towers[b]
    const line=[x/10,-y/10,u/10,-v/10]
    for(let i=Math.floor((Math.min(x,u)/10-22)/TS);i<=Math.floor((Math.max(x,u)/10+22)/TS);i++)
      for(let j=Math.floor((Math.min(y,v)/10-22)/TS);j<=Math.floor((Math.max(y,v)/10+22)/TS);j++){
        const key=i+','+j
        if(!bins.has(key))bins.set(key,[])
        bins.get(key).push(line)
      }
  }
  return bins
}

// No provisional trees. If power data never arrives the original tile stands.
export function receivePower(c,data){
  if(!data)return
  c.woodPower=powerIndex(data)
  for(const key of c.done.keys()){
    if(!c.data.get(key)?.a.some(([kind])=>kind==='f'))continue
    c.done.delete(key)
    c.dirty=true
  }
}

export function seedWoods(td,ctx,power,gear,lite,near,free,inPoly,segDist,hash,plant){
  if(!power||!near.n)return
  const forest=td.a.filter(([k])=>k==='f')
  if(!forest.length)return
  const {key,ox,oz}=ctx,lines=power.get(key)||[]
  const signals=gear.filter(p=>p.sig&&Math.abs(p.x-ox-250)<480&&Math.abs(p.z-oz+250)<480)
  const masks=td.a.filter(([k])=>k==='a'||k==='w')
  const holes=(td.lp||[]).filter(p=>p[0]==='f').flatMap(p=>p.slice(2))
  const trunks=new Map()
  for(let i=0;i<td.t.length;i+=3){
    const x=td.t[i]/10,z=-td.t[i+1]/10,k=Math.floor(x/4)-Math.floor(z/4)*256
    if(!trunks.has(k))trunks.set(k,[])
    trunks.get(k).push(x,z)
  }
  function crowded(x,z){
    const k=Math.floor(x/4)-Math.floor(z/4)*256
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const row=trunks.get(k+i+j*256)
      if(row)for(let p=0;p<row.length;p+=2)if((x-row[p])**2+(z-row[p+1])**2<9)return true
    }
    return false
  }
  function clear(X,Z){
    for(const [x,z,u,v] of lines)if(segDist(X,Z,x,z,u,v)<22)return false
    for(const p of signals){
      const dx=p.x-X,dz=p.z-Z,a=dx*p.tx+dz*p.tz
      if(a>=-6&&a<215&&Math.abs(dx*p.tz-dz*p.tx)<8+a*.035)return false
    }
    return true
  }
  // One jittered site per cell regardless of polygon overlaps. Light uses
  // the same plants, thinned by a separate hash, so surviving trees stay put.
  const cells=92,step=TS/cells,seen=new Uint8Array(cells*cells)
  for(const [,q] of forest){
    let l=TS,r=0,b=TS,t=0
    for(let k=0;k<q.length;k+=2){
      l=Math.min(l,q[k]/10);r=Math.max(r,q[k]/10)
      b=Math.min(b,q[k+1]/10);t=Math.max(t,q[k+1]/10)
    }
    for(let j=Math.max(0,Math.floor(b/step));j<Math.min(cells,t/step);j++)
      for(let i=Math.max(0,Math.floor(l/step));i<Math.min(cells,r/step);i++){
        const k=j*cells+i
        if(seen[k])continue
        const u=ox+i*step,v=oz-j*step
        const x=(i+.16+.68*hash(u,v,71))*step,z=-(j+.16+.68*hash(u,v,72))*step
        if(!near.has(x,z,45)||near.has(x,z,7.1)||!inPoly(q,x*10,-z*10))continue
        seen[k]=1
        if(masks.some(([,p])=>inPoly(p,x*10,-z*10))||holes.some(p=>inPoly(p,x*10,-z*10)))continue
        if(!free(x,z)||!clear(ox+x,oz+z))continue
        const h=hash(u,v,75),m=hash(u,v,76)
        // Broad crown radius 3.27 m per scale unit, plus .40 m for wind
        // and train wake. Keep another 10 cm for sampled track chords.
        const edge=near.has(x,z,13)
        if(!crowded(x,z)&&hash(u,v,73)<(lite?.30:.77)){
          if(near.has(x,z,8.3)||hash(u,v,77)<.09){
            const size=Math.min(.79+m*.42,near.has(x,z,9)?.76:1.21)
            if(!near.has(x,z,5.1+2.85*size))plant('sapling',x,z,h,size)
          }else{
            let size=(edge?6.5+m*5:8.5+m*7.5)/7.25
            while(size>.85&&near.has(x,z,5.1+3.7*size))size-=.08
            if(!near.has(x,z,5.1+3.7*size))plant('broad',x,z,h,size)
          }
        }else if(!edge&&hash(u,v,74)<(lite?.27:.78))plant('scrub',x,z,h,.63+m*.54)
        // Close the first few metres of the wood without crossing its edge.
        if(edge||!inPoly(q,x*10+42,-z*10)||!inPoly(q,x*10-42,-z*10)||
           !inPoly(q,x*10,-z*10+42)||!inPoly(q,x*10,-z*10-42)){
          const bush=(a,b,r)=>{
            const size=.74+r*.48
            if(!near.has(a,b,5.1+3.35*size))plant('scrub',a,b,r,size)
          }
          bush(x,z,h)
          const a=x+2.5,b=z+(m-.5)*4
          if(!lite&&a<TS&&b<0&&b> -TS&&near.has(a,b,45)&&inPoly(q,a*10,-b*10)&&
             !masks.some(([,p])=>inPoly(p,a*10,-b*10))&&!holes.some(p=>inPoly(p,a*10,-b*10))&&
             free(a,b)&&clear(ox+a,oz+b))bush(a,b,m)
        }
      }
  }
}
