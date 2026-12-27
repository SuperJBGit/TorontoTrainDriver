import {sunShades} from '../sun_shade.js'
import {amb} from './light.js'
import * as T from 'three'
import {riderShape,outfitMaterial} from './riderShape.js'
import {rnd} from '../util.js'
import {stops,length,westX} from './service.js'
import {pitch,doors} from './rocket.js'
import {callAt,lineRoutes} from './traffic.js'

const coats=[0x35475a,0x302c35,0x495044,0xa54538,0x9a7551,0x232638,0x365c72,0x38373f,0x665371]
const skin=[0x925c3c,0xbb8054,0xe0a37a,0x75442b,0xe6bc99]
const clamp=x=>Math.max(0,Math.min(1,x))
const smooth=x=>x*x*(3-2*x)
// At most one station is close enough to see. The near lane leaves the
// tactile strip and column line free. On the far side skip the access bays.
export function layout(i,west,stop){
 if(stop)return lineLayout(stop)
 const list=[],random=rnd(440+i)
 for(const far of (i?[false,true]:[false])){
  const board=far===Boolean(west)&&i!==(west?0:4)
  for(let car=0;car<4;car++)for(const offset of doors){
   const ds=pitch*(1.5-car)+offset
   if(far&&Math.abs(offset)<6)continue
   const density=[.94,.63,.38,.56,.95][i]
   if(random()>density&&!(board&&(west?-ds:ds)>42))continue
   const side=i===0||far?1:-1
   const x=(far?-10.24:0)+side*(2.76+random()*.27)
   const s=stops[i].s+ds
   list.push({x,s,side,board,delay:random()*.27,h:.91+random()*.15,w:.88+random()*.24,
     coat:coats[Math.floor(random()*coats.length)],skin:skin[Math.floor(random()*skin.length)],angle:random()*.6-.3})
  }
 }
 // Keep separate doors for boarding and alighting. This also leaves enough
 // space for a three metre stopping error before the two streams align.
 const arrive=west?0:4
 const exits=rnd(1117+i)
 for(const far of (i?[false,true]:[false])){
  const player=i===0||far===Boolean(west)
  if(i===0||i===4){
   if(i!==arrive||!player)continue
   for(let j=list.length-1;j>=0;j--)if((list[j].x< -5)===far)list.splice(j,1)
  }
  for(let car=0;car<4;car++)for(const offset of doors){
   const s=stops[i].s+pitch*(1.5-car)+offset
   if(far&&Math.abs(offset)<6||list.some(p=>(p.x< -5)===far&&Math.abs(p.s-s)<1))continue
   if(i!==arrive&&exits()>.66&&list.some(p=>p.exit&&p.board===player))continue
   const side=i===0||far?1:-1
   list.push({exit:true,board:player,side,s,x:(far?-10.24:0)+side*(2.76+exits()*.27),
    delay:exits()*.26,h:.91+exits()*.15,w:.88+exits()*.24,coat:coats[Math.floor(exits()*coats.length)],
    skin:skin[Math.floor(exits()*skin.length)],angle:exits()*.6-.3})
  }
 }
 return list
}
// A train well off its marker has another door closer by. Everybody then uses
// the door that many places along, and walks three metres at most. Returns how
// far to walk, or nothing where the train has no such door.
function toDoor(doors,at,error){
 if(Math.abs(error)<=3.2)return error
 let n=0
 for(let j=1;j<doors.length;j++)if(Math.abs(doors[j]-at)<Math.abs(doors[n]-at))n=j
 const m=n-Math.round(error/((doors.at(-1)-doors[0])/(doors.length-1)))
 return m<0||m>=doors.length?null:doors[m]+error-doors[n]
}
const lineDoors=stops.map(st=>[0,1,2,3].flatMap(car=>doors.map(d=>st.s+pitch*(1.5-car)+d)).sort((a,b)=>a-b))
function alight(p,sim,index){
 if(!sim)return null
 const leg=sim.west?4-index:index
 const past=sim.i>leg
 if(past&&sim.errors[leg-1]==null)return null
 if(!past&&(sim.i!==leg||sim.phase==='run'||sim.phase==='missed'))return null
 const sign=sim.west?-1:1
 // Once the opposing train departs, its passengers stay on the platform.
 const error=toDoor(lineDoors[index],p.s,sim.phase==='gone'?0:past?sign*sim.errors[leg-1]:(sim.west?length-sim.t.s:sim.t.s)-stops[index].s-sign*2*pitch)
 if(error===null)return null
 const dt=past?3:sim.dwell-p.delay
 if(dt<.38)return null
 // Cross the sill after the doors part. Step back from the tactile strip
 // and turn onto the platform before a manual driver can close the doors.
 const walk=smooth(clamp((dt-.38)/1.98))
 const from=(sim.west?westX(p.s):0)+p.side*.76
 const travel=(p.x-from)*walk
 return {s:p.s+error,x:from+travel,y:1.129-.065*smooth(clamp((walk-.36)*4)),
   yaw:Math.PI+(p.angle+1.15)*smooth(clamp((walk-.73)/.27)),
   stride:.34*Math.sin(Math.abs(travel)*5)*Math.sin(Math.PI*walk),step:1-walk}
}

