import{sunShades}from'../sun_shade.js'
import {vehicleShape,models,modelIndex,paintPanels,palette,closeRange} from '../vehicle.js'
import {MB} from '../util.js'
import {busShape,busFar} from '../bus_shape.js'

// Metres along track zero, independent of the driver's direction. Simulate
// the entire avenue so the camera never seeds a queue in the driver's view.
// Speeds, headways and traffic mix are illustrative.
const lengths=[4.5,8.2,11.8],gap=2.5
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
const lerp=(a,b,t)=>a+(b-a)*t
function bracket(w,s){
 let lo=0,hi=w.rows.length-1
 while(hi-lo>1){
  const mid=(lo+hi)>>1
  if(w.rows[mid].s<=s)lo=mid
  else hi=mid
 }
 return lo
}
export function lanePoint(w,lane,s){
 const i=bracket(w,s),a=w.rows[i],b=w.rows[i+1],t=clamp((s-a.s)/(b.s-a.s),0,1)
 const p=a.side[lane.k],q=b.side[lane.k]
 const x=lerp(p.a,q.a,t)+lane.offset
 return w.at(s,lane.dir*x,lerp(a.road,b.road,t)+.025)
}

// Use through streets only. Trace the actual mapped approach on each side
// from the kerb outwards. Skip broken or badly skewed road connections.
function sidePath(w,c,k){
 const m=c.mouth[k],dir=k?1:-1
 if(!m||m.b-m.a<6||!w.rowAt((m.a+m.b)/2).side[k].way)return null
 const centre=(m.a+m.b)/2
 const start=Math.ceil(w.rowAt(centre).side[k].b)+1
 let best=null,score=Infinity
 for(const road of w.roads){
  if(road.bridge||road.kind==='motorway_link'||road.w<6)continue
  const a=[]
  for(let i=1;i<road.p.length;i++){
   const p=road.p[i-1],q=road.p[i]
   if(p.beyond||q.beyond||Math.abs(p.s-centre)>48)continue
   const x=p.off*dir,y=q.off*dir
   if(Math.abs(y-x)<.1)continue
   for(let n=Math.max(start,Math.ceil(Math.min(x,y)));n<=Math.min(46,Math.max(x,y));n++){
    a[n]=lerp(p.s,q.s,(n-x)/(y-x))
   }
  }
  if(a[start]===undefined||Math.abs(a[start]-centre)>Math.min(8,(m.b-m.a)/2))continue
  let n=start
  while(n<46&&Math.abs(a[n+1]-a[n])<1.2)n++
  if(n<start+18)continue
  const cost=Math.abs(a[start]-centre)-.1*n
  if(cost<score){score=cost;best={a,start,n}}
 }
 return best
}
function across(w,c){
 if(c.foot||!c.signal)return null
 const left=sidePath(w,c,0),right=sidePath(w,c,1)
 if(!left||!right)return null
 const low=-left.start,high=right.start
 const points=[]
 for(let x=-left.n;x<=right.n;x++){
  const s=x<low?left.a[-x]:x>high?right.a[x]:lerp(left.a[left.start],right.a[right.start],(x-low)/(high-low))
  if(x>=low&&x<=high&&(s<c.a+1.2||s>c.b-1.2))return null
  const row=w.rowAt(s),outside=x<low||x>high
  points.push(w.at(s,x,(outside?w.H(row,x):row.road)+.04))
 }
 return {i:c.i,s:(c.a+c.b)/2,points,low,high,from:-left.n,to:right.n,x:-left.n,v:6,dir:1}
}
export function crossPoint(path,x){
 const q=clamp(x-path.from,0,path.points.length-1),i=Math.min(Math.floor(q),path.points.length-2)
 const a=path.points[i],b=path.points[i+1]
 return [lerp(a[0],b[0],q-i),lerp(a[1],b[1],q-i),lerp(a[2],b[2],q-i)]
}
// The two carriageways can end independently. A gap in the 4 m mesh
// also breaks a lane, even if both rows at the portal have pavement.
function stretches({rows,outside},k){
 const runs=[]
 let start=null,end=null
 function finish(){
  // Room for a bus at either end, fades and one full headway.
  if(start!==null&&end-start>=140)runs.push([start+10,end-10])
  start=null
 }
 for(const r of rows){
  // Interpolated widths can extend past the rendered pavement. Above
  // Don Valley the track is covered but the surface road continues.
  if(!r.side[k].way||outside&&!outside(r.s)){finish();continue}
  if(start!==null&&r.s-end>5)finish()
  start??=r.s
  end=r.s
 }
 finish()
 return runs
}
export function avenueTraffic(w){
 const lanes=[],paths=w.crossings.map(c=>across(w,c)).filter(Boolean)
 let seq=0
 function add(lane,s,v){
  const id=++seq,type=id%23===0?2:id%11===0?1:0
  lane.cars.push({id,type,half:lengths[type]/2,s,v,cruise:lane.speed*(.93+(id*13%17)*.008),next:0})
 }
 for(const k of [0,1])for(const [start,end] of stretches(w,k))for(let n=0;n<2;n++){
  const dir=k?1:-1
  const lane={dir,k,offset:1.65+n*3.3,speed:n?11:13,cars:[],
   from:dir>0?start:end,to:dir>0?end:start}
  lane.stops=w.crossings.filter(c=>c.signal&&c.a>start&&c.b<end).map(c=>({i:c.i,
   at:dir>0?c.a-1.2:c.b+1.2,exit:dir>0?c.b:c.a})).sort((a,b)=>dir*(a.at-b.at))
  for(let s=lane.to-dir*(30+41*n);dir*(s-lane.from)>0;s-=dir*(85+seq*17%47)){
   if(!lane.stops.some(j=>dir*(s-j.at)>-24&&dir*(s-j.exit)<12))add(lane,s,5)
  }
  lanes.push(lane)
 }
 function step(dt,junctions){
  for(const lane of lanes){
   const {dir,cars,stops}=lane
   let prev=null
   for(const car of cars){
    const front=car.s+dir*car.half
    while(car.next<stops.length&&dir*(front-stops[car.next].at)>0)car.next++
    const j=stops[car.next]
    let space=prev?dir*(prev.s-front)-prev.half-gap:Infinity
    // Start easing off before the amber. Already committed cars have
    // the entire warning interval to clear, even at the widest junction.
    if(j){
     const light=junctions[j.i],d=dir*(j.at-front)
     // Reserve an exit behind the previous car before entering the box.
     const blocked=prev&&dir*(prev.s-j.exit)<prev.half+2*car.half+gap
     const closing=light.tram==='green'&&light.remaining<4&&d>car.v*light.remaining-.5
     if(light.tram!=='green'||closing||blocked)space=Math.min(space,d-.35)
    }
    // Keep a moving gap as well as the absolute bumper clearance.
    const follow=prev?Math.max(0,(space+.85*prev.v)/1.8):Infinity
    const goal=Math.min(car.cruise,follow,Math.sqrt(5*Math.max(0,space)))
    car.v=clamp(goal,Math.max(0,car.v-4*dt),car.v+2.2*dt)
    if(car.v*dt>space)car.v=Math.max(0,space/dt)
    car.s+=dir*car.v*dt
    if(j&&dir*(car.s+dir*car.half-j.at)>0)car.next++
    prev=car
   }
   while(cars.length&&dir*(cars[0].s-lane.to)>0)cars.shift()
   if(!prev||dir*(prev.s-lane.from)>87+seq*23%61)add(lane,lane.from,7)
  }
  for(const p of paths){
   const j=junctions[p.i],d=p.dir
   const stop=(d>0?p.low:p.high)-d*9      // the bumper short of the stripes people cross on, 4.6 to 6.6 m from the kerb
   const distance=d*(stop-p.x)
   // Keep enough green to clear even the far side of the avenue.
   const wait=distance>=0&&(j.road!=='green'||j.remaining<14)
   p.v=wait?Math.min(p.v,Math.sqrt(5*distance),distance/dt):Math.min(10,p.v+3*dt)
   p.x+=d*p.v*dt
   if(p.x>=p.to||p.x<=p.from){p.x=d>0?p.to:p.from;p.dir=-d;p.v=7}
  }
 }
 return {lanes,paths,update(dt,junctions){
  if(!(dt>0)||!junctions?.length)return
  const n=Math.ceil(dt/.08)
  for(let i=0;i<n;i++)step(dt/n,junctions)
 }}
}

