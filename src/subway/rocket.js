import {platformEye} from './platformEye.js'
import {amb,dark as night} from './light.js'
import * as T1 from './t1.js'
import {sheen,outsideFirst} from './sheen.js'
import * as T from 'three'
import {MB} from '../util.js'
import {length,westX,stops} from './service.js'

// Local +Z is the driving end, +X is the passenger's left.
// The 23.19 m car pitch, door width and overall dimensions use the Rocket
// specifications. Panel layout, colours, lights and cab details are estimates.
export const pitch=23.19
const colour=n=>new T.Color(n).toArray()
const steel=colour(0xb3b1ab),highlight=colour(0xe5e3dd),black=colour(0x171b20),glass=colour(0x273843),rubber=colour(0x222427),dark=colour(0x515764),cream=colour(0xfff0c7),red=colour(0xb32131),amber=colour(0xffb644)
export const doors=[-7.92,-2.64,2.64,7.92]
function mesh(m,mat){return new T.Mesh(m.geo(),mat)}
function body(cab,material,tail=false){
 const m=new MB()
 const box=(...args)=>m.box(...args)
 const strip=(x,y,w,h,front,col)=>box(x,y,(front-11.25)/2,w,h,front+11.25,col)
 strip(0,.83,2.76,.32,cab?10.9:11.25,dark)
 strip(0,1.045,3.06,.114,cab?10.92:11.25,steel)
 strip(0,3.315,3.02,.23,cab?10.32:11.25,steel)
 strip(0,3.514,2.71,.197,cab?9.95:10.96,dark)
 for(const x of [-1,1]){
  strip(x*1.48,3.2,.135,.325,cab?10.42:11.22,steel)
  strip(x*1.543,3.31,.038,.12,cab?10.31:11.22,highlight)
  strip(x*1.5,.991,.103,.15,cab?10.56:11.24,highlight)
  strip(x*.94,3.185,.16,.039,cab?10.26:11,cream)
  for(let j=0;j<=4;j++){
   const a=j===0?-11.25:doors[j-1]+.75
   const b=j===4?(cab?10.56:11.25):doors[j]-.75
   const z=(a+b)/2,l=b-a
   box(x*1.493,2.079,z,.109,2.11,l,steel)
   box(x*1.552,1.677,z,.009,.043,l,dark)
   box(x*1.55,2.427,z,.055,1.025,l*.677,black)
   box(x*1.58,2.427,z,.008,.911,l*.677-.11,glass)
   box(x*1.59,2.746,z,.007,.069,l*.677-.15,colour(0x566572))
   box(x*1.213,1.49,z,.41,.139,l*.85,red)
   box(x*1.39,1.745,z,.094,.48,l*.85,red)
   if(j<4){
    box(x*1.489,2.1,b,.113,2.08,.055,dark)
    box(x*1.039,2.14,b,.045,2.025,.045,amber)
    box(x*1.484,1.11,b+.75,.15,.045,1.52,amber)
    box(x*1.558,3.076,b+.75,.044,.055,.19,amber)
   }
  }
 }
 box(0,2.215,-11.34,2.75,2.42,.43,rubber)
 if(!cab)box(0,2.215,11.34,2.75,2.42,.43,rubber)
 else{
  box(0,2.1,10.5,3.02,2.02,.17,dark)
  const rows=[[.86,1.27,11.33],[1.15,1.46,11.54],[1.61,1.49,11.56],[1.76,1.49,11.54],[2.91,1.432,11.075],[3.236,1.34,10.88],[3.412,1.15,10.6]]
  for(let j=0;j<rows.length-1;j++){
   const v=(k,a)=>[rows[k][1]*a,rows[k][0],rows[k][2]-.235*a*a]
   const cuts=[-1,-.89,-.078,.078,.89,1]
   for(let r=0;r<5;r++){
    const a=cuts[r],b=cuts[r+1]
    m.quad(v(j,a),v(j,b),v(j+1,b),v(j+1,a),j===3?(r===1||r===3?glass:black):j>=4?black:j===0?dark:steel)
   }
   for(const a of [-1,1]){
    const w=k=>[a*1.526,rows[k][0],10.48]
    m.quad(w(j),v(j,a),v(j+1,a),w(j+1),j===3?black:steel)
   }
  }
  box(0,.65,11.32,1.96,.36,.25,black)
  box(0,.55,11.47,.54,.22,.23,dark)
  box(0,1.36,11.56,.63,.16,.033,red)
  box(0,1.36,11.586,.41,.04,.025,highlight)
  for(const x of [-1,1]){
   box(x*1.08,1.355,11.47,.43,.24,.093,black)
   box(x*1.08,1.355,11.525,.294,.128,.05,tail?dark:cream)
   // Red upper marker lenses at the trailing end. Lamp intensity is illustrative.
   box(x*1.04,3.02,11.02,.165,.113,.11,tail?colour(0xff3128):colour(0x571b19))
   if(tail)box(x*1.04,3.02,11.08,.097,.058,.012,colour(0xff8970))
   m.quad([x*.34,1.81,11.535],[x*.37,1.81,11.535],[x*1.12,2.63,11.12],[x*1.09,2.63,11.12],black)
  }
 }
 return mesh(m,material)
}
function panels(side,dir,mat,positions=doors){
 const m=new MB()
 for(const z of positions){
  const c=z+dir*.375
  m.box(side*1.507,2.07,c,.066,2.013,.735,steel)
  m.box(side*1.551,2.454,c,.038,.906,.53,rubber)
  m.box(side*1.576,2.45,c,.013,.803,.452,glass)
  m.box(side*1.587,2.14,c,.009,.056,.454,amber)
  m.box(side*1.559,2.08,c-dir*.352,.055,1.991,.03,black)
 }
 return mesh(m,mat)
}
function indicator(older){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=80
 const ctx=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 const panel=new T.Mesh(new T.PlaneGeometry(older ? .958 : 1.61,.252),new T.MeshBasicMaterial({map}))
 if(older)panel.position.set(0,3.319,11.22)
 else{panel.position.set(0,3.072,11.05);panel.rotation.x=-.38}
 let last
 return {panel,set(name){
  if(name===last)return
  last=name;ctx.fillStyle=older?'#6e1623':'#101111';ctx.fillRect(0,0,512,80)
  ctx.fillStyle=older?'#fff9e6':'#ffbd52';ctx.font='bold 53px monospace';ctx.textAlign='center';ctx.fillText(name,256,59,495);map.needsUpdate=true
 }}
}
// Station floors in world.js and lineScene.js are built in 4 m
// slices centred strictly within 76 m of the stop. Keep the entire
// opening (including a small margin) inside the first and last slice.
function platformMask(station,centre,forward,positions){
 const lo=4*Math.floor((station-76)/4)+2
 const hi=4*Math.ceil((station+76)/4)-2
 let mask=0
 for(let j=0;j<positions.length;j++){
  const s=centre+forward*positions[j]
  if(s>=lo+.8&&s<=hi-.8)mask|=1<<j
 }
 return mask
}

