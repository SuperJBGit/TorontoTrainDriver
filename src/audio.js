import {axleCrossings,estimatedOffsets} from './axlebeat.js';
import {diesel} from './diesel.js';
import{JOINT,AXLE}from'./ride.js';
import{clamp}from'./util.js';
import{gain,filt,osc,loop,engines,setVoice,hornSet}from'./audio_engine.js';
import{buffers,echo,within,point,dist}from'./audio_world.js';
// Horn bell pitches are Nathan's (D#4 311, F#4 370, G#4 415, A#4 470, B4 490, D#5 622 Hz). GO gets the five-chime K5LA chord; which horn
// the UP Express cars carry is not published, so its brighter three-chime is an estimate.
const HORN={go:[311,370,415,490,622],up:[370,470,622]},SLEEPER=.6,C=343;
const near=(d,r=22)=>1/(1+Math.max(0,d-8)/r);
export class Audio{
  /** ctx: an existing (offline) context, so the game and the renderer in tools/view_sound.mjs share this code */
  constructor(ctx){const A=this.A=ctx||new(window.AudioContext||window.webkitAudioContext)();
    // A quit action can resume the context while returning to the menu.
    // Silence it there. The existing surface start and resume buttons wake it.
    if(!ctx){
      const menu=document.getElementById('menu');
      if(menu){
        const quiet=()=>{if(!menu.classList.contains('hide')&&A.state!=='closed')A.suspend().catch(()=>{})};
        const watch=new MutationObserver(quiet);
        watch.observe(menu,{attributes:true,attributeFilter:['class','inert']});
        A.addEventListener('statechange',()=>{if(A.state==='closed')watch.disconnect();else if(A.state==='running')quiet()});
      }
    }
    // out -> compressor -> soft ceiling below full scale -> gate that shuts by itself when update() stops arriving (menu, results, after Quit)
    this.gate=gain(A,1,A.destination);const sh=A.createWaveShaper(),cv=new Float32Array(2049);for(let i=0;i<2049;i++){const x=i/1024-1,a=Math.abs(x);cv[i]=a<.6?x:Math.sign(x)*(.6+.27*Math.tanh((a-.6)/.27))}sh.curve=cv;sh.connect(this.gate);
    const cp=A.createDynamicsCompressor();cp.connect(sh);const out=this.out=gain(A,.5,cp);
    const B=this.buf=buffers();this.nb=B.brown;
    this.verb=echo(A,out);this.ext=gain(A,1,out);this.ext.connect(this.verb);
    const noise=(buf,f,q,type='bandpass',to=this.ext,at=0)=>{const g=gain(A,0,to),b=filt(A,type,f,q,g);loop(A,buf,b,at);return{b,g}};
    this.roll=noise(B.brown,220,.5);this.wind=noise(B.brown,700,.4,'bandpass',out,.7);
    // wheel on rail: a roar pulsing once per wheel turn, two ringing modes, and the beat of the sleepers
    this.roar=noise(B.white,800,.9);this.am=gain(A,0);this.am.connect(this.roar.g.gain);this.turn=osc(A,'sine',0,this.am);this.lope=gain(A,0);this.turn.connect(this.lope).connect(this.roll.g.gain);
    this.wg=gain(A,0,this.ext);this.whine=[osc(A,'sine',0,this.wg),osc(A,'sine',0,this.wg)];
    this.ring=[noise(B.white,540,16,'bandpass',this.ext,.3),noise(B.white,1180,22,'bandpass',this.ext,.9)];
    this.slg=gain(A,0,this.ext);this.sleeper=osc(A,'triangle',0,this.slg);
    this.deck=[noise(B.brown,82,5,'bandpass',this.ext,.4),noise(B.brown,168,7,'bandpass',this.ext,1.3)];
    // engines sit behind one filter: distance takes the top off
    this.eg=gain(A,1,this.ext);this.ef=filt(A,'lowpass',5000,.5,this.eg);this.E={};
    this.sq=noise(B.white,2600,30);this.sqg=gain(A,0,this.ext);this.sqo=[osc(A,'sine',2350,this.sqg),osc(A,'sine',3170,this.sqg)];
    this.fsg=gain(A,0,this.ext);this.fso=osc(A,'triangle',3600,this.fsg);this.wob=gain(A,110);this.wob.connect(this.fso.frequency);osc(A,'sine',7.3,this.wob);
    this.diesel=diesel(A,this.ef);
    // the other train: air rush and its engine
    this.pass=noise(B.white,600,.6,'bandpass',this.ext,1.1);this.passLow=noise(B.brown,240,.6,'lowpass',this.ext,1.6);this.pg=gain(A,0,this.ext);const plp=filt(A,'lowpass',520,.7,this.pg);this.po=osc(A,'sawtooth',68,plp);this.po2=osc(A,'square',34.4,plp);
    // platforms and weather
    this.crowd=noise(B.babble,900,.35,'bandpass',out);this.swell=gain(A,0);this.swell.connect(this.crowd.g.gain);osc(A,'sine',.31,this.swell);
    this.rain=noise(B.rain,2400,.4,'bandpass',out);this.drum=noise(B.white,1300,.8,'bandpass',out,.2);
    this.hg={};for(const k in HORN)this.hg[k]=hornSet(A,this.ext,HORN[k]);
    // At 80 mph and 4x, consecutive switches can overlap 59 noise
    // layers at 10 fps. Keep a bounded pool shared with the other effects.
    this.kind='up';this.ends=new Float64Array(64);this.lastS=NaN;this.lastH=0;this.emg=false;this.hissAt=0;this.chimeAt=-9;this.doors=null;this.dinged=0;this.on=false;
    this.p=point();this.q=point();this.r=point();this.dp=NaN;this.vr=0;this.sws=new WeakMap();this.det=0;this.honk=false}
  update(T,cab,tunnel,dt,risk=0,signals=[],place){const A=this.A,n=A.currentTime,s=this.s||=(p,v,k=.12)=>p.setTargetAtTime(v,this.A.currentTime,k);
    const gg=this.gate.gain;gg.cancelScheduledValues(n);gg.setTargetAtTime(1,n,.03);gg.setTargetAtTime(0,n+.45,.07);
    const v=T.v,len=T.k?.len||78,cars=T.k?.cars||3,kind=len>100?'go':'up',path=place?.path,cam=place?.cam,mode=place?.mode??(cab?0:1),inCab=mode===0,old=this.lastTrain===T?this.lastS:NaN;this.lastTrain=T;this.lastS=T.s;
    const moved=T.s-old,rolling=v>.3&&moved>0&&moved<JOINT;if(!rolling&&Math.abs(moved)>=JOINT)this.dp=NaN;
    // ---- where the listener is: distance to the nearest part of this train, and to its engine
    let dn=0,at=T.s-3;const pull=place?.lead!=='cab',loco=pull?T.s-9:T.s-len+9;
    if(!inCab&&path&&cam){dn=1e9;for(let i=0;i<=8;i++){const q=T.s-len*i/8,d=dist(path.at(q,this.p),cam);if(d<dn){dn=d;at=q}}}
    else if(!inCab)dn=40;
    let de=inCab?(kind==='go'?(pull?6:len-12):4):dn;if(!inCab&&kind==='go'&&path&&cam)de=dist(path.at(loco,this.p),cam);
    // Doppler for a listener the train is moving past
    if(!inCab&&dt>0){const d=kind==='go'?de:dn,vr=(d-this.dp)/dt;if(Math.abs(vr)<80)this.vr+=(vr-this.vr)*Math.min(1,dt*6);this.dp=d}else this.vr=0;
    this.det=clamp(1200*Math.log2(C/(C+this.vr)),-350,350);
    const here=inCab?1:near(dn,60),cover=tunnel||place?.shed||(path&&within(place?.route?.tunnels,at))?1:0;
    s(this.verb.gain,cover*.3,.15);const loud=1+.25*cover;
    // ---- engine
    let E=this.E[kind];if(!E)E=this.E[kind]=engines(A,kind,this.ef,this.buf.brown);if(this.kind!==kind){const o=this.E[this.kind];if(o){for(const q of[...o.v,o.hep].filter(Boolean))setVoice(s,q,200,120,0,200,0,.1);s(o.tg.gain,0);}this.kind=kind}
    const step=Math.max(0,T.notch)/8,pw=step&&!T.emg?step:0,idle=1-pw;
    if(kind==='up'){const rpm=pw?900+pw*900:700,lv=(inCab?.075:.27*near(de))*(.3+.84*pw);
      const mix=this.diesel.update(s,kind,pw,lv);
      for(let i=0;i<2;i++){const q=E.v[i];setVoice(s,q,rpm*(i?1.004:1),120,lv*mix*(i?.7:1),(inCab?230:380)+pw*520,.5+pw*.4,.45);s(q.o.detune,this.det,.05)}
      s(E.t.frequency,1100+rpm*.9,.5);s(E.tg.gain,.00035*pw*pw*(inCab?1:near(de)),.4);s(this.ef.frequency,4000)}
    else{const rpm=200+700*pw,q=E.v[0],h=E.hep,far=inCab&&!pull,lv=inCab?(pull?.085:.042):.3*near(de,30);
      const mix=this.diesel.update(s,kind,pw,lv*(.54+.86*pw));
      setVoice(s,q,rpm,60,lv*mix*(.45+.85*pw+(far?.25*idle:0)),(inCab?240:420)+pw*(inCab?520:900),.7+pw*.7,1.1);s(q.o.detune,this.det,.05);
      setVoice(s,h,1800,120,lv*mix*(far?.2:pull||!inCab?.3:.42),far?190:inCab?430:800,.25,.3);s(h.o.detune,this.det,.05);
      s(E.t.frequency,520+rpm*2.1,1.6);s(E.t2.frequency,(520+rpm*2.1)*1.5,1.8);s(E.tg.gain,(far?0:.0001+.0005*pw*pw)*(inCab?1:near(de,30)),1.2);s(this.ef.frequency,far?260:inCab?3500:Math.max(500,7000*near(de,60)))}
    // ---- running noise; bridges drum under it
    const w=clamp(v/36,0,1.15),deck=path&&place?.route&&(within(place.route.bridges,at-2)||within(place.route.bridges,at-22))?1:0,ox=inCab?1:kind==='go'?2.1:1.55;
    s(this.roll.g.gain,clamp(v/36,0,1)*.52*here*loud*ox);s(this.roll.b.frequency,130+v*9);s(this.lope.gain,clamp(v/36,0,1)*.09*here*loud*ox);
    const gear=kind==='go'?27:37;s(this.whine[0].frequency,60+v*gear,.05);s(this.whine[1].frequency,110+v*gear*1.52,.05);s(this.wg.gain,clamp(v/30,0,1)*(.012+.006*Math.min(1,Math.abs(T.notch)/4))*(inCab?kind==='go'&&!pull?.5:1:near(dn)),.1);
    const roar=w**1.6*.03*here*loud*ox;s(this.roar.g.gain,roar);s(this.am.gain,roar*.25);s(this.turn.frequency,v/2.9,.05);s(this.roar.b.frequency,520+v*14);
    s(this.ring[0].g.gain,w*w*2.2*here*loud);s(this.ring[1].g.gain,w**3*1.6*here*loud);
    s(this.sleeper.frequency,v/SLEEPER,.05);s(this.slg.gain,clamp(v/20,0,1)*.085*here*loud);
    const dk=deck*clamp(v/18,0,1)*here;s(this.deck[0].g.gain,dk*.6,.09);s(this.deck[1].g.gain,dk*.45,.09);
    // ---- wind, with short pressure swells at signal posts and overhead gantries
    let puff=0;for(let i=0;i<signals.length;i++){const g=signals[i],d=g.d.s-T.s;if(!g.o||Math.abs(d)>24)continue;const br=g.d.pos==='bridge';puff=Math.max(puff,(br?1:.55)/(1+d*d/(br?42:14)))}
    const rush=clamp(v/40,0,1)**1.65*(mode===2?0:1);s(this.wind.b.frequency,340+v*20+puff*620,.045);s(this.wind.g.gain,rush*((inCab?.21:.3)*(1+.8*cover)+.48*puff),.045);
    // ---- squeals: brake blocks in the last few km/h, flanges in tight curves at low speed, both wheels on the edge when overspeeding
    const low=v>.12&&v<2.6&&T.br>.1?T.br*Math.min(1,v/.5)*clamp((2.6-v)/1.2,0,1):0;s(this.sqg.gain,low*.02*here,.08);
    const fl=risk>.4?Math.min(1,(risk-.4)*1.6):0;s(this.sq.b.frequency,fl?3300+risk*900:2350);s(this.sq.g.gain,(fl*.55+low*.25)*here,.06);
    let k=0;if(path&&v>.8&&v<12){const a=path.at(at-11,this.p),b=path.at(at-3,this.q),c=path.at(at+5,this.r),ux=b.x-a.x,uz=b.z-a.z,wx=c.x-b.x,wz=c.z-b.z;k=Math.abs(ux*wz-uz*wx)/(Math.hypot(ux,uz)*Math.hypot(wx,wz)*8||1)}
    s(this.fsg.gain,clamp(k*230-.8,0,1)*clamp((12-v)/4,0,1)*.016*here,.2);
    // ---- brake air: a puff for each handle step, a long dump for emergency
    const H=Math.min(0,T.notch);if(!this.on){this.lastH=H;this.emg=T.emg}
    if(T.emg){if(!this.emg)this.hiss(.3*here,3.2,2300,'bandpass');this.lastH=H}
    else if(H!==this.lastH&&n>this.hissAt){const d=this.lastH-H;this.lastH=H;this.hissAt=n+.22;if(d>0)this.hiss((.06+.01*d)*here,.22+.07*d,3400,'bandpass');else this.hiss((.045-.006*d)*here,.45-.09*d,1500,'bandpass')}
    this.emg=T.emg;
    // ---- track: switches under every bogie, at their real places; joints stay faint as the running lines are welded as far as we know
    const pts=place?.route?.points
    if(pts&&path&&v!==0&&moved!==0&&Math.abs(moved)<JOINT){
      let P=this.sws.get(pts)
      if(!P){P=pts.map(q=>path.at(q,point()));this.sws.set(pts,P)}
      const axles=place.axles??estimatedOffsets(len,cars)
      axleCrossings(pts,axles,old,T.s,(j,offset,fraction)=>{
        const d=inCab?Math.hypot(offset,3):cam?dist(P[j],cam):40
        const a=1/(1+(d/(inCab?14:24))**1.5)
        if(a>.015)this.clatter(a*(.5+.5*Math.min(1,Math.abs(v)/15))*loud,fraction*dt)
      })
    }
    if(rolling){
      if(Math.floor(old/JOINT)!==Math.floor(T.s/JOINT))this.thud((.012+v*.0009)*here);
      if(Math.floor((old-AXLE)/JOINT)!==Math.floor((T.s-AXLE)/JOINT))this.thud((.01+v*.0008)*here)}
    this.others(T,place,path,cam,mode,dt);this.ground(T,at,mode,cover,place,dt);
    const h=this.hg[kind].o;for(let i=0;i<h.length;i++)s(h[i].q.detune,h[i].d+this.det,.05);
    this.hornAt=inCab?1:Math.min(1,near(dn,120)*1.5);if(this.honk)s(this.hg[kind].g.gain,.34*this.hornAt,.1);this.on=true}
  /** another train going by: the nearest one gets the rush of air and an engine whose pitch falls as it leaves */
  others(T,place,path,cam,mode,dt){const s=this.s,list=place?.others;let best=1e9,o=null,bq=0;
    if(list&&cam)for(let i=0;i<list.length;i++){const t=list[i];if(!t.on)continue;for(let q=t.s;q>=t.s-t.len-1;q-=26){const d=dist(t.path.at(q,this.p),cam);if(d<best){best=d;o=t;bq=q}}}
    let a=0,rel=0,cents=0,rpm=68;if(o&&best<260){const p0=o.path.at(bq,this.p),p1=o.path.at(bq-4,this.q),ux=p0.x-p1.x,uz=p0.z-p1.z,m0=path.at(T.s,this.r),mx=m0.x,mz=m0.z,m1=path.at(T.s-4,this.r),own=mode===2?0:T.v,
        vx=ux/4*o.v-(mx-m1.x)/4*own,vz=uz/4*o.v-(mz-m1.z)/4*own;rel=Math.hypot(vx,vz);
      // closing speed along the line from the listener to the loco end, for the pitch
      const e=o.path.at(o.s-o.len/2,this.p),rx=e.x-cam.x,rz=e.z-cam.z,vr=(vx*rx+vz*rz)/(Math.hypot(rx,rz)||1);cents=clamp(1200*Math.log2(C/(C+vr)),-500,500);a=1/(1+(best/14)**1.6);rpm=o.go===false?52:68}
    const sp=clamp(rel/45,0,1.3);s(this.pass.g.gain,a*sp**1.5*.5,.08);s(this.pass.b.frequency,350+rel*11,.08);s(this.passLow.g.gain,a*sp*.8,.1);
    s(this.pg.gain,a*.16,.15);s(this.po.frequency,rpm,.3);s(this.po2.frequency,rpm*.506,.3);s(this.po.detune,cents,.08);s(this.po2.detune,cents,.08)}
  /** platforms, door chimes, crossing bell and rain */
  ground(T,at,mode,cover,place,dt){const s=this.s,n=this.A.currentTime,inCab=mode===0,stops=place?.route?.stops;let p=0,big=1;
    if(stops)for(let i=0;i<stops.length;i++){const q=stops[i],a=q[3],b=q[4];if(b>a){const d=Math.max(a-at,at-b,0);const k=clamp(1-d/60,0,1);if(k>p){p=k;big=/^(Union|Pearson)\b/.test(q[0])?1.5:1}}}
    const doors=place?.doors?1:0,c=p*big*clamp(1-T.v/18,0,1)*(inCab?doors?.043:.016:mode===2?.06:.04);s(this.crowd.g.gain,c,.4);s(this.swell.gain,c*.35,.4);s(this.crowd.b.frequency,inCab&&!doors?450:900,.3);
    if(place&&'doors'in place){if(this.doors!==null&&this.doors!==doors&&n-this.chimeAt>.8)this.chime(!!doors);this.doors=doors}
    if(place?.ring>0&&(this.dinged-=dt)<=0){this.dinged=.42;this.xbell(place.ring)}
    const wet=place?.rain&&!cover;s(this.rain.g.gain,wet?inCab?.2:.13:0,.3);s(this.drum.g.gain,wet&&inCab?.02:0,.3)}
  /** room for one more short sound ending at `end`: never more than 24 at once */
  slot(end){const e=this.ends,n=this.A.currentTime;for(let i=0;i<e.length;i++)if(e[i]<=n){e[i]=end;return true}return false}
  /** filtered noise burst with a soft start, so nothing clicks */
  burst(buf,type,f,g,t,len,attack=.004){const A=this.A,n=A.currentTime+t;if(!(g>.001)||!this.slot(n+len))return;const s=A.createBufferSource(),k=gain(A,0,this.ext),b=filt(A,type,f,.7,k);s.buffer=buf;s.loop=true;s.connect(b);
    k.gain.setValueAtTime(0,n);k.gain.linearRampToValueAtTime(g,n+attack);k.gain.exponentialRampToValueAtTime(.001,n+len);s.start(n,Math.random()*1.5);s.stop(n+len+.02)}
  thud(g,t=0){this.burst(this.nb,'lowpass',190,g*2.4,t,.1)}
  // One axle actually crossed. A second knock waits for the next wheel.
  clatter(g,t){
    // Drop distant strikes first, leaving room for nearby axles and alerts.
    if(g<.10){
      let free=0
      for(const end of this.ends)if(end<=this.A.currentTime&&++free>=10)break
      if(free<10)return
    }
    this.burst(this.nb,'lowpass',420,g*1.5,t,.14)
    this.burst(this.buf.white,'bandpass',1700,g*.34,t,.07,.002)
  }
  hiss(g,len,f,type){this.burst(this.buf.white,type,f,g,0,len,.02)}
  /** ground noise of a train off the rails */
  grind(v){if(Math.random()<.35)this.thud(.12+Math.random()*.02*v,Math.random()*.1);this.roll.g.gain.setTargetAtTime(v>0?.5+v*.02:0,this.A.currentTime,.05)}
  horn(on){this.honk=on;const h=this.hg[this.kind],n=this.A.currentTime;for(const k in this.hg)if(!on||k!==this.kind)this.hg[k].g.gain.setTargetAtTime(0,n,.1);if(on)h.g.gain.setTargetAtTime(.34*(this.hornAt??1),n,.045)}
  tone(f,t,l,g=.12){const A=this.A,n=A.currentTime+t;if(!this.slot(n+l))return;const o=A.createOscillator(),k=gain(A,0,this.out);o.frequency.value=f;k.gain.setValueAtTime(0,n);k.gain.linearRampToValueAtTime(g,n+.006);k.gain.exponentialRampToValueAtTime(.001,n+l);o.connect(k);o.start(n);o.stop(n+l)}
  chime(open){this.chimeAt=this.A.currentTime;(open?[659,523]:[523,659,784]).forEach((f,i)=>this.tone(f,i*.28,.7))}
  /** level crossing bell, one stroke: a struck gong's uneven partials */
  xbell(level){this.tone(1180,0,.4,.05*level);this.tone(1760,0,.3,.025*level);this.tone(2830,0,.14,.012*level)}
  bell(){this.tone(1050,0,.9,.1);this.tone(2110,0,.5,.05)}beep(){this.tone(880,0,.15,.08)}
}
