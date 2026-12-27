import {Service,length} from './service.js'
import {valid} from './sky.js'
const storageKey=data=>data?'toronto-train-subway-'+data.id+'-v1':'toronto-train-sheppard-v1'
const train=['s','v','notch','te','br','a']
export function read(data=null){
 const key=storageKey(data),last=data?data.stops.length-1:4
 try{
  const d=JSON.parse(localStorage.getItem(key))
  if(!d||d.version!==1||Date.now()-d.at>43200000||!Number.isFinite(d.at)||typeof d.west!=='boolean'||typeof d.auto!=='boolean')return
  const from=d.from??0
  if(!Number.isInteger(from)||from<0||from>=last)return
  if(!['closing','boarding','run'].includes(d.phase)||!Number.isInteger(d.i)||d.i<from||d.i>last||(d.i===from&&d.phase==='run')||(d.i===last&&d.phase!=='run'))return
  if(!train.every(k=>Number.isFinite(d.t[k]))||d.t.s<0||d.t.s>(data?data.stops[d.west?0:last].s[Number(d.west)]:length)+400||d.t.v<0||d.t.v>40||Math.abs(d.t.notch)>8)return
  if(!Number.isFinite(d.wait)||!Number.isFinite(d.time)||!Array.isArray(d.errors)||!d.errors.every(e=>e===null||Number.isFinite(e)))return
  const s=new Service(d.west,data,true,from);s.emergency=!!d.emergency
  for(const k of ['auto','phase','i','time','errors'])s[k]=d[k]
  if(d.errors.length+from!==(d.phase==='run'?d.i-1:d.i))return
  s.assisted=d.assisted??d.errors.map(()=>false)
  if(!Array.isArray(s.assisted)||s.assisted.length!==d.errors.length||!s.assisted.every(a=>typeof a==='boolean'))return
  s.byAuto=!!d.byAuto;s.fine=d.fine??0
  if(!Number.isFinite(s.fine)||s.fine<0)return
  // Old signal-line saves combined speeding and red signals in one total.
  // Preserve those points without guessing the cause. Other lines only had speeding.
  s.redCount=d.redCount??0
  s.earlierFine=d.earlierFine??(s.lights&&d.redCount===undefined?Math.floor(s.fine):0)
  if(![s.redCount,s.earlierFine].every(n=>Number.isSafeInteger(n)&&n>=0)||
     s.redCount*25+s.earlierFine>s.fine)return
  if(d.errors.at(-1)===null&&Number.isFinite(d.noticeUntil))s.noticeUntil=Math.min(d.noticeUntil,s.time+6)
  // Older saves didn't track running time. Preserve their full pace credit.
  s.running=d.running??0;s.runs=d.runs??d.errors.map(()=>0)
  if(!Array.isArray(s.runs)||s.runs.length!==s.errors.length||![...s.runs,s.running].every(n=>Number.isFinite(n)&&n>=0))return
  // Only completed legs are stored. JSON turns empty slots into missed stops.
  if(from)for(const k of ['errors','runs','assisted'])s[k]=new Array(from).concat(s[k])
  s.dwell=Number.isFinite(d.dwell)?Math.max(0,d.dwell):0
  s.closing=d.phase==='closing'?Math.min(1.7,Math.max(0,d.wait)):0
  if(valid(d.sky))s.sky=d.sky
  for(const k of train)s.t[k]=d.t[k]
  // Older controllers accepted power and autopilot during emergency braking.
  if(s.emergency)s.setEmergency(true)
  s.meet?.restore(d.meet)
  s.lights?.restore(d.lights,s.time,s.t.s,s.t.v,s.t.k.len)
  return s
 }catch{}
}
export function save(s,data=s?.line){
 const key=storageKey(data)
 try{
  if(!s||s.phase==='done'||s.phase==='missed'){localStorage.removeItem(key);return}
  const {west,auto,phase,i,wait,time,errors,from}=s
  localStorage.setItem(key,JSON.stringify({version:1,at:Date.now(),sky:data?.sky,lights:s.lights?.snapshot(),meet:s.meet?.snapshot(),emergency:s.emergency,assisted:s.assisted.slice(from),byAuto:s.byAuto,fine:s.fine,redCount:s.redCount,earlierFine:s.earlierFine,noticeUntil:s.noticeUntil,runs:s.runs.slice(from),running:s.running,dwell:s.dwell,west,auto,phase,i,wait,time,from,errors:errors.slice(from),
   t:Object.fromEntries(train.map(k=>[k,s.t[k]]))}))
 }catch{}
}