// The data routes measure both directions from their respective origins.
// Line 4 uses one eastbound coordinate system for both platforms.
export function availableDoors(sim){
 const data=sim.line
 if(data&&data.id!=='1'&&data.id!=='2')return ''
 const reverse=!data&&sim.west,dir=reverse?-1:1
 const station=data?sim.next.s:stops[reverse?stops.length-1-sim.i:sim.i].s
 const nose=reverse?length-sim.t.s:sim.t.s
 const older=data?.train==='T1',spacing=older?T1.pitch:pitch,positions=older?T1.doors:doors
 let n=0
 for(let i=0;i<sim.cars;i++){
  const mask=platformMask(station,nose-dir*(i+.5)*spacing,dir,positions)
  for(let bits=mask;bits;bits&=bits-1)n++
 }
 const total=sim.cars*positions.length
 return n===total?'':n+'/'+total
}

// The bogies turn below the fixed car body. Preserve the existing wheelbase
// and pivot distances. Bearing caps and side frame dimensions are estimates.
function bogies(count,older,mat,pos){
 const pivot=older?T1.bogiePivot:8.26,axle=older?T1.halfWheelbase:1.04
 const m=new MB()
 for(const side of [-1,1]){
  m.box(side*1.01,.485,0,.24,.31,older?3.18:3.04,black)
  for(const z of [-axle,axle]){
   m.box(side*1.115,.417,z,.14,.24,.33,dark)
   m.box(side*1.185,.417,z,.025,.135,.17,steel)
   const x=side*.7845
   const p=(j,h)=>[x+h,.38+.35*Math.cos(j*Math.PI/8),z+.35*Math.sin(j*Math.PI/8)]
   for(let n=0;n<16;n++)m.quad(p(n,-.08),p(n+1,-.08),p(n+1,.08),p(n,.08),dark)
   // Seven quads fill each sixteen-sided wheel face.
   for(const h of [-.08,.08])for(let j=1;j<15;j+=2)
    m.quad(p(0,h),p(j,h),p(j+1,h),p(j+2,h),black)
  }
 }
 for(const z of [-axle,axle])m.box(0,.38,z,1.99,.14,.14,black)
 m.box(0,.544,0,2.1,.26,.57,dark)
 const mesh=new T.InstancedMesh(m.geo(),mat,2*count)
 mesh.name='Subway bogies'
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 // Cache the ends of the four-metre rail pieces, separately for each axle.
 const points=Array.from({length:4*count},()=>({a:new T.Vector3(),b:new T.Vector3()}))
 function at(out,i,s,west,route){
  const k=4*Math.floor((s+2)/4)-2,p=points[i]
  if(p.k!==k||p.west!==west||p.route!==route){
   p.k=k;p.west=west;p.route=route
   p.a.fromArray(pos(west?westX(k):0,0,k))
   p.b.fromArray(pos(west?westX(k+4):0,0,k+4))
  }
  out.lerpVectors(p.a,p.b,(s-k)/4)
 }
 const a=new T.Vector3(),b=new T.Vector3(),mid=new T.Vector3(),up=new T.Vector3(0,1,0),matrix=new T.Matrix4()
 function place(i,s,west,route){
  for(let j=0;j<2;j++){
   const index=i*2+j,z=s+(j?pivot:-pivot)
   at(a,index*2,z-axle,west,route)
   at(b,index*2+1,z+axle,west,route)
   matrix.lookAt(b,a,up).setPosition(mid.lerpVectors(a,b,.5))
   mesh.setMatrixAt(index,matrix)
  }
 }
 return {mesh,place}
}
export function rocket(scene,pos,signal,data=null){
 const count=data?.cars??4,older=data?.train==='T1'
 const shell=older?T1.body:body,leaf=older?T1.panels:panels
 const spacing=older?T1.pitch:pitch,positions=older?T1.doors:doors
 const train=new T.Group();scene.add(train);train.visible=false
 const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 mat.onBeforeCompile=shader=>{
  shader.uniforms.uAmb={value:amb};shader.uniforms.uDark=night
  shader.vertexShader='varying vec3 vPos;varying vec3 vNorm;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vPos=position;vNorm=normal;')
  shader.fragmentShader='uniform vec3 uAmb;uniform float uDark;varying vec3 vPos;varying vec3 vNorm;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  vec3 paint=diffuseColor.rgb;
  float ribbon=pow(max(0.,cos(vPos.y*5.9+vPos.z*.081)),12.);
  float level=.35+.55*smoothstep(.5,3.15,vPos.y);
  diffuseColor.rgb*=level*(.94+.06*cos(vPos.z*1.2));
  diffuseColor.rgb+=vec3(.098,.099,.092)*ribbon*abs(vNorm.x);
  // outdoors: the light of the day, and at night the side windows (the glass colours here and in t1.js) shine
  diffuseColor.rgb*=uAmb;
  if(paint.b>paint.r*1.7&&paint.b>.045&&paint.b<.1&&abs(vNorm.x)>.6)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.55,.40)*(.55+.45*smoothstep(2.,2.8,vPos.y)),uDark*.85);
  `)
  // glass, the black round it and the steel sides, told apart by their paint
  sheen(shader,scene,{pos:'vPos',norm:'vNorm',floor:1.05,from:1.68,kinds:`if(paint.b>paint.r*1.5&&hi>.045&&hi<.1)gloss=1.-.6*uDark;else if(hi<.02)gloss=.4;else if(lo>.15&&hi<.82&&hi-lo<.12)steel=1.;`})
 }
 const shells=[shell(true,mat),shell(false,mat),shell(true,mat,true)]
 for(const s of shells)outsideFirst(s)
 const leaves=[]
 for(const x of [-1,1])for(const z of [-1,1])leaves.push([x,z,leaf(x,z,mat)])
 // Usually all four doors on one side travel together. Only the
 // straddling car needs separate geometry for stationary door leaves.
 const parts=new Map(),all=(1<<positions.length)-1
 function subset(j,mask){
  const key=(all+1)*j+mask
  if(!parts.has(key)){
   const [x,z]=leaves[j]
   parts.set(key,leaf(x,z,mat,positions.filter((_,n)=>mask&(1<<n))).geometry)
  }
  return parts.get(key)
 }
 const trucks=bogies(count,older,mat,pos)
 trucks.mesh.visible=false;scene.add(trucks.mesh)
 const cars=[],ends=[]
 for(let i=0;i<count;i++){
  const g=new T.Group(),cab=i===0||i===count-1
  train.add(g);cars.push(g)
  g.add(shells[i===count-1?2:cab?0:1].clone())
  for(const [,,panel] of leaves)g.add(panel.clone())
  if(cab){const destination=indicator(older);g.add(destination.panel);ends.push(destination)}
 }
 signal.addEventListener('abort',()=>{
  const geometries=new Set([...parts.values(),...leaves.map(a=>a[2].geometry)])
  train.traverse(m=>{
   if(!m.isMesh)return
   geometries.add(m.geometry)
   if(m.material!==mat){m.material.map?.dispose();m.material.dispose()}
  })
  scene.remove(trucks.mesh);trucks.mesh.geometry.dispose();trucks.mesh.dispose()
  mat.dispose()
  for(const geo of geometries)geo.dispose()
 },{once:true})
 const viewpoint=platformEye()
 return (camera,t,west,active,opening,offset,oppositeIndex,route)=>{
  train.visible=trucks.mesh.visible=false
  if(!active){viewpoint();return false}
  const direction=west?-1:1
  const nose=west?length-t.s:t.s
  // Even at the last permitted stop, the rear cars are still boarding.
  const station=(route?.stops??stops)[oppositeIndex]??(route?.stops??stops).find(st=>(nose-st.s)*direction>=-100&&(nose-st.s)*direction<spacing*count/2+80)
  if(!station){viewpoint();return false}
  const track=z=>west?westX(z):0
  const side=route?(station.side==='right'?1:-1):station.s===0?1:west?1:-1
  train.visible=trucks.mesh.visible=true
  for(let i=0;i<count;i++){
   const car=cars[i],s=nose-direction*spacing*(i+.5),front=s+direction*8,back=s-direction*8
   const a=pos(track(front),0,front),b=pos(track(back),0,back)
   trucks.place(i,s,west,route)
   car.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2)
   car.lookAt(...(i===count-1?b:a))
   const facing=i===count-1?-1:1
   const mask=opening?platformMask(station.s,s,direction*facing,positions):0
   for(let j=0;j<leaves.length;j++){
    const [x,z,whole]=leaves[j],moving=car.children[j+1]
    const open=mask&&facing*x===-side*direction?opening:0
    const split=open>0&&mask!==all
    moving.geometry=split?subset(j,mask):whole.geometry
    if(split){
     const closed=subset(j,all^mask)
     if(!moving.fixed){
      moving.fixed=new T.Mesh(closed,mat)
      car.add(moving.fixed)
     }else moving.fixed.geometry=closed
    }
    if(moving.fixed)moving.fixed.visible=split
    moving.position.set(-x*.17*Math.min(1,open*7),0,z*(older ? .772 : .755)*open)
   }
  }
  trucks.mesh.instanceMatrix.needsUpdate=true
  trucks.mesh.computeBoundingSphere()
  for(const end of ends)end.set(route?route.stops.at(-1).name.toUpperCase():west?'SHEPPARD-YONGE':'DON MILLS')
  if(oppositeIndex!==undefined)return true
  // Keep the eye inside the shortest possible platform slice. At 76 m
  // the end wall or the first tunnel ring could obscure the train.
  const usual=data?73.2:53
  const close=viewpoint(station,(nose-station.s)*direction,usual,t.v,opening)
  const eye=station.s+direction*(close?.eye??usual)
  const aim=Math.min((nose-station.s)*direction-2,data?data.cars*spacing/2-3:43)
  const target=station.s+direction*(close?.aim??aim)
  const inset=route&&station.platform==='centre'?Math.min(3.04,station.gap/2-.85):3.04
  camera.position.set(...pos(track(eye)+side*(close?Math.min(inset,2.34):inset),close?3.18:2.63,eye))
  camera.lookAt(...pos(track(target)+side*(data ? -.54 : .5),1.96,target))
  camera.rotateY(offset)
  return true
 }
}
