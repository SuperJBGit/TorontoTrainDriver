// The oncoming train. It keeps to track that is not the driver's own: where both directions share one track it waits at the
// end of the double track, and goes on beyond only when it is out of sight.
import{clamp}from'./util.js';
const GAP=3.6,FAR=3500;   // metres between track centres to pass (cars are 3 m wide); how far away it may be moved unseen
/** stretches [a,b] of path p on which the front of a train len long can be, with the whole of it clear of path q */
export function clearRuns(p,q,len,step=6){
  const C=12,H=new Map(),key=(x,z)=>Math.round(x/C)*65536+Math.round(z/C),S=[];
  for(let s=0;s<=q.len;s+=step){const a=q.at(s);S.push(a.x,a.z);const k=key(a.x,a.z),l=H.get(k);l?l.push(S.length/2-1):H.set(k,[S.length/2-1])}
  const near=s=>{const a=p.at(s),i=Math.round(a.x/C),j=Math.round(a.z/C);let m=1e9;
    for(let u=-1;u<2;u++)for(let v=-1;v<2;v++)for(const n of H.get((i+u)*65536+j+v)??[])for(const o of[n-1,n]){if(o<0||o*2+3>=S.length)continue;
      const x=S[o*2],z=S[o*2+1],dx=S[o*2+2]-x,dz=S[o*2+3]-z,t=clamp(((a.x-x)*dx+(a.z-z)*dz)/(dx*dx+dz*dz||1),0,1);m=Math.min(m,Math.hypot(a.x-x-dx*t,a.z-z-dz*t))}
    return m};
  const out=[];let from=null;
  for(let s=0;s<=p.len+step;s+=step){const ok=s<=p.len&&near(s)>=GAP;if(ok&&from===null)from=s;if(!ok&&from!==null){if(s-step-from>len+300)out.push([from+len+20,s-step-40]);from=null}}
  return out}
export class Oncoming{
  constructor(path,mine,len){this.path=path;this.runs=clearRuns(path,mine,len).map(([a,b])=>[Math.max(a,path.len*.06),Math.min(b,path.len*.93)]).filter(([a,b])=>b-a>200)}
  get none(){return!this.runs.length}
  run(s){return this.runs.find(r=>s>=r[0]&&s<=r[1]+1)}
  after(s){return this.runs.find(r=>r[0]>s)??this.runs[0]}
  /** the first allowed place at or after s */
  fit(s){return this.none?s:this.run(s)?s:this.after(s)[0]}
  /** o: {s,v}; limit in m/s at a place; from(s): metres between that place and the driver */
  step(o,dt,limit,from){if(this.none){o.v=0;return}
    let r=this.run(o.s);if(!r){o.s=this.after(o.s)[0];r=this.run(o.s)}
    const left=Math.max(0,r[1]-o.s);o.v+=clamp(Math.min(limit(o.s)*.9,Math.sqrt(.9*left))-o.v,-1.2*dt,.5*dt);if(left<.5)o.v=0;o.s=Math.min(o.s+Math.max(0,o.v)*dt,r[1]);
    if(r[1]-o.s<1){const n=this.after(o.s)[0];if(from(o.s)>FAR&&from(n)>FAR){o.s=n;o.v=limit(n)*.6}}}
}
