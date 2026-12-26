// Sound sources that do not belong to the engine: noise and crowd buffers, the hard-walled echo, and track features
import{gain,filt}from'./audio_engine.js';
const BR=12000,lcg=seed=>()=>(seed=seed*16807%2147483647)/2147483647;
// About 95 ms of work, so it is done a few milliseconds at a time while the menu is up; buffers() finishes whatever is left on the Start click
function* build(){const sr=48000,rnd=lcg(20261),make=(sec,rate=sr)=>new AudioBuffer({length:Math.round(rate*sec),numberOfChannels:1,sampleRate:rate});
  const brown=make(2),white=make(2),babble=make(4,BR),rain=make(3);let l=0;
  {const d=brown.getChannelData(0),w=white.getChannelData(0);for(let i=0;i<d.length;i++){const x=rnd()*2-1;l=(l+.05*x)/1.05;d[i]=l*4+x*.12;w[i]=rnd()*2-1;if(i%8000===0)yield}
   const F=2000;for(let i=0;i<F;i++){const k=i/F;d[d.length-F+i]=d[d.length-F+i]*(1-k)+d[i]*k}} // loop seam
  // a crowd: many short voiced syllables, each a pitch with two vowel formants
  {const d=babble.getChannelData(0),n=d.length;for(let k=0;k<260;k++){if(k%8===0)yield;const f=100+rnd()*160,f1=350+rnd()*450,f2=1000+rnd()*1200,len=Math.round(BR*(.09+rnd()*.2)),at=Math.floor(rnd()*n),a=.02+rnd()*rnd()*.1,w=6.283/BR;
    for(let i=0;i<len;i++){const e=Math.sin(Math.PI*i/len)**2,p=w*f*i*(1+.06*i/len),h=Math.round(f1/f),h2=Math.round(f2/f);d[(at+i)%n]+=a*e*(Math.sin(p)*.4+Math.sin(p*h)+Math.sin(p*h2)*.35)}}}
  // rain on a steel roof: thousands of small ticks, a few fat drops
  {const d=rain.getChannelData(0),n=d.length;for(let k=0;k<4200;k++){if(k%150===0)yield;const at=Math.floor(rnd()*n),big=rnd()<.05,a=(big?.6:.12+rnd()*.2),f=(big?500+rnd()*600:1800+rnd()*4000)*6.283/sr,len=big?520:150;
    for(let i=0;i<len;i++)d[(at+i)%n]+=a*Math.exp(-6*i/len)*Math.sin(f*i)*Math.min(1,i/12)}}
  return{brown,white,babble,rain}}
let job=null,made=null;
const work=ms=>{const t=performance.now();job||=build();while(!made){const r=job.next();if(r.done)made=r.value;else if(performance.now()-t>ms)return false}return true};
export const buffers=()=>{work(1e9);return made};
if(typeof document!=='undefined'&&window.AudioBuffer){const step=()=>{if(!work(3))setTimeout(step,40)};setTimeout(step,900)}
/** two feedback delays: the closed-in ring of the train shed and tunnels */
export function echo(A,to){const inp=gain(A,0),out=gain(A,.6,to);for(const[t,fb]of[[.047,.55],[.083,.5]]){const d=A.createDelay(.2);d.delayTime.value=t;const lp=filt(A,'lowpass',2400,.5),f=gain(A,fb);inp.connect(d);d.connect(lp);lp.connect(f);f.connect(d);lp.connect(out)}return inp}
/** is s inside any [from,to] stretch */
export const within=(list,s)=>{if(list)for(let i=0;i<list.length;i++)if(s>=list[i][0]&&s<=list[i][1])return true;return false};
/** a plain point that Path.at can write into, so sampling the line allocates no vectors */
export const point=()=>({x:0,y:0,z:0,set(x,y,z){this.x=x;this.y=y;this.z=z;return this}});
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