// Match road_cars.js dimensions and local +X heading. The main highway
// renderer imports browser textures, so these bodies stay usable in Node.
function body(type){
 if(type===2)return busFar()
 const m=new MB(),box=m.box.bind(m),L=lengths[type],w=type?2.4:1.82
 const paint=[1,1,1],dark=[.024,.028,.036],glass=[.042,.089,.127]
 const chrome=[.45,.49,.51],
  tail=[.77,.026,.02]       // a red of its own: the shader finds the lamps by it
 m.quad([-L/2,.024,w/2],[L/2,.024,w/2],[L/2,.024,-w/2],[-L/2,.024,-w/2],dark)
 for(const k of [-1,1])for(const x of [-L*.31,L*.31]){
  const r=type?.43:.32
  box(x,r,k*(w/2-.115),2*r,2*r,.25,dark)
  box(x,r,k*(w/2+.018),r,r,.025,chrome)
 }
 if(type===1){
  box(0,.69,0,L,.31,w-.34,dark)
  box(-1,2.06,0,6.1,2.43,w,paint)
  box(3,1.36,0,2.12,1.7,w-.13,paint)
  box(3,1.97,0,2.14,.67,w-.09,glass)
  box(3,2.45,0,2.12,.31,w-.08,chrome)
 }else{
  box(0,.615,0,L,.62,w,paint)
  const lower=[[-1.92,-.86],[1.26,-.86],[1.26,.86],[-1.92,.86]]
  const roof=[[-1.34,-.68],[.52,-.68],[.52,.68],[-1.34,.68]]
  for(let i=0;i<4;i++){
   const j=(i+1)%4
   m.quad([lower[i][0],.92,lower[i][1]],[lower[j][0],.92,lower[j][1]],
    [roof[j][0],1.46,roof[j][1]],[roof[i][0],1.46,roof[i][1]],glass)
  }
  box(-.41,1.465,0,1.91,.06,1.38,paint)
 }
 for(const k of [-1,1]){
  box(L/2,.73,k*w*.34,.047,.16,.36,[1,.97,.74])
  box(-L/2,.75,k*w*.34,.047,.17,.38,tail)
 }
 return m.geo()
}
const BUS=3+models.length   // the batch of buses near the camera
// half length, half width and height of the box whose shadow a car, a truck and a bus throw
const SHADE=[[2.1,.84,1.3],[4.1,1.15,2.8],[5.9,1.25,2.9]]
/** night: how dark it is, 0 to 1, as {value}. */
export function streetCars(T,scene,model,signal,night={value:0},camera){
 const sim=avenueTraffic(model),matrix=new T.Matrix4(),color=new T.Color()
 const x=new T.Vector3(),y=new T.Vector3(),z=new T.Vector3(),up=new T.Vector3(0,1,0)
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 // Gradual coverage at the ends of mapped side streets and the far cutoff.
 // At night the lamps shine: they are told from the paint by their colours in body().
 mat.onBeforeCompile=shader=>{
  shader.uniforms.uNight=night
  shader.vertexShader='attribute float coverage; varying float fadeCar; varying vec3 lampCar;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfadeCar=coverage;lampCar=vec3(step(.99,color.r)*step(color.b,.8),step(.755,color.r)*step(color.r,.785)*step(color.g,.1),step(.1,color.r)*step(color.r,.104));')
  shader.fragmentShader='varying float fadeCar; varying vec3 lampCar; uniform float uNight;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
   if(fadeCar<1. && fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))>fadeCar)discard;`)
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   totalEmissiveRadiance+=uNight*(step(.5,lampCar.x)*vColor.rgb+step(.5,lampCar.y)*vec3(.9,.03,.02)+step(.5,lampCar.z)*vec3(.5,.44,.33)*(vColor.g*7.-.55));`)
 }
 paintPanels(mat)
 const batches=[...lengths,...models,'bus'].map((_,type)=>{
  const g=type<3?body(type):type===BUS?busShape():vehicleShape(models[type-3]),n=[520,96,64,520,520,520,96,24][type]
  g.setAttribute('coverage',new T.InstancedBufferAttribute(new Float32Array(n),1))
  const m=new T.InstancedMesh(g,mat,n);m.setColorAt(0,new T.Color(1,1,1))   // tinted from the start: the first coloured car would need another shader
  m.frustumCulled=false;m.count=0;m.name='Finch '+['cars','trucks','buses',...models,'buses close'][type]
  scene.add(m)
  return m
 })
 const shades=sunShades(scene,260)
 signal.addEventListener('abort',()=>{
  shades.dispose()
  for(const m of batches){scene.remove(m);m.geometry.dispose();m.dispose()}
  mat.dispose()
 },{once:true})
 function draw(a,b,type,id,alpha){
  if(alpha<=0)return
  const pos=camera?.position
  const close=pos&&(pos.x-a[0])**2+(pos.z-a[2])**2<closeRange**2
  const m=close?batches[type===2?BUS:type?6:3+modelIndex(id*.61803399%1)]:batches[type]
  if(m.count>=m.instanceMatrix.count)return
  x.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
  z.crossVectors(x,up).normalize();y.crossVectors(z,x)
  matrix.makeBasis(x,y,z).setPosition((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2)
  m.setMatrixAt(m.count,matrix)
  if(pos&&(pos.x-a[0])**2+(pos.z-a[2])**2<180**2)shades.add(matrix,...SHADE[type],Math.min(1,alpha))
  m.setColorAt(m.count,color.setHex(type?0xe5e7e5:palette[id%palette.length]))
  m.geometry.attributes.coverage.setX(m.count++,Math.min(1,alpha))
 }
 return (time,dt,s,junctions,forward)=>{
  sim.update(dt,junctions)
  for(const m of batches)m.count=0
  shades.start()
  for(const lane of sim.lanes)for(const c of lane.cars){
   const d=(c.s-s)*forward
   if(d< -175||d>630)continue
   const delta=lane.dir*c.half*.7
   draw(lanePoint(model,lane,c.s-delta),lanePoint(model,lane,c.s+delta),c.type,c.id,
    Math.min((d+175)/25,(630-d)/45,Math.abs(c.s-lane.from)/16,Math.abs(c.s-lane.to)/16))
  }
  for(const p of sim.paths){
   const d=(p.s-s)*forward
   if(d< -175||d>630)continue
   draw(crossPoint(p,p.x-p.dir*1.5),crossPoint(p,p.x+p.dir*1.5),0,p.i,
    Math.min((d+175)/25,(630-d)/45,(p.x-p.from)/10,(p.to-p.x)/10))
  }
  shades.done()
  for(const m of batches)if(m.count){
   m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true
   m.geometry.attributes.coverage.needsUpdate=true
  }
 }
}
