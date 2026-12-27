// Keeps a run alive: when the page is reloaded (a new version, a refresh, a closed tab) the run carries on where it was
const KEY='toronto-train-run';
export const pack=(S,sim,other)=>({v:1,at:Date.now(),line:S.line,dir:S.dir,from:sim.from??0,tod:S.tod,wx:S.wx,q:S.q,cam:S.cam,warp:S.warp,paused:S.paused,other:[other.s,other.v],
  sim:{...pick(sim,SIM),tr:pick(sim.tr,TR),lead:{...sim.lead},arr:sim.stops.map(s=>s.arr??null),sig:sim.sig.map(g=>g.passed?g.at||'G':0)}});
const SIM=['t','stopI','doors','doorsWant','dwell','score','log','departed','auto','results','speeding','fine','expo','rough','emgHold','byAuto'],TR=['s','v','notch','te','br','emg'];
const pick=(o,k)=>Object.fromEntries(k.map(n=>[n,o[n]]));
export function unpack(d,sim,other){const q=d.sim;Object.assign(sim,pick(q,SIM));Object.assign(sim.tr,q.tr);if(sim.lead)Object.assign(sim.lead,q.lead);q.arr.forEach((a,i)=>{if(a!==null&&sim.stops[i])sim.stops[i].arr=a});q.sig.forEach((a,i)=>{const g=sim.sig[i];if(g&&a){g.passed=true;g.at=a}});for(const g of sim.sig)if(g.s<sim.tr.s)g.passed=true;[other.s,other.v]=d.other;
  if(sim.emgHold||sim.tr.emg)sim.setEmergency(true);
  for(const r of sim.results)if(r.err===null)r.err=NaN}
export const good=d=>!!(d&&d.v===1&&(d.from===undefined||Number.isSafeInteger(d.from)&&d.from>=0)&&d.sim&&Number.isFinite(d.sim.tr?.s)&&Array.isArray(d.sim.sig));
export const store=d=>{try{d?localStorage.setItem(KEY,JSON.stringify(d)):localStorage.removeItem(KEY)}catch{}};
export const stored=()=>{try{const d=JSON.parse(localStorage.getItem(KEY));return good(d)&&Date.now()-d.at<12*3600e3?d:null}catch{return null}};
/** calls start(data) once with what the viewer page handed over from the version before, if anything */
export function boot(start){const h=self.claude?.hot;let on=false;const go=d=>{if(on)return;on=true;start(good(d)?d:null)};if(h?.ready){h.ready(go);setTimeout(go,2500)}else go(h?.data)}
export const handOver=f=>{try{self.claude?.hot?.snapshot(f)}catch{}};