// Dwell is simulation time, so pause, time compression and restored games
// share the same poses. Align with the actual train before crossing the edge.
export function pose(p,sim,index,stop){
 if(stop)return linePose(p,sim,stop)
 if(p.exit)return alight(p,sim,index)
 const {x,s,side}=p
 const idle={x,s,y:1.064,stride:0,yaw:p.angle,step:0}
 if(!p.board||!sim)return idle
 const leg=sim.west?4-index:index
 if(sim.i>leg)return sim.errors[leg-1]===null||leg>0&&toDoor(lineDoors[index],s,(sim.west?-1:1)*sim.errors[leg-1])===null?idle:null
 if(sim.i!==leg||!['boarding','closing'].includes(sim.phase))return idle
 const dt=sim.dwell-p.delay
 const error=toDoor(lineDoors[index],s,(sim.west?length-sim.t.s:sim.t.s)-(stops[index].s+(sim.west?-1:1)*pitch*2))
 if(error===null)return idle
 const align=Math.min(1.62,.8+Math.abs(error)*.28)
 const a=smooth(clamp(dt/align)),b=smooth(clamp((dt-align)/(2.68-align)))
 const dest=(sim.west?westX(s):0)+side*.78
 const distance=Math.abs(error)*a+Math.abs(x-dest)*b
 const walk=Math.min(1,Math.max(0,dt)*5,Math.max(0,2.68-dt)*5)
 return {s:s+error*a,x:x+(dest-x)*b,y:1.064+.065*smooth(clamp((b-.37)*4)),
   stride:Math.sin(distance*5)*.37*walk,yaw:p.angle*(1-a)-side*Math.atan(error*2)*Math.sin(Math.PI*a),step:b}
}

