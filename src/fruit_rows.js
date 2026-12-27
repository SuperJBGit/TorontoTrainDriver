// Optional raised fruit rows on mapped parcels. One instanced batch per
// type per tile, no shadow casters. Local bakes are in EN centimetres.
import * as T from 'three'
import {fading} from './fade.js'

function shape(hedge){
 const p=[],colors=[]
 function tri(a,b,c){
  for(const [x,y,z,r,g,blue] of [a,b,c]){p.push(x,y,z);colors.push(r,g,blue)}
 }
 function band(a,b){
  for(let i=0;i<a.length;i++){
   const j=(i+1)%a.length
   tri(a[i],b[i],a[j]);tri(a[j],b[i],b[j])
  }
 }
 function ring(n,x,y,r,col){
  return Array.from({length:n},(_,i)=>[x+Math.cos(2*Math.PI*i/n)*r,y,Math.sin(2*Math.PI*i/n)*r,...col])
 }
 if(hedge){
  // A continuous narrow canopy with a pointed ridge and timber uprights.
  // The local x axis spans one section, with grade supplied by its matrix.
  const face=x=>[[x,.39,-.49,.028,.077,.014],[x,1.55,-.63,.066,.153,.027],
    [x,1.82,0,.19,.295,.055],[x,1.61,.61,.11,.207,.03],[x,.39,.46,.027,.063,.012]]
  const a=face(0),b=face(1)
  for(let i=0;i<4;i++){tri(a[i],a[i+1],b[i]);tri(a[i+1],b[i+1],b[i])}
  for(let i=1;i<4;i++){tri(a[0],a[i+1],a[i]);tri(b[0],b[i],b[i+1])}
  band(ring(3,.04,-.24,.05,[.096,.065,.03]),ring(3,.04,1.94,.045,[.25,.19,.105]))
 }else{
  const wood=[.13,.078,.035]
  band(ring(3,0,-.18,.145,[.059,.035,.015]),ring(3,0,1.02,.108,wood))
  for(const sign of [-1,1]){
   const base=ring(3,0,.84,.11,wood),tip=[.78*sign,1.84,0,...wood]
   for(let i=0;i<3;i++)tri(base[i],tip,base[(i+1)%3])
  }
  const lower=ring(5,0,1.58,1.27,[.043,.096,.02])
  const upper=ring(5,.03,2.56,1.63,[.116,.234,.045])
  for(let i=0;i<5;i++){
   upper[i][1]+=.31*Math.cos(2.4*i)
   lower[i][1]+=.19*Math.sin(4*i)
  }
  band(lower,upper)
  for(let i=0;i<5;i++){
   const j=(i+1)%5
   tri(upper[i],[.26,3.68,-.19,.19,.32,.08],upper[j])
   tri(lower[i],lower[j],[0,1.35,0,.031,.075,.012])
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.computeVertexNormals()
 if(!hedge){
  const normal=geo.attributes.normal,leaf=new Float32Array(p.length/3)
  for(let i=36;i<leaf.length;i++){
   leaf[i]=1
   const n=new T.Vector3(p[3*i],p[3*i+1]-1.85,p[3*i+2]).normalize()
   normal.setXYZ(i,n.x,n.y,n.z)
  }
  geo.setAttribute('leaf',new T.BufferAttribute(leaf,1))
  geo.setAttribute('uv',new T.BufferAttribute(new Float32Array(leaf.length*2),2))
 }
 geo.shared=true
 return geo
}
// Use the four sprigs in the ordinary tree atlas. The extra silhouette
// contracts into the solid crown before the instance leaves the near set.
function sprigs(){
 const pos=[],uv=[],normal=[],color=[]
 for(let i=0;i<22;i++){
  const a=2.4*i,y=1-2*(i+.5)/22,r=Math.sqrt(1-y*y)
  const n=new T.Vector3(Math.cos(a)*r,y,Math.sin(a)*r)
  const u=new T.Vector3(-Math.sin(a),.3*Math.sin(7*i),Math.cos(a)).normalize()
  const v=n.clone().cross(u).normalize(),c=i%4,h=.86+.15*Math.sin(3*i)
  for(const j of [0,1,2,0,2,3]){
   const x=j===0||j===3?-1:1,z=j<2?-1:1
   const t=n.clone().multiplyScalar(1.41).addScaledVector(u,h*x).addScaledVector(v,h*z)
   pos.push(t.x,2.4+t.y*.76,t.z)
   const norm=n.clone();norm.y+=.36;norm.normalize()
   normal.push(norm.x,norm.y,norm.z)
   const light=.82+.27*y
   color.push(.127*light,.218*light,.047*light)
   uv.push((c%2+.5+x*.47)/2,((c>>1)+.5+z*.47)/2)
  }
 }
 const g=new T.BufferGeometry()
 for(const [k,d,size] of [['position',pos,3],['uv',uv,2],['normal',normal,3],['color',color,3],['leaf',Array(pos.length/3).fill(2),1]])
  g.setAttribute(k,new T.Float32BufferAttribute(d,size))
 g.shared=true
 return g
}
const shapes=[shape(false),shape(true),sprigs()]
const m=new T.Matrix4(),c=new T.Color(),bounds=new T.Sphere()
const leafReach={value:78}
let materials
function prepare(treeMat,leafMat){
 if(materials)return
 const sink='float fade=smoothstep(165.,235.,D);transformed.y=transformed.y*(1.-fade)-.65*fade;'
 materials=[fading(leafMat,'fruitCore',sink),fading(treeMat,'fruitRows',sink),
  fading(leafMat,'fruitLeaves','transformed=mix(transformed,vec3(0.,2.4,0.),smoothstep(uFruitReach*.615,uFruitReach,D));',{uFruitReach:leafReach})]
}
export function warmFruit(add,treeMat,leafMat){
 prepare(treeMat,leafMat)
 shapes.forEach((shape,i)=>{
  const o=new T.InstancedMesh(shape,materials[i],1)
  o.setColorAt(0,c.setRGB(1,1,1));o.receiveShadow=true;add(o)
 })
}
function batch(group,raw,type){
 const hedge=type===1
 const step=hedge?6:3,bins=new Map(),size=type===2?12:32
 for(let i=0;i<raw.length;i+=step){
  const key=Math.floor(raw[i]/(100*size))+64*Math.floor(raw[i+1]/(100*size))
  if(!bins.has(key))bins.set(key,[])
  bins.get(key).push(i)
 }
 const cells=[],mesh=new T.InstancedMesh(shapes[type],materials[type],raw.length/step)
 let count=0
 for(const [key,list] of bins){
  const start=count
  let ymin=Infinity,ymax=-Infinity
  for(const j of list){
   const x=raw[j]/100,y=raw[j+2]/100,z=-raw[j+1]/100
   const hash=Math.imul(raw[j],73856093)^Math.imul(raw[j+1],19349663)
   const t=(hash&255)/255,u=((hash>>>8)&255)/255
   if(hedge){
    const dx=raw[j+3]/100-x,dz=-raw[j+4]/100-z,l=Math.hypot(dx,dz)
    m.set(dx,0,-dz/l,x,raw[j+5]/100-y,1,0,y,dz,0,dx/l,z,0,0,0,1)
   }else{
    const a=u*6.283185,r=.88+.17*t
    m.makeRotationY(a).scale({x:r,y:.86+.24*u,z:r}).setPosition(x,y,z)
   }
   ymin=Math.min(ymin,y);ymax=Math.max(ymax,y)
   const shade=.76+.45*t
   mesh.setMatrixAt(count,m);mesh.setColorAt(count++,c.setRGB(shade*(.92+.15*u),shade,shade))
  }
  const r=Math.hypot(size*.708+(hedge?6:3),(ymax-ymin)/2+4)
  cells.push({x:(key%64+.5)*size,y:(ymin+ymax)/2+1.5,z:-(Math.floor(key/64)+.5)*size,r,start,count,show:false})
 }
 const pose=mesh.instanceMatrix.array.slice(),tint=mesh.instanceColor.array.slice()
 mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.visible=false;mesh.count=0
 mesh.name=['Orchard rows','Vine trellises','Orchard leaves'][type]
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.instanceColor.setUsage(T.DynamicDrawUsage)
 group.add(mesh)
 return {mesh,cells,pose,tint,detail:type===2}
}
export function fruitBatches(group,data,treeMat,leafMat){
 prepare(treeMat,leafMat)
 return [...data,data[0]].map((a,i)=>a.length?batch(group,a,i):null).filter(Boolean)
}
export function showFruit(t,eye,clip,full=true){
 const p=t.g.position
 for(const {mesh,cells,pose,tint,detail} of t.fruit){
  leafReach.value=full?78:30
  let dirty=false
  for(const b of cells){
   bounds.center.set(p.x+b.x,b.y,p.z+b.z);bounds.radius=b.r
   const show=bounds.center.distanceToSquared(eye)<((detail?leafReach.value:235)+b.r)**2&&clip.intersectsSphere(bounds)
   if(b.show!==show){b.show=show;dirty=true}
  }
  if(!dirty)continue
  let w=0
  for(const b of cells)if(b.show){
   mesh.instanceMatrix.array.set(pose.subarray(16*b.start,16*b.count),16*w)
   mesh.instanceColor.array.set(tint.subarray(3*b.start,3*b.count),3*w)
   w+=b.count-b.start
  }
  mesh.count=w;mesh.visible=w>0
  if(w){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true}
 }
}
