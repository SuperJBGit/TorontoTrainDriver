// Draws what outside.js measures out: a chunk of ground, walls and streets and one of buildings, built as the
// train comes up to them and freed behind it, under a daylight sky that fades out inside the tunnel mouths.
import * as T from 'three'
import {outside,CHUNK,nearViaduct,inDon,trimDonParking} from './outside.js'
import {air} from './lineScene.js'
import {canopyMaterial} from '../land_canopy.js'
import {MB} from '../util.js'
import {addBuilding,TREES,treeMat,leafMat} from '../world.js'
import {buildMat,grain} from '../materials.js'
import {outdoors,grass} from './light.js'
import {yardPools} from './subyards.js'
import {weather,metroPools} from './weather.js'
import {openlots} from './openlots.js'
import {lotLamp,lotPool} from './lotlamps.js'
import {carShape,PAINT} from '../road_cars.js'
import {wild} from '../corridor.js'
import {growing} from './bankgreen.js'
import {farTree,growing as rising} from '../fade.js'
import {bare,samples} from './warm.js'

/** weeds are not drawn on pieces whose middle is further off than this, m */
const REACH={grass:170,stalk:170,scrub:520}
const NIGHT=new T.Color(0x070b10)
let valleyLeaves
function woods(){
 if(!valleyLeaves){
  // A small repeating luminance map for the GO crown shader.
  const b=new Uint8Array(64*64)
  for(let i=0;i<b.length;i++)b[i]=52+Math.abs(Math.sin(i*3.177)*7557)%165
  const tex=new T.DataTexture(b,64,64,T.RedFormat)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true
  valleyLeaves=canopyMaterial(tex)
 }
 return valleyLeaves
}
function crowns(leaves,index){
 const g=new T.BufferGeometry()
 for(const [name,a] of Object.entries(leaves))g.setAttribute(name,new T.BufferAttribute(a,name==='rise'?1:3))
 const count=leaves.rise.length
 g.setAttribute('sprig',new T.BufferAttribute(new Uint8Array(count*2),2,true))
 g.setAttribute('crownDetail',new T.BufferAttribute(new Uint8Array(count),1,true))
 g.setIndex(new T.BufferAttribute(index,1))
 return g
}
// The menu measures the line ahead of the first frame.
const made=new WeakMap()
export function prepare(data,dir){
 if(!made.has(data.out))made.set(data.out,[])
 return made.get(data.out)[dir]??=outside(data,data.out,dir)
}
export function surroundings(scene,camera,data,signal,routes,renderer){
 // where the drawn lining of a tunnel stops, it must look dark, not show the sky
 const plug=new T.Mesh(new T.PlaneGeometry(6,6.4),new T.MeshBasicMaterial({color:0x101214,side:T.DoubleSide,fog:false}))
 plug.visible=false;scene.add(plug)
 const land=outdoors(grain(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),grass),'land')
 let covered
 const dark=new T.MeshBasicMaterial({color:0x101214,side:T.DoubleSide})
 // only the buildings take light; everything else in the subway is painted with its own
 const sky=weather(scene,camera,data.sky??{tod:0,wx:0},signal,{places:()=>metroPools(prepare(data,0),routes).concat(yardPools(routes[0])),eye:2.34,unlit:true})
 // never drawn: one of each material, so that world.js has its shader built before the first frame
 const sample=new MB(1);addBuilding(sample,[0,60,0,[0,0,60,0,60,60,0,60]])
 const warm=new T.Group();warm.visible=false
 warm.add(new T.Mesh(sample.geo(),buildMat),new T.Mesh(plug.geometry,land));scene.add(warm)
 // the parking lots, laid on each chunk's ground a little at a time once it is there
 const lay=data.out.lots&&openlots(data.out.lots,data.out.origin),laying=new Map(),sowing=new Map()
 const car=lay&&parkedCar(),post=lay&&lampPost(),coat=lay&&carCoat()
 // weeds and scrub on the banks: none on Light, half on Balanced
 const share=[0,.5,1][scene.userData.quality]??1,green=share?wild():null
 // everything else out here, for the first picture
 // the last trees grow in before the land ends, 640 m ahead; the plants come up out of the ground instead of switching on a bed at a time
 const last={value:new T.Vector2(.001,630)},leafy=farTree(leafMat,last,true),woody=farTree(treeMat,last)
 if(green)for(const kind in green){const {mat,reach}=rising(green[kind][1],kind);reach.value=REACH[kind];green[kind]=[green[kind][0],mat]}
 const show=samples(scene),plain=bare(plug.geometry);show(plain,land,{shade:true});show(plain,dark)
 for(const [shape,mat] of [[TREES.lo[0],woody],[TREES.hi[0],leafy]])show(shape,mat,{many:true,tint:true,shade:true})
 if(green)for(const [shape,mat] of Object.values(green))show(shape,mat,{many:true,tint:true})
 if(car)show(car,coat,{many:true,tint:true})
 if(data.id==='2'){
  // The covered track at Castle Frank uses a sky attribute absent from
  // the open valley. Draw this material in the existing first-frame pass.
  covered=outdoors(grain(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),grass),'gallery','sky')
  const roof=plain.clone()
  roof.setAttribute('sky',new T.BufferAttribute(new Float32Array(roof.attributes.position.count),1))
  show(roof,covered,{shade:true})
  signal.addEventListener('abort',()=>roof.dispose(),{once:true})
  const sample=crowns({position:new Float32Array([0,0,0,1,0,0,0,0,1]),color:new Float32Array(9),
   normal:new Float32Array(9).fill(1),rise:new Float32Array(3)},new Uint32Array([0,1,2]))
  show(sample,woods())
  signal.addEventListener('abort',()=>sample.dispose(),{once:true})
 }
 // A separate distance layer only for the Prince Edward Viaduct. Start
 // on approach in either direction, including direct starts on the bridge.
 let worker,requested=false,don
 function requestValley(){
  requested=true
  try{
   worker=new Worker(new URL('./donview.js',import.meta.url),{type:'module'})
   worker.onerror=e=>{e.preventDefault();worker.terminate()}
   worker.onmessage=({data:q})=>{
    worker.terminate()
    if(signal.aborted||!q)return
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.BufferAttribute(q.p,3))
    g.setAttribute('color',new T.BufferAttribute(q.col,3))
    g.setIndex(new T.BufferAttribute(q.idx,1))
    const group=new T.Group()
    if(q.sky.length){
     covered??=outdoors(grain(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),grass),'gallery','sky')
     g.setAttribute('sky',new T.BufferAttribute(q.sky,1))
    }
    group.add(new T.Mesh(g,q.sky.length?covered:land))
    group.add(new T.Mesh(crowns(q.leaves,q.top),woods()))
    const skyline=new MB(1)
    for(const rec of q.blocks)addBuilding(skyline,rec)
    if(!skyline.empty)group.add(new T.Mesh(skyline.geo(),buildMat))
    if(q.trees.length){
     const m=new T.InstancedMesh(TREES.hi[0],leafy,q.trees.length),M=new T.Matrix4(),tint=new T.Color()
     q.trees.forEach(([x,y,z,h],i)=>{
      const s=h/TREES.tall[0]
      M.makeRotationY(i*2.4).scale(new T.Vector3(s,s,s)).setPosition(x,y,z)
      m.setMatrixAt(i,M);m.setColorAt(i,tint.setRGB(.8+i%7*.05,.85+i%5*.06,.71+i%3*.1))
     })
     group.add(m)
    }
    group.visible=false
    scene.add(group)
    don=group
    // Compile the actual meshes while hidden, with the same lights, shadows
    // and fog as the drive. A bridge start never waits for this promise.
    renderer?.compileAsync(group,camera,scene).catch(e=>{
     if(!signal.aborted)console.warn('Don Valley shader warm-up failed',e)
    })
    // On a direct bridge start replace the complete affected pieces together,
    // including unfinished parking and planting work, before the next draw.
    for(const [k,piece] of [...chunks])if(piece.userData.inValley){
     free(piece);chunks.delete(k)
     build(prepare(data,way),k,piece.userData.waiting)
    }
   }
   worker.postMessage({url:new URL('./lines/2.don.json',import.meta.url).href,rich:scene.userData.quality>0,snow:data.sky?.wx===2})
  }catch{worker?.terminate()}
 }
 signal.addEventListener('abort',()=>{worker?.terminate();if(don)free(don)},{once:true})
 const chunks=new Map()
 let way=-1,f=-1,clock
 const free=g=>{g.traverse(m=>{if(m.isInstancedMesh)m.dispose();else m.geometry?.dispose()});laying.delete(g);sowing.delete(g);scene.remove(g)}
 const clear=()=>{for(const g of chunks.values())free(g);chunks.clear()}
 signal.addEventListener('abort',()=>{clear();warm.children[0].geometry.dispose();land.dispose();covered?.dispose();dark.dispose();plug.geometry.dispose();plug.material.dispose();car?.dispose();post?.dispose();coat?.dispose();leafy.dispose();woody.dispose();if(green)for(const [g,m] of Object.values(green)){g.dispose();m.dispose()}},{once:true})
 function build(model,k,q=model.build(k,scene.userData.quality,data.sky?.tod,data.sky?.wx===2)){
  const group=new T.Group()
  if(data.id==='2'&&Math.abs(k*CHUNK-15160)<850){
   group.userData.inValley=true
   if(don)nearViaduct(q)
   else group.userData.waiting=q
  }
  if(q.idx.length){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(q.p,3))
   g.setAttribute('color',new T.Float32BufferAttribute(q.col,3))
   if(grass.value>0)for(const i of q.wear??[]){
    const c=g.attributes.color.array
    c[i+2]=c[i+11]=-2;c[i+5]=c[i+8]=-4
   }
   g.setIndex(q.idx)
   if(q.sky){
    covered??=outdoors(grain(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),grass),'gallery','sky')
    g.setAttribute('sky',new T.BufferAttribute(q.sky,1))
   }
   const m=new T.Mesh(g,q.sky?covered:land);m.castShadow=true;group.add(m)
  }
  if(q.bld.length){
   const m=new MB(1)
   for(const b of q.bld)addBuilding(m,[Math.round(b.base*10),Math.round(b.h*10),0,b.p.flat().map(v=>Math.round(v*10)),undefined,b.foot])
   if(!m.empty){const o=new T.Mesh(m.geo(),buildMat);o.castShadow=o.receiveShadow=true;group.add(o)}
  }
  // the GO lines' own trees: broad and narrow, with leaves on the ones close to the track
  const wood=[[],[],[],[]]
  for(const v of q.trees){
   const l=model.locate(v[0],v[2],1),r=Math.abs(Math.sin(v[0]*12.9898+v[2]*78.233)*43758.5453)%1
   // The old 45 m limit is measured from one track centre. Tall
   // crowns beyond the opposite roadway still fill the cab window.
   const belt=data.id==='1'&&l&&l.row.s>=13025&&l.row.s<14565
   if(v[5]===1){
    // Reuse the leafy broad batch on every tier. A low, wide crown
    // below the main one fills in the edge without a separate draw.
    const [x,y,z,h,w]=v
    wood[0].push([x,y,z,h,w,r,true])
    if(r<.7)wood[0].push([x,y-1.1,z,3.3+r,w,1-r,true,true])
    continue
   }
   const near=l&&(l.d<45||belt&&scene.userData.quality>0&&Math.min(Math.abs(l.across),Math.abs(l.across-l.row.o1))-v[4]<66)
   wood[(near?0:2)+(r<.5?0:1)].push([...v,r])
  }
  wood.forEach((list,i)=>{
   if(!list.length)return
   const m=new T.InstancedMesh((i<2?TREES.hi:TREES.lo)[i%2],i<2?leafy:woody,list.length),M=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0),c=new T.Color()
   list.forEach(([x,y,z,h,w,r,grove,bush],k)=>{
    const s=h/TREES.tall[i%2],f=n=>r*n%1
    M.compose(new T.Vector3(x,y,z),q.setFromAxisAngle(up,r*6.283),new T.Vector3(bush?s*1.5:s,s,bush?s*1.5:s));m.setMatrixAt(k,M)
    m.setColorAt(k,grove?c.setRGB(.74+f(7)*.38,.8+f(13)*.29,.65+f(29)*.4):c.setRGB(.8+f(7)*.55,.85+f(13)*.4,.7+f(29)*.5))
   })
   m.castShadow=true;m.computeBoundingSphere();group.add(m)
  })
  for(const c of q.caps){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(c.p.flat(),3));g.setIndex([0,1,2,0,2,3])
   const mesh=new T.Mesh(g,dark);mesh.userData=c
   group.add(mesh)
  }
  scene.add(group);chunks.set(k,group);if(scene.userData.shade)scene.userData.shade.fresh=true   // the sun's shadows have to be drawn again
  if(lay)laying.set(group,lay(q,k))
  if(green)sowing.set(group,sow(growing(q,model,k,share),group))
 }
 /** weeds and scrub, a little at a time */
 function*sow(work,group){
  const grown=yield*work,M=new T.Matrix4(),r=new T.Quaternion(),up=new T.Vector3(0,1,0),at=new T.Vector3(),size=new T.Vector3(),c=new T.Color()
  for(const kind in grown){
   const list=don&&group.userData.inValley?grown[kind].filter(v=>!inDon(v.x,v.z)):grown[kind];if(!list.length)continue
   const [shape,mat]=green[kind],m=new T.InstancedMesh(shape,mat,list.length)
   for(const [i,v] of list.entries()){
    M.compose(at.set(v.x,v.y,v.z),r.setFromAxisAngle(up,v.turn),size.set(v.size,v.size*v.tall,v.size));m.setMatrixAt(i,M);m.setColorAt(i,c.setRGB(...v.tint))
    if(i%300===299)yield
   }
   yield;m.computeBoundingSphere();m.userData.reach=REACH[kind]+m.boundingSphere.radius;group.add(m);yield
  }
 }
 /** goes on with the weeds for so many milliseconds; true when there is nothing left to do */
 function grow(budget){
  const t=performance.now()
  for(const [group,work] of sowing)for(;;){
   if(performance.now()-t>budget)return false
   if(work.next().done){sowing.delete(group);break}
  }
  return true
 }
 /** goes on laying lots for so many milliseconds */
 function pave(budget){
  const t=performance.now()
  for(const [group,work] of laying)for(;;){
   if(performance.now()-t>budget)return
   const {done,value:v}=work.next()
   if(!done)continue
   laying.delete(group)
   if(don&&group.userData.inValley)trimDonParking(v)
   if(v.p.length){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v.p,3));g.setAttribute('color',new T.Float32BufferAttribute(v.col,3))
    group.add(new T.Mesh(g,land))
   }
   if(v.cars.length){
    const m=new T.InstancedMesh(car,coat,v.cars.length),M=new T.Matrix4(),X=new T.Vector3(),Y=new T.Vector3(),Z=new T.Vector3()
    v.cars.forEach((c,i)=>{Y.set(...c.up);X.set(c.way[0],0,c.way[1]);Z.crossVectors(X,Y).normalize();X.crossVectors(Y,Z);m.setMatrixAt(i,M.makeBasis(X,Y,Z).setPosition(...c.p));m.setColorAt(i,PAINT[c.h*7919%1*PAINT.length|0])})
    m.computeBoundingSphere();group.add(m)
   }
   if(v.lamps.length){
    const m=new T.InstancedMesh(post,coat,v.lamps.length),M=new T.Matrix4(),white=new T.Color(1,1,1)
    v.lamps.forEach((l,i)=>{m.setMatrixAt(i,M.makeRotationY(Math.atan2(-l.arm[1],l.arm[0])).setPosition(...l.p));m.setColorAt(i,white)})
    m.computeBoundingSphere();group.add(m)
    if(sky.lamps)group.add(...sky.lamps(v.lamps.map(l=>lotPool(l.p,l.arm,l.tilt))))
   }
   break
  }
 }
 /** dir: which track is driven; forward: which way along track 0 the metres run */
 return (dir,forward,both,route,end,sim)=>{
  if(dir!==way){clear();way=dir}
  const model=prepare(data,dir)
  const eye=camera.position,here=model.locate(eye.x,eye.z,3)
  plug.visible=f>0&&!air(route,end)
  if(plug.visible){plug.position.set(...route.pos(0,2.4,end));plug.lookAt(...route.pos(0,2.4,end-4))}
  // 1 under the sky, falling to 0 sixty metres inside a mouth
  const light=here&&here.d<90?(here.row.cov?Math.max(0,1-here.row.depth/60):1):0
  if(light!==f){
   f=light
   scene.background.copy(NIGHT).lerp(sky.horizon,f);scene.fog.color.copy(scene.background)
   scene.fog.density=.0105+(.0024*sky.thick-.0105)*f
   camera.far=f?900:280;camera.updateProjectionMatrix()
  }
  sky(light,route,sim,sim?Math.max(0,sim.time-(clock??sim.time)):0);clock=sim?.time
  if(data.id==='2'){
   const distance=Math.hypot(eye.x-1400,eye.z+3418)
   if(!requested&&distance<1800)requestValley()
   if(don)don.visible=distance<425&&light>0
  }
  const want=[]
  if(here&&here.d<90){
   const back=both?384:160,ahead=here.row.cov&&here.row.depth>220?256:640
   const lo=here.row.s-(forward>0?back:ahead),hi=here.row.s+(forward>0?ahead:back)
   for(let k=Math.floor(lo/CHUNK);k<=Math.floor(hi/CHUNK);k++)if(model.chunks.has(k))want.push(k)
  }
  for(const [k,g] of chunks)if(!want.includes(k)){free(g);chunks.delete(k)}
  // nearest first, one a frame once the ground underfoot is there
  const missing=want.filter(k=>!chunks.has(k)).sort((a,b)=>Math.abs((a+.5)*CHUNK-here.row.s)-Math.abs((b+.5)*CHUNK-here.row.s))
  const first=!chunks.size&&!here?.row.cov   // coming up to a mouth there is time to do it piece by piece
  for(const k of missing.slice(0,first?missing.length:1))build(model,k)
  // the lots wait for the weeds, so that both together keep to the time
  if(grow(first?1e9:missing.length?1:2)&&lay)pave(first?1e9:missing.length?1:3)
  for(const g of chunks.values())for(const m of g.children){
   const c=m.userData
   if(c.reach)m.visible=m.boundingSphere.center.distanceTo(eye)<c.reach
   // a mouth far ahead is shut off; near to, its lining is there
   if(c.facing){const x=eye.x-c.at[0],z=eye.z-c.at[2];m.visible=Math.hypot(x,z)>150&&x*c.facing[0]+z*c.facing[1]>0}
  }
 }
}
/** a lamp post with its shading painted on */
function lampPost(){
 const p=[],n=[],c=[],k=new T.Color()
 const quad=(a,b,d,e,v,l)=>{for(const q of [a,b,d,a,d,e]){p.push(...q);n.push(...v);c.push(k.r*l,k.g*l,k.b*l)}}
 lotLamp((x0,x1,y0,y1,z,colour)=>{
  k.set(colour)
  quad([x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z],[0,0,1],.8);quad([x1,y0,-z],[x0,y0,-z],[x0,y1,-z],[x1,y1,-z],[0,0,-1],.65)
  quad([x1,y0,z],[x1,y0,-z],[x1,y1,-z],[x1,y1,z],[1,0,0],.75);quad([x0,y0,-z],[x0,y0,z],[x0,y1,z],[x0,y1,-z],[-1,0,0],.6)
  quad([x0,y1,z],[x1,y1,z],[x1,y1,-z],[x0,y1,-z],[0,1,0],1);quad([x0,y0,-z],[x1,y0,-z],[x1,y0,z],[x0,y0,z],[0,-1,0],.5)
 })
 const g=new T.BufferGeometry();for(const [name,v] of [['position',p],['normal',n],['color',c]])g.setAttribute(name,new T.Float32BufferAttribute(v,3))
 g.setAttribute('glass',new T.Float32BufferAttribute(new Float32Array(p.length/3),1));return g
}
/** a parked car with its shading painted on, as everything out here is; its glass keeps its own colour, whatever the paint */
function parkedCar(){
 const g=carShape().clone(),c=g.attributes.color,n=g.attributes.normal,k=new Float32Array(c.count*3),glass=new Float32Array(c.count)
 for(let i=0;i<c.count;i++){
  glass[i]=+(c.getZ(i)>.0375&&c.getZ(i)<.043)
  const l=glass[i]?.8+.4*n.getY(i):.62+.38*Math.max(0,n.getY(i))+.1*n.getX(i)
  k.set([c.getX(i)*l,c.getY(i)*l,c.getZ(i)*l],i*3);if(glass[i])k.set([.16*l,.21*l,.25*l],i*3)
 }
 g.setAttribute('color',new T.BufferAttribute(k,3));g.setAttribute('glass',new T.BufferAttribute(glass,1));return g
}
function carCoat(){
 const m=new T.MeshBasicMaterial({vertexColors:true})
 m.onBeforeCompile=s=>{s.vertexShader='attribute float glass;\n'+s.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\n if(glass>.5)vColor.xyz=color.xyz;')}
 return outdoors(m,'parked')
}