// Lines made from data. A stop is travel stop i of one direction: distance s,
// platform side (1 right, -1 left), 'centre' or 'side', track separation gap,
// and the train calling there. Geometry follows lineScene.js: platform top
// 1.05, edge 1.68 from the track centre, a column every 12 m along the middle.
// A car with a platform of its own height and edge brings them as top and edge;
// coupled trams come as one car, cars: 1, their doors from the train's middle.
const rocketCar={pitch,doors}
export function stopInfo(data,routes,west,i,car=rocketCar){
 const stops=(routes??lineRoutes(data))[Number(west)].stops,st=stops[i],index=st.index
 const at=name=>data.stops.findIndex(q=>q.name===name),a=at('St. George'),b=at('Bloor-Yonge')
 return {i,index,west,widths:st.widths,flex:data.train==='FLEXITY'||data.train==='CITADIS'?st:null,s:st.s,side:st.side==='right'?1:-1,platform:st.platform,divided:st.divided,
   gap:st.gap??lineRoutes(data)[Number(west)].stops[i].gap,cars:car.cars??data.cars,car,
   // Service stops the nose this far past the middle of the platform.
   half:car.pitch*(car.cars??data.cars)/2,first:i===0,last:i===stops.length-1,
   downtown:a>=0&&b>=0&&index>=Math.min(a,b)&&index<=Math.max(a,b)}
}
// How many people wait for, and leave, each train. These are estimates, not
// ridership counts: [boarding yours, leaving yours, on the other platform
// face], the last split between boarding and leaving the other train.
const crowds={downtown:[28,14,18],other:[12,7,9],end:[16,16,0]}
function lineLayout(stop){
 const {side,platform,gap,cars,car,half,first,last}=stop,centre=platform==='centre'
 const edge=car.edge??1.68,width=centre?Math.max(1,Math.min(14,gap-2*edge)):car.edge?2.95:5.9
 // Rows run back from the yellow strip and stop short of the columns, so
 // walking along the platform to a door never crosses one. Each face of a
 // centre platform keeps to its own half. A narrow platform gets fewer.
 const [board,leave,across]=crowds[first||last?'end':stop.downtown?'downtown':'other']
 const list=[]
 function face(far,boarding,alighting){
  const limit=Math.min(edge+(car.edge&&!centre?width:(stop.widths?.[Number(far)]??width)/2)-.55,centre?gap/2-.3:9)
  const rows=[0,1,2].filter(r=>edge+.95+r*.62<=limit)
  const random=rnd(2003+stop.index*4+Number(Boolean(stop.west))*2+Number(far))
  const p=far?-side:side,track=far?(centre?side:-side)*gap:0
  // The other train faces the other way, so its doors are mirrored.
  const all=[]
  for(let c=0;c<cars;c++)for(const offset of car.doors)all.push(stop.s+(far?-1:1)*(half-car.pitch*(c+.5)+offset))
  for(let j=all.length-1;j>0;j--){const k=Math.floor(random()*(j+1));[all[j],all[k]]=[all[k],all[j]]}
  function person(door,k,row,exit){
   const d=edge+.87+row*.62+random()*.08
   // a car can say where its platforms have room (Line 6's end in ramps)
   if(car.stands&&!car.stands(stop.west,door+k*.45,track+p*d))return
   list.push({far,exit,side:p,track,door,k,row,x:track+p*d,s:door+k*.45,
     // Later rows leave a little later and stop nearer the sill, in file.
     end:-.32+row*.55,delay:row*.14+random()*.03,h:.91+random()*.15,w:.88+random()*.22,
     coat:coats[Math.floor(random()*coats.length)],skin:skin[Math.floor(random()*skin.length)],angle:random()*.6-.3})
  }
  // Separate doors for leaving and boarding.
  const out=rows.length?Math.ceil(alighting/2):0
  for(let n=0;n<out*2&&n<alighting;n++)person(all[n>>1],n%2?1:-1,0,true)
  const slots=[]
  for(const door of all.slice(out))for(const row of rows)for(const k of [-1,1])slots.push({door,k,row,key:row+random()*1.6})
  slots.sort((a,b)=>a.key-b.key)
  for(const q of slots.slice(0,boarding))person(q.door,q.k,q.row,false)
 }
 face(false,last?0:board,first?0:leave)
 // nobody shows behind Union's glass wall
 if(!first&&!last&&gap<18&&!stop.divided)face(true,across-Math.floor(across/3),Math.floor(across/3))
 return list
}
const along=new WeakMap()
function doorsAt(stop){
 if(!along.has(stop)){
  const list=[]
  for(let c=0;c<stop.cars;c++)for(const offset of stop.car.doors)list.push(stop.s+stop.half-stop.car.pitch*(c+.5)+offset)
  along.set(stop,list.sort((a,b)=>a-b))
 }
 return along.get(stop)
}
// Tram doors are unevenly spaced, and those off a short platform stay shut. Counting by
// average spacing sends queues through the wrong door. Match each queue
// to its closest open doorway within walking distance, resolving conflicts
// in favour of the nearer queue. Reuse the pairing throughout the stop.
const matches=new WeakMap()
function queueShift(stop,p,error){
 if(!stop.flex||p.far)return toDoor(doorsAt(stop),p.door,error)
 let saved=matches.get(stop)
 if(!saved||saved.error!==error){
  const mask=stop.flex.doorMask?.(stop.s+stop.half+error)??-1
  const offsets=stop.car.doors,assigned=new Map()
  // A small miss still leaves every queue within reach of its own door.
  const all=(1<<offsets.length)-1
  if(Math.abs(error)<=3.2&&(mask&all)===all)return error
  for(const q of offsets){
   let best,dist=3.2
   for(const [i,d] of offsets.entries()){
    if(!(mask&(1<<i)))continue
    const walk=Math.abs(d+error-q)
    if(walk<=dist){best=i;dist=walk}
   }
   if(best!==undefined&&(!assigned.has(best)||assigned.get(best).dist>dist)){
    assigned.set(best,{q,dist})
   }
  }
  const shifts=new Map()
  for(const [i,{q}] of assigned)shifts.set(stop.s+q,offsets[i]+error-q)
  saved={error,shifts}
  matches.set(stop,saved)
 }
 return saved.shifts.get(p.door)??null
}
// sim is the service of the train at this face: the player's, or otherSim().
function linePose(p,sim,stop){
 const {i}=stop,marker=stop.s+stop.half,inside=p.door+p.k*.3
 const idle={x:p.x,s:p.s,y:1.064,stride:0,yaw:p.angle,step:0}
 if(p.exit){
  if(!sim)return null
  const past=sim.i>i
  if(past&&sim.errors[i-1]==null)return null
  if(!past&&(sim.i!==i||sim.phase==='run'||sim.phase==='missed'))return null
  const dt=past?3:sim.dwell-p.delay
  if(dt<.38)return null
  const error=queueShift(stop,p,past?sim.errors[i-1]:sim.t.s-marker)
  if(error===null)return null
  const walk=smooth(clamp((dt-.38)/1.98)),from=p.track+p.side*.76,travel=(p.x-from)*walk
  return {s:inside+(p.s-inside)*walk+error,x:from+travel,
    y:1.129-.065*smooth(clamp((walk-.36)*4)),yaw:Math.PI+(p.angle+1.15)*smooth(clamp((walk-.73)/.27)),
    stride:.34*Math.sin(Math.abs(travel)*5)*Math.sin(Math.PI*walk),step:1-walk}
 }
 if(!sim)return idle
 if(sim.i>i)return i>0&&(sim.errors[i-1]===null||queueShift(stop,p,sim.errors[i-1])===null)?idle:null
 if(sim.i!==i||!['boarding','closing'].includes(sim.phase))return idle
 const dt=sim.dwell-p.delay,error=queueShift(stop,p,sim.t.s-marker)
 if(error===null)return idle
 const align=Math.min(1.62,.8+Math.abs(error)*.28)
 const a=smooth(clamp(dt/align)),b=smooth(clamp((dt-align)/(2.68-align)))
 const dest=p.track+p.side*p.end
 const distance=Math.abs(error)*a+Math.abs(p.x-dest)*b
 const walk=Math.min(1,Math.max(0,dt)*5,Math.max(0,2.68-dt)*5)
 return {s:p.s+error*a+(inside-p.s)*b,x:p.x+(dest-p.x)*b,y:1.064+.065*smooth(clamp((b-.37)*4)),
   stride:Math.sin(distance*5)*.37*walk,yaw:p.angle*(1-a)-p.side*Math.atan(error*2)*Math.sin(Math.PI*a),step:b}
}
// The other train's call at this station, in the form linePose reads. After
// it leaves, its boarders are gone for a minute before others arrive.
export function otherSim(call,stop){
 const gone=call?.phase==='gone'&&call.dwell<60
 const phase=!call||call.phase==='gone'&&!gone?'run':call.phase
 return {i:gone?stop.i+1:stop.i,phase,dwell:call?.dwell??0,t:{s:stop.s+stop.half},errors:{[stop.i-1]:0}}
}

