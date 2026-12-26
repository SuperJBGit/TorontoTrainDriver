// Diesel engines and air horns, all oscillators. An engine is one oscillator at its crank-cycle rate whose harmonics
// peak at the firing order, so it chugs instead of droning, with combustion noise pulsed by the same oscillator.
export const gain=(A,v,to)=>{const g=A.createGain();g.gain.value=v;if(to)g.connect(to);return g};
export const filt=(A,type,f,q,to)=>{const b=A.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;if(to)b.connect(to);return b};
export const osc=(A,type,f,to)=>{const o=A.createOscillator();if(type)o.type=type;o.frequency.value=f;if(to)o.connect(to);o.start();return o};
export const loop=(A,buf,to,at=0)=>{const s=A.createBufferSource();s.buffer=buf;s.loop=true;s.connect(to);s.start(0,at);return s};
/** order = firings per cycle. half orders and a floor of weak harmonics give the uneven beat of a real engine */
function wave(A,order,seed,roll){const n=order*5,re=new Float32Array(n+1),im=new Float32Array(n+1);let r=seed;for(let h=1;h<=n;h++){r=r*16807%2147483647;const u=r/2147483647;
  const a=h%order===0?(order/h)**roll:h%(order/2)===0?.4*(order/2/h)**roll:(.04+.2*u*u)/(1+h/order)**2,p=u*44;re[h]=a*Math.cos(p);im[h]=a*Math.sin(p)}return A.createPeriodicWave(re,im)}
function voice(A,to,nb,order,seed,roll,noiseF){const lp=filt(A,'lowpass',300,.7),g=gain(A,0,to);lp.connect(g);const o=osc(A,null,10,lp);o.setPeriodicWave(wave(A,order,seed,roll));
  const ng=gain(A,0,to),am=gain(A,0),bp=filt(A,'bandpass',noiseF,.8,ng);o.connect(am).connect(ng.gain);loop(A,nb,bp,seed%97/60);return{o,lp,g,ng,am,order}}
/** s(param,value,tau) from the caller; load 0..1, level = how much of this voice reaches the listener */
export function setVoice(s,v,rpm,cycle,level,cut,noise,tau){const f=rpm/cycle;s(v.o.frequency,f,tau);s(v.lp.frequency,cut,.2);s(v.g.gain,level,.15);s(v.ng.gain,level*noise,.15);s(v.am.gain,level*noise*.9,.15)}
export function engines(A,kind,to,nb){
  if(kind==='up'){ // two of the three underfloor engines, a hair apart so they beat, and the turbo
    const e={v:[voice(A,to,nb,6,1234,1.5,420),voice(A,to,nb,6,777,1.5,520)]};
    e.tg=gain(A,0,to);e.t=osc(A,'sine',1500,e.tg);return e}
  // GO: the 16-cylinder two-stroke, the separate head-end power set at constant speed, and the turbo
  const e={v:[voice(A,to,nb,16,4321,.8,650)],hep:voice(A,to,nb,12,999,1.3,900)};
  e.tg=gain(A,0,to);e.t=osc(A,'sine',700,e.tg);e.t2=osc(A,'sine',1045,e.tg);return e}
export function hornSet(A,to,notes){const g=gain(A,0,to),lp=filt(A,'lowpass',2400,.7,g),pk=filt(A,'peaking',950,1,lp);pk.gain.value=7;const o=[];
  notes.forEach((f,i)=>{for(const d of[-5,4]){const k=gain(A,.42/notes.length,pk),q=osc(A,'sawtooth',f,k);q.detune.value=d+i;o.push({q,d:d+i})}});return{g,o}}
