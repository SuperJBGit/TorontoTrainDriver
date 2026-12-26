// Trains of the other lines that share this map, seen from the driver's own. Each keeps to a stretch of its line that is clear of
// both drives here (tools/beside.py), waits there as at a red signal, and sets off when the driver comes near, so the two run side by side
import{Path,clamp}from'./util.js';import{bound}from'./bound.js';
const LEN={up:80,go:230},SHOW=2600,FAR=3000,MPH=.44704;
export class Beside{
  /** data: beside.json. make: {up(),go()} builds a train. most: how many are drawn at once */
  constructor(data,make,most){this.make=make;this.most=most;this.pool=[];
    this.runs=data.map(d=>{const f=d.p.map(v=>v/100),path=new Path(f);return{...d,p:null,path,len:LEN[d.train],end:path.len-6,s:0,v:0,run:false,wait:0,c:null,on:false,go:d.train==='go'}})}
  /** builds the trains ahead of the drive, so that none has to be built during it */
  prime(){for(const k of['go','up'])for(let i=Math.min(this.most,this.runs.filter(r=>r.train===k).length);i-->0;){const t=this.make[k]();t.show(false);this.pool.push({train:k,t,free:true})}}
  limit(r,s){let m=30;for(const[a,b]of r.limits)if(a<=s)m=b;return m*MPH}
  /** a new trip: trains whose stretch begins at a station stand in it, the others wait at its start */
  reset(rand=Math.random){for(const r of this.runs){const st=r.stops[0]<r.len+700?r.stops[0]:null;r.s=st??r.len+6;r.v=0;r.run=st!=null;r.wait=st!=null?25+rand()*60:0;r.did=r.s}}
  /** at: the driver's place. dir: the way the driver faces. v: the driver's speed, m/s. A train going the same way starts so that it has gathered as much speed when the driver draws level */
  step(dt,at,dir,v=0){for(const r of this.runs){r.d=r.path.at(r.s,r.pos??=at.clone()).distanceTo(at);if(!(dt>0))continue;
      if(!r.run){const same=r.path.dir(r.s,r.dv??=at.clone()).dot(dir)>0;if(r.d<(same?clamp(Math.min(v,this.limit(r,r.s+300)*.9)*(v-Math.min(v,this.limit(r,r.s+300)*.9)/2)/.4+60,200,1300):1700))r.run=true;else continue}
      if(r.wait>0){r.wait-=dt;continue}
      const stop=r.stops.find(x=>x>r.did+1),to=stop??r.end,left=Math.max(0,to-r.s);r.v+=clamp(Math.min(this.limit(r,r.s)*.9,Math.sqrt(.9*left))-r.v,-1*dt,.4*dt);r.s=Math.min(r.s+Math.max(0,r.v)*dt,to);
      if(to-r.s<.5){r.v=0;if(stop){r.did=stop;r.wait=35}else if(r.d>FAR){r.s=r.did=r.len+6;r.run=false}}}}
  /** gives the nearest stretches a train to draw */
  draw(eye){const near=this.runs.filter(r=>(r.e=r.path.at(r.s,r.pos).distanceTo(eye))<SHOW).sort((a,b)=>a.e-b.e).slice(0,this.most);
    for(const r of this.runs)if(r.c&&!near.includes(r)){r.c.t.show(false);r.c.free=true;r.c=null;r.on=false}
    for(const r of near){if(!r.c){let c=this.pool.find(c=>c.free&&c.train===r.train);if(!c)this.pool.push(c={train:r.train,t:this.make[r.train]()});c.free=false;r.c=c;r.on=true;const t=c.t;if(r.train==='go'&&t.cars[0].userData.type!==r.lead)t.reverse();t.sign(bound(r.line,'',r.dir,r.train));t.show(true)}
      r.c.t.place(r.path,r.s)}}
}