/** The figures: begin, one for each person, end. Five draws, one more with umbrellas. */
export function figures(scene,signal,most,name,rain=false,weather=rain?1:0){
 const material=outfitMaterial(amb)
 const shadowMat=new T.MeshBasicMaterial({color:0x16141b,transparent:true,opacity:.36,depthWrite:false})
 const meshes=[]
 function batch(g,mat=material,max=most){
  const m=new T.InstancedMesh(g,mat,max)
  m.frustumCulled=false;m.name=name;scene.add(m);meshes.push(m)
  if(mat===material)m.setColorAt(0,new T.Color(1,1,1))   // tinted from the start: the first coloured coat would need another shader
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  return m
 }
 function group(part,n=most){
  const g=riderShape(part)
  g.setAttribute('outfit',new T.InstancedBufferAttribute(new Float32Array(4*n),4).setUsage(T.DynamicDrawUsage))
  return batch(g,material,n)
 }
 const torso=group('torso'),far=group('far'),arm=group('arm',most*2),leg=group('leg',most*2)
 // Keep the simulated wardrobe and random stream unchanged. Brighten
 // some coats in the renderer to separate people on darker platforms.
 const bright=[0xc79760,0x487790,0xb8aca1,0x905875,0xc56842,0x849c94]
 const trousers=[0x444657,0x384962,0x373433,0x655c50,0x25282e]
 const skinTint=new T.Color()
 let sample=0
 const shadow=batch(new T.CircleGeometry(1,12).rotateX(-Math.PI/2),shadowMat)
 const suns=scene.userData?.shade?sunShades(scene,most,.03,scene.userData.shade.fixed):null   // in the sun a long shadow as well as the soft round one
 signal.addEventListener('abort',()=>{
  suns?.dispose()
  for(const m of meshes){scene.remove(m);m.geometry.dispose();m.dispose()}
  material.dispose();shadowMat.dispose()
 },{once:true})
 const obj=new T.Object3D(),part=new T.Object3D(),color=new T.Color()
 function put(m,x,y,z,w,h,d,tilt,tint){
  part.position.set(x,y,z);part.scale.set(w,h,d);part.rotation.x=tilt;part.updateMatrix()
  part.matrix.premultiply(obj.matrix)
  if(tint!==undefined)m.setColorAt(m.count,color.set(tint))
  if(m.material===material)m.geometry.attributes.outfit.setXYZW(m.count,skinTint.r,skinTint.g,skinTint.b,weather+sample)
  m.setMatrixAt(m.count++,part.matrix)
 }
 const cover=rain?batch(new T.ConeGeometry(.52,.24,8,1,true).toNonIndexed(),new T.MeshBasicMaterial({side:T.DoubleSide,color:0xffffff})):null
 if(cover)cover.material.color=amb
 signal.addEventListener('abort',()=>cover?.material.dispose(),{once:true})
 return {meshes,
  begin(){suns?.start();for(const m of meshes)m.count=0},
  // the same person is dressed the same every time
  dress(id){
   const r=rnd(9001+id*77);r()
   return {h:.91+r()*.15,w:.88+r()*.24,coat:coats[Math.floor(r()*coats.length)],skin:skin[Math.floor(r()*skin.length)],angle:r()*.6-.3,cover:r()<.7?coats[Math.floor(r()*coats.length)]:undefined}
  },
  one(p,at,turn,stride,shade=true,near=true){
   sample=(p.h*71+p.w*53)%1
   skinTint.set(p.skin)
   const coat=sample<.45?bright[Math.floor(sample*37)%bright.length]:p.coat
   obj.position.set(...at);obj.rotation.y=turn
   obj.scale.set(p.w,p.h,p.w);obj.updateMatrix()
   put(near?torso:far,0,0,0,1,1,1,0,coat)
   const pants=trousers[Math.floor(sample*17)%trousers.length]
   for(const k of [-1,1]){
    put(leg,.103*k,.845,0,1,1,1,k*stride,pants)
    if(near)put(arm,.211*k,1.362,0,1,1,1,-k*stride*.7+p.angle*.36,coat)
   }
   if(shade){put(shadow,0,.022,0,.35,1,.29,0);suns?.add(obj.matrix,.21,.13,1.72)}
   if(cover&&p.cover!==undefined)put(cover,.12,2.02,.08,1,1,1,0,p.cover)
  },
  end(){suns?.done();for(const m of meshes)if(m.count){
   m.instanceMatrix.needsUpdate=true
   if(m.instanceColor)m.instanceColor.needsUpdate=true
   if(m.geometry.attributes.outfit)m.geometry.attributes.outfit.needsUpdate=true
  }}
 }
}

