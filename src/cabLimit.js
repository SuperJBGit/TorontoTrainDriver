import {MPH} from './sim.js'

// Sim.drive plans for 0.5 m/s² braking with a 0.6 m/s buffer and 1.5 s lag.
// The v² term is common to every sign. Compare braking points so a nearby
// increase cannot hide a sharper reduction beyond it.
export function cabLimit(sim,limit,out={}){
 const {s,v}=sim.tr
 let next=null,drop=null,then=null
 // Allow room for acceleration during the notice period.
 const horizon=s+v*v+v*(1.5+12)
 let first=horizon,second=horizon
 for(const sign of sim.limits){
  if(sign.s<=s)continue
  if(sign.s-s>=2500)break
  if(!next&&sign.m!==limit)next=sign
  if(sign.m*MPH>=v)continue
  const start=sign.s+(sign.m*MPH-.6)**2
  if(start<first){
   // Earlier signs are less restrictive than this one.
   first=start;drop=sign;second=horizon;then=null
  }else if(drop&&sign.m<drop.m&&start<second){
   second=start;then=sign
  }
 }
 out.sign=drop||next;out.then=then
 return out
}
