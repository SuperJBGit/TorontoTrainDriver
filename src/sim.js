import{clamp}from'./util.js';
export const MPH=.44704;
// Published: UP 570 kW per car and 90 mph; GO MP40 locomotive 4,000 hp, about 130 t and 93 mph, BiLevel coaches 49.5 t empty and 25.9 m.
// Estimated: passenger load, driveline losses, resistance, brake rates and lags.
// roll: sideways acceleration (m/s2, beyond what the banked track absorbs) that tips a car over; real overturning crashes happened near 4
export const SPEC={up:{len:78.4,cars:3,roll:3.8,mass:205e3,P:3*570e3*.8,te:165e3,b:.95,e:1.35,top:90,r:[3400,75,6.8],lag:[1.4,1.1]},
  go:{len:285,cars:11,roll:3.4,mass:680e3,P:2.98e6*.8,te:330e3,b:.8,e:1.15,top:93,r:[8500,180,14],lag:[2.2,1.7]}};
export class Train{ // longitudinal physics, s = front of train
  constructor(path,s,k=SPEC.up){this.k=k;this.path=path;this.s=s;this.v=0;this.notch=0;this.te=0;this.br=k.b;this.a=0;this.emg=false;this.jerk=0;this.grip=this.hold=1}
  step(dt,hold){const v=this.v,k=this.k,MASS=k.mass;let want=this.notch>0?this.notch/8*Math.min(k.te*this.grip,k.P/Math.max(v,2)):0,wb=(this.emg?k.e:this.notch<0?-this.notch/8*k.b:0)*this.hold;if(this.emg){want=0;this.te=0}if(v>k.top*MPH)want=0;if(hold){want=0;wb=Math.max(wb,.5)}
    this.te+=(want-this.te)*Math.min(1,dt/(want>this.te?k.lag[0]:.5));this.br+=(wb-this.br)*Math.min(1,dt/(wb>this.br?(this.emg?Math.min(.6,k.lag[1]):k.lag[1]):.8));
    const g=(this.path.grade(this.s)+this.path.grade(this.s-k.len/2)+this.path.grade(this.s-k.len))/3,res=(v>0.01?k.r[0]+k.r[1]*v+k.r[2]*v*v:0),slope=-MASS*9.81*g;let F=this.te+slope;let a;
    if(v<.02&&Math.abs(F)<this.br*MASS+k.r[0]){a=0;this.v=0}else{a=(F-(res+this.br*MASS)*(v>0?1:0))/MASS/1.06;this.v=Math.max(0,v+a*dt)}
    this.jerk+=((a-this.a)/Math.max(dt,1e-3)-this.jerk)*.2;this.a+=(a-this.a)*Math.min(1,dt*6);this.s+=this.v*dt}
}
/** [traction, braking] left in clear, rain and snow. Estimates. */
export const GRIP=[[1,1],[.82,.9],[.72,.84]];
export const brakeDist=(v,u,a=.62)=>Math.max(0,(v*v-u*u)/(2*a))+v*1.6;
const HOLD=45; // the longest the autopilot waits for the booked time once boarding is over, s
const DOOR=7; // the end doors sit this far in from the ends of the train, so that much may hang past the platform
export class Sim{
  constructor(path,R,kind='up',seed=1,from=0){
    // Stop numbers belong to this ride. Keep distances and timetable on the full line.
    this.from=Number.isInteger(from)&&from>=0&&from<R.stops.length-1?from:0;
    if(this.from)R={...R,start:R.stops[from][1],stops:R.stops.slice(from)};
    this.path=path;this.R=R;this.t=this.from?R.stops[0][2]:0;this.k=SPEC[kind];this.len=this.k.len;this.tr=new Train(path,R.start,this.k);this.stopI=1;this.doors=0;this.doorsWant=0;this.atStop=0;this.dwell=0;this.done=false;this.score=1000;this.log=[];this.msg=null;this.over=0;this.departed=false;this.auto=false;this.why=null;this.results=[];this.warnT=0;
    // booked times come with the route data (see tools/lines.py for what is published and what is estimated)
    this.stops=R.stops.map(([name,s,t,a=0,b=0])=>({name,s,t,a:b>a?a:s-this.len*1.1,b:b>a?b:s+this.len*.1}));
    // signals facing us, thinned to real block lengths
    this.sig=[];for(const[s,ref,pos]of R.signals)if(s>R.start+15&&(!this.sig.length||s-this.sig.at(-1).s>90))this.sig.push({s,ref,pos,asp:'G',passed:false});
    // a long stretch the map has no signals for (Georgetown to Kitchener): [its last signal, the next one or the end of the line]
    {const q=[...this.sig.map(g=>g.s),path.len];if(this.from)q.unshift(R.start);this.dark=q.map((s,i)=>[s,q[i+1]]).find(([a,b])=>b-a>8000)??null}
    const L0=Math.max(R.start+2600,(this.sig[3]?.s||0)+this.len+60);this.lead={s:L0,v:0,wait:0,stop:this.stops.findIndex(o=>o.s>L0),off:this.from>0&&L0>=this.stops.at(-1).s,seed}; // train ahead, drives the signals
    this.limits=R.limits.map(([s,m])=>({s,m}));this.signals();this.speeding={t:0,pts:0,worst:0,ep:0};this.fine=0;this.risk=0;this.expo=0;this.rough=0;this.derail=null;this.byAuto=false;this.curves()}
  /** sideways force along the line: k = signed curvature (+ right), c = share absorbed by banking (up to 6 in of superelevation) */
  curves(){const p=this.path,n=Math.ceil(p.len/5)+1,K=this.K=new Float32Array(n),C=this.C=new Float32Array(n);
    for(let i=0;i<n;i++){const s=i*5,a=p.dir(clamp(s-20,1,p.len-1)),b=p.dir(clamp(s+20,1,p.len-1)),x=a.x*b.z-a.z*b.x;K[i]=Math.asin(clamp(x,-1,1))/40;const v=this.limitAt(s)*MPH;C[i]=Math.sign(K[i])*Math.min(1,.6*v*v*Math.abs(K[i]))}
    for(const s of this.R.points||[])if(this.limitAt(s)<=25)for(let i=Math.max(0,Math.floor((s-15)/5));i<n&&i*5<s+15;i++)if(this.limitAt(i*5)<=25){K[i]=(K[i]<0?-1:1)*Math.max(Math.abs(K[i]),1/150);C[i]=0}} // slow-speed turnouts: a sharp unbanked curve
  /** unbalanced sideways acceleration at s, m/s2, + pushes left (right-hand curve) */
  lat(s,v=this.tr.v){const i=clamp(Math.round(s/5),0,this.K.length-1),a=v*v*this.K[i],c=this.C[i];return Math.abs(a)<Math.abs(c)?0:a-c}
  sideways(dt){const T=this.tr,k=this.k,L=this.len/k.cars;let r=0,car=0,at=0;for(let i=0;i<k.cars;i++){const a=this.lat(T.s-(i+.5)*L);if(Math.abs(a)>r){r=Math.abs(a);car=i;at=a}}
    r/=k.roll;this.risk=r;this.expo=Math.max(0,this.expo+dt*(r>.8?(r-.8)/.2:-1));
    if(r>=1||this.expo>2.5)return this.crash(car,at>0?-1:1,`Derailed at ${Math.round(T.v/MPH)} mph where the limit is ${this.limitAt(T.s-car*L)}`);
    if(r>.62){if(!this.rough){this.rough=1;this.hit(25,'Rough ride');this.say('Too fast for this curve: passengers are being thrown about','bad')}}else if(r<.45)this.rough=0;
    let soon=0;for(let d=20;d<Math.max(150,T.v*9);d+=15)soon=Math.max(soon,Math.abs(this.lat(T.s+d))/k.roll);if(soon>.85&&r<.6&&this.t-(this.warnC||-99)>8){this.warnC=this.t;this.say('Curve ahead: slow down or the train will derail','bad')}}
  setEmergency(on){
    if(!on&&!this.emgHold&&!this.tr.emg)return
    this.emgHold=this.tr.emg=on;this.auto=false;this.tr.notch=0;this.tr.te=0
  }
  toggleAuto(){if(!this.emgHold)this.auto=!this.auto}
  control(n){
    if(this.emgHold)return
    if(this.auto){this.auto=false;this.say('Autopilot off')}
    this.tr.notch=clamp(n,-8,8)
  }
  crash(car,side,why){const T=this.tr;if(this.derail)return;this.derail={car,side,s:T.s,v:T.v,t:this.t,mph:Math.round(T.v/MPH)};this.hit(500,why);this.say(why,'bad');T.notch=0;T.te=0;this.emgHold=false}
  /** how a stop is judged: distance from the marker as a share of train length, and how many cars miss the platform */
  /** a platform the whole train does not fit beside: there only the coaches count, the locomotive needs none */
  short(st){return st.b-st.a<this.len-2*DOOR}
  /** cars past the front and the back end of the platform with the train's nose at s */
  beyond(st,s){const L=this.len,car=L/this.k.cars,n=x=>Math.ceil(Math.max(0,x-DOOR)/car),e=this.short(st)?this.R?.lead:0;return[n(s-(e==='loco'?car:0)-st.b),n(st.a-(s-L+(e==='cab'?car:0)))]}
  /** cars that stay shut at a short platform: they hang past it even at the marker, and nobody is blamed for them */
  shut(st){return this.short(st)?this.beyond(st,st.s):[0,0]}
  /** cars with their doors at the platform, the locomotive not counted, with the train's nose at s. Two are enough for a stop to count */
  beside(st,s=this.tr.s){const L=this.len,car=L/this.k.cars,e=this.R?.lead,[a,b]=st.b>st.a?[st.a,st.b]:[st.s-L,st.s],n=x=>Math.ceil(Math.max(0,x-DOOR)/car);return Math.max(0,this.k.cars-(e?1:0)-n(s-(e==='loco'?car:0)-b)-n(a-(s-L+(e==='cab'?car:0))))}
  /** GO: every part of the train is on a platform longer than it. The marker still decides between four and five stars */
  whole(st,s=this.tr.s){return this.k===SPEC.go&&st.b-st.a>this.len&&s<=st.b&&s-this.len>=st.a}
  rate(st){const T=this.tr,L=this.len,e=T.s-st.s,[f0,r0]=this.shut(st),[f,r]=this.beyond(st,T.s),shut=f0+r0,all=this.k.cars-(this.short(st)&&this.R?.lead?1:0),off=Math.min(all-shut,Math.max(0,f-f0)+Math.max(0,r-r0)),q=Math.abs(e)/L;
    // GO grades the marker first, then each extra car that cannot board.
    // UP has just three cars and keeps its distance-based scale.
    const go=this.k===SPEC.go
    const close=q<=.012
    let n
    if(go)n=off?Math.max(1,4-off):close?5:4
    else{
      n=close?5:q<=.03?4:q<=.07?3:q<=.15?2:1
      if(off)n=Math.min(n,off>1?1:2)
    }
    const whole=n===4&&this.whole(st)
    return{err:e,off,on:all-shut-off,of:all-shut,all,stars:n,word:off?`${off} car${off>1?'s':''} off the platform`:whole?'Whole train on the platform':go&&n===5?'At the marker':go?'All planned cars at the platform':['','Way off the marker','Far from the marker','A little far off','Close','Spot on'][n]}}
  limitAt(s){let m=this.limits[0].m;for(const l of this.limits)if(l.s<=s)m=l.m;return m}
  /** limit applies until the whole train has cleared the slower zone */
  get limit(){let m=1e9;for(let i=0;i<this.limits.length;i++){const a=this.limits[i].s,b=this.limits[i+1]?.s??1e9;if(a<=this.tr.s&&b>this.tr.s-this.len)m=Math.min(m,this.limits[i].m)}return m}
  signals(){const L=this.lead,n=this.sig.length;for(let i=n-1;i>=0;i--){const a=this.sig[i],e=this.sig[i+1]?.s??this.path.len+99;const occ=!L.off&&L.s-this.len-12<e&&L.s>a.s;const nx=this.sig[i+1]?.asp;a.asp=occ?'R':i===n-1||nx==='R'?'Y':nx==='Y'?'FY':'G'}}
  leadStep(dt){const L=this.lead,D=this.dark;if(L.off)return;
    // the signal before such a stretch must not wait until the train ahead is through all of it: out of sight, it is set down past the far end and waits for us there
    if(D&&L.s>D[0]+4000&&L.s<D[1]){if(D[1]>=this.path.len){L.off=true;return}L.s=D[1]+this.len+60;L.v=L.wait=0;L.stop=this.stops.findIndex(o=>o.s>L.s)}
    if(D&&L.s>=D[1]&&this.tr.s<D[1]-5000){L.v=0;return}
    if(L.wait>0){L.wait-=dt;L.v=0;return}const lim=this.limitAt(L.s)*MPH*.92,st=this.stops[L.stop];let v=lim;if(st)v=Math.min(v,Math.sqrt(2*.55*Math.max(0,st.s-L.s))+.25);for(const l of this.limits)if(l.s>L.s)v=Math.min(v,Math.sqrt((l.m*MPH)**2+2*.5*(l.s-L.s)));L.v+=clamp(v-L.v,-1*dt,.5*dt);L.s+=L.v*dt;
    if(st&&L.s>st.s-.4){L.stop++;L.wait=45;if(L.stop>=this.stops.length)L.off=true}}
  say(m,k='info'){this.msg={m,k,t:this.t}}
  hit(n,why){this.score=Math.max(0,this.score-n);this.log.push([Math.round(this.t),-n,why])}
  toggleDoors(){const T=this.tr;if(this.done)return;if(this.doorsWant){this.doorsWant=0;return}
    if(T.v>.05){this.say('Stop before opening the doors','warn');return}const st=this.stops[this.stopI],here=this.departed?st:this.stops[0];const e=T.s-here.s;if(!this.departed){this.doorsWant=1;return}
    const q=this.departed?this.rate(st):null,near=this.beside(st);if(q&&near<2&&q.stars<4&&Math.abs(q.err)>this.len*.03){if(e<0)this.say(near?`Only one car is at the platform: ${Math.round(-e)} m to go`:`Not at the platform yet: ${Math.round(-e)} m to go`,'warn');else{this.say('Overshot the platform','warn');this.missed(st)}return}
    this.doorsWant=1;this.dwell=0;if(!st.arr){st.arr=this.t;const late=this.t-st.t,ac=Math.abs(e);let pts=[0,10,30,55,80,100][q.stars]+Math.max(0,Math.round(60-Math.max(0,late-20)*.5));if(this.byAuto)pts=0;this.score+=pts;this.results.push({name:st.name,auto:this.byAuto,err:e,late,pts,stars:q.stars,word:q.word,off:q.off,a:st.a-st.s,b:st.b-st.s});if(q.off)this.hit(15*Math.min(5,q.off),'Cars off the platform');this.say(`${'★'.repeat(q.stars)}${'☆'.repeat(5-q.stars)}  ${q.word}: ${ac.toFixed(1)} m ${e<0?'short of':'past'} the marker, ${late>30?Math.round(late/60*10)/10+' min late':'on time'}${this.byAuto?'. Autopilot stop: no points':''}`,q.stars>2?'good':'warn');
      this.byAuto=false;if(this.stopI===this.stops.length-1){this.done=true;this.say('Run complete','good')}}}
  missed(st){this.byAuto=false;this.hit(120,'Missed '+st.name);this.results.push({name:st.name,err:NaN,late:0,pts:0});st.arr=-1;if(this.stopI<this.stops.length-1)this.stopI++;else this.done=true}
  step(dt){this.t+=dt;this.why=null;const T=this.tr;if(this.derail){const D=this.derail;T.v=Math.max(0,T.v-3.4*dt);T.a=T.v>0?-3.4:0;T.s=Math.min(T.s+T.v*dt,this.path.len-3);T.br=T.v>0?1:0;this.risk=0;this.over=0;this.drain=0;this.leadStep(dt);this.signals();if(T.v===0){this.done=true;this.endT=(this.endT||0)+dt}return}
    this.doors=clamp(this.doors+(this.doorsWant?1:-1)*dt/2.6,0,1);const moving=this.doors>0;
    if(this.auto&&!this.emgHold)this.drive();if(moving){this.dwell+=dt;if(T.notch>0&&T.v<.1){this.say('Doors are open','warn')}}
    if(this.emgHold){this.setEmergency(true);if(T.v<.01){this.emgHold=false;T.emg=false;T.notch=-6}}
    T.step(dt,moving);this.leadStep(dt);this.signals();
    {const L=this.lead,rear=L.s-this.len;if(!L.off&&T.s>=rear&&T.s-this.len<L.s){const mph=Math.round(T.v/MPH);T.s=rear;L.v=0;L.wait=1e9;return this.crash(0,1,`Ran into the train ahead at ${mph} mph`)}} // its signals were passed at red to get here
    if(!this.departed&&T.s>this.R.start+3){this.departed=true}
    const st=this.stops[this.stopI];if(st&&this.departed&&!this.done){if(!st.told&&!st.arr&&st.s-T.s<1500&&st.s>T.s){st.told=true;const[f,r]=this.shut(st),n=f+r,c=this.k.cars-(this.R.lead?1:0);if(n)this.say(`Short platform at ${st.name}: only ${f?r?'':'the last ':'the front '}${c-n} of ${c} ${this.R.lead?'coaches':'cars'} fit beside it`)}if(st.arr&&T.s>st.s+10&&T.v>1)this.stopI=Math.min(this.stopI+1,this.stops.length-1);else if(!st.arr&&T.s>st.s+60&&this.beside(st,T.s+T.v*T.v/(2*this.k.e*T.hold))<2){/* not even the emergency brake keeps two cars there */this.say('Missed '+st.name,'bad');this.missed(st)}}
    const over=T.v/MPH-this.limit;this.over=over;const S=this.speeding;this.drain=over>3?.5+(over-3)*.15:0; // speeding is allowed, but the faster the dearer: 1.6 points a second at 10 mph over, 4.6 at 30
    if(over>3){if(!S.ep)this.say('Over the limit: losing points','warn');S.ep+=this.drain*dt;S.t+=dt;S.worst=Math.max(S.worst,over);this.fine+=this.drain*dt;const w=Math.floor(this.fine);if(w){this.fine-=w;S.pts+=w;this.score=Math.max(0,this.score-w)}}
    else if(S.ep&&over<1){if(S.ep>3)this.say(`Speeding cost you ${Math.round(S.ep)} points`,'warn');S.ep=0}
    this.sideways(dt);if(this.derail)return;
    for(const g of this.sig)if(!g.passed&&T.s>g.s){g.passed=true;g.at=g.asp;if(g.asp==='R'){this.hit(200,'Passed a red signal');this.say('Passed a red signal: emergency brake','bad');this.setEmergency(true)}}
    if(T.s>this.path.len-3){const hit=T.v;T.v=0;T.te=0;T.notch=-6;T.s=this.path.len-3;if(hit>6&&!this.done)return this.crash(0,1,'Hit the buffer stop at '+Math.round(hit/MPH)+' mph');if(hit>1&&!this.done){const st=this.stops[this.stopI];this.hit(300,'Hit the buffer stop');if(st&&!st.arr){this.results.push({name:st.name,err:NaN,late:0,pts:0});st.arr=-1}this.done=true;this.say('Hit the buffer stop at '+Math.round(hit/MPH)+' mph','bad')}}
    if(this.done)this.endT=(this.endT||0)+dt
  }
  get next(){return this.sig.find(g=>g.s>this.tr.s)}
  /** automatic driver: used by the test run and available in game */
  drive(){const T=this.tr;if(this.done){T.notch=-6;return}const st=this.stops[this.stopI];
    // why: what to tell the player while the autopilot stands still: 'red', or the time it will leave
    if(T.v<.05&&this.doors===1&&this.departed&&st.arr&&this.dwell>28){const left=Math.min(st.t-this.t,28+HOLD-this.dwell);if(left<0)this.doorsWant=0;else this.why=Math.ceil(this.t+left)}
    if(!this.departed&&this.doors===1&&this.t>=0&&this.dwell>5)this.doorsWant=0;if(this.doors>0){T.notch=-5;return}
    const tgt=this.departed&&st.arr?this.stops[this.stopI+1]:st;const d=tgt.s-T.s;if(!tgt.arr&&T.v>.05&&d<600)this.byAuto=true; // the last 600 m decide whose stop it is

    if(this.departed&&T.v<.05&&d<1.2&&!tgt.arr){T.notch=-5;this.toggleDoors();return}
    // how fast it plans to slow: .5, or what nine tenths of the brakes give in this weather on the steeper of the slopes here and at the stop
    const A=clamp(.9*this.k.b*T.hold+9.81*Math.min(this.path.grade(T.s),this.path.grade(tgt.s),0),.2,.5);
    let v=this.limit*MPH-.6;for(const l of this.limits)if(l.s>T.s)v=Math.min(v,Math.sqrt((l.m*MPH-.6)**2+2*A*Math.max(0,l.s-T.s-T.v*1.5)));let ff=0;{const q=Math.sqrt(2*A*Math.max(0,d-.5-T.v*.75))+(d>.5?.22:0);if(q<v){v=q;if(q>.4)ff=-A}}
    for(const g of this.sig)if(g.s>T.s&&g.asp==='R'){const q=Math.sqrt(2*Math.min(.45,A)*Math.max(0,g.s-T.s-25-T.v));v=Math.min(v,q);if(T.v<.3&&q<1.5)this.why='red'}
    const gr=this.path.grade(T.s),e=v-T.v;let a=clamp(e*.7+ff,-.9,.8)+(v>.5?9.81*gr:0);if(v<.1)a=-.6;T.notch=a>=0.02?Math.max(1,Math.min(8,Math.round(a*this.k.mass*1.06/Math.min(this.k.te*T.grip,this.k.P/Math.max(T.v,2))*8))):Math.max(-8,Math.round(a/(this.k.b*T.hold)*8));}
}