export function riders(scene,pos,signal,data=null,routes=null,car=rocketCar,eye=null){
 const people_=figures(scene,signal,data?60:32,data?'Line riders':'Line 4 riders',false,data?.sky?.wx??0),{meshes}=people_
 let key='',people=[],last=''
 const rise=(car.top??1.05)-1.05
 // The platform camera can be far ahead of the cab. Reclassify in
 // three-metre steps so stationary crowds need no per-frame rebuild.
 function draw(p,q,nose){
  const y=q.y+rise,a=pos(q.x,y,q.s),b=pos(q.x-p.side,y,q.s)
  const near=eye?(a[0]-eye.x)**2+(a[2]-eye.z)**2<625:Math.abs(q.s-nose)<25
  people_.one(p,a,Math.atan2(b[0]-a[0],b[2]-a[2])+q.yaw,q.stride,q.step<.34,near)
 }
 // For data, nose and west are those of the player's own direction.
 function line(nose,west,sim){
  const list=(routes??lineRoutes(data))[Number(west)].stops
  let i=0
  for(let j=1;j<list.length;j++)if(Math.abs(list[j].s-nose)<Math.abs(list[i].s-nose))i=j
  const near=Math.abs(list[i].s-nose)<280
  for(const m of meshes)m.visible=near
  if(!near)return
  if(key!==i+':'+west){
   const stop=stopInfo(data,routes,west,i,car)
   key=i+':'+west;people=layout(i,west,stop);people.stop=stop;last=''
  }
  const {stop}=people
  const farIndex=list.length-1-i
  // Boarding on Finch follows the real opposite service, including red
  // light delays. The subway continues to use its fixed-headway replay.
  const call=sim?.meet?sim.meet.callAt(farIndex):
   sim&&!data.crossings?callAt(sim.time,!west,data,farIndex):null
  const other=sim&&people.some(p=>p.far)?otherSim(call,stop):null
  const state=[Math.floor((eye?.x??0)/3),Math.floor((eye?.z??nose)/3),sim?.i,sim?.phase,Math.min(3.2,sim?.dwell??0),sim?.phase==='boarding'?sim.t.s:0,other?.i,other?.phase,Math.min(3.2,other?.dwell??0)].join('/')
  if(last===state)return
  last=state
  people_.begin()
  for(const p of people){
   const q=pose(p,p.far?other:sim,i,stop)
   if(q)draw(p,q,nose)
  }
  people_.end()
 }
 if(data)return line
 return (nose,west,sim,other)=>{
  const i=stops.findIndex(st=>Math.abs(st.s-nose)<280)
  for(const m of meshes)m.visible=i>=0
  if(i<0)return
  const state=[Math.floor((eye?.x??0)/3),Math.floor((eye?.z??nose)/3),i,west,other?.phase,other?.phase==='boarding'?other.dwell:0,sim?.i,sim?.phase,Math.min(3,sim?.dwell??0),sim?.phase==='boarding'?sim.t.s:0].join('/')
  if(last===state)return
  last=state
  if(key!==i+':'+west){key=i+':'+west;people=layout(i,west)}
  people_.begin()
  for(const p of people){
   // People across the island follow the other consist, even on resume.
   if(!p.board&&(p.exit?!other:other?.phase==='gone'))continue
   const q=!p.board&&other?pose({...p,board:true},other,i):pose(p,sim,i)
   if(!q)continue
   draw(p,q,nose)
  }
  people_.end()
 }
}
