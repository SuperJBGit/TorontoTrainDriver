import * as T from 'three'
import {blocks} from './line2blocks.js'
import {air} from './lineScene.js'
import {otherDistance} from './traffic.js'
import {roofAt} from './stationKit.js'

// A depth-tested point at the face of each lit lens. The core keeps its
// colour through tunnel fog, with soft spill only at the upper two tiers.
function lights(count,quality){
 const geo=new T.BufferGeometry(),size=new T.Vector2()
 geo.setAttribute('position',new T.BufferAttribute(new Float32Array(count*3),3))
 geo.setAttribute('normalXZ',new T.BufferAttribute(new Float32Array(count*2),2))
 geo.setAttribute('aspect',new T.BufferAttribute(new Float32Array(count),1))
 const mat=new T.ShaderMaterial({
  uniforms:{height:{value:1},halo:{value:quality?1:0}},
  transparent:true,depthWrite:false,toneMapped:false,
  vertexShader:`
   uniform float height,halo;
   attribute float aspect;
   attribute vec2 normalXZ;
   varying vec3 lit;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    // At a distance the minimum-size disc overlaps its own visors.
    // Bias along the sight line by one housing depth, keeping xy fixed.
    p.xyz*=1.-.36*smoothstep(25.,60.,-p.z)/max(.5,-p.z);
    gl_Position=projectionMatrix*p;
    if(dot(cameraPosition.xz-position.xz,normalXZ)<=0.)gl_Position=vec4(2.,2.,2.,1.);
    float px=abs(aspect)*height*projectionMatrix[1][1]*.105/max(.05,-p.z);
    gl_PointSize=max(4.5,px)*(1.+2.*halo);
    lit=aspect>0.?vec3(.19,1.,.56):vec3(1.,.16,.065);
   }`,
  fragmentShader:`
   uniform float halo;
   varying vec3 lit;
   void main(){
    float r=length(gl_PointCoord-.5)*2.;
    if(r>=1.)discard;
    float core=1.-smoothstep(.75,1.,r*(1.+2.*halo));
    gl_FragColor=vec4(lit,max(core,halo*.43*(1.-r)*(1.-r)));
   }`
 })
 const dots=new T.Points(geo,mat)
 dots.onBeforeRender=renderer=>{mat.uniforms.height.value=renderer.getDrawingBufferSize(size).y}
 return dots
}

export function line2Signals(scene,routes,data,styles){
 const heads=[]
 for(const [dir,marks] of blocks.entries())for(const s of marks){
  const route=routes[dir],[p,r]=route.axis(s),z=4*Math.round(s/4)
  const yaw=Math.atan2(-r.z,r.x),parts=[],lenses=[]
  const st=route.stops.find(t=>Math.abs(t.s-z)<76)
  const hang=st?.side==='right',round=!st&&route.section(z)==='bore'
  // Dimensions and mounting are estimates. Short overhead heads clear
  // the riders and platform signs. Lower bore heads clear the light bars.
  const x=round?2.04:2.18,y=hang?3.49:round?2.46:2.53,k=hang?.51:round?.87:1
  function point(a,b,c){
   return new T.Vector3(p.x+r.x*a-r.z*c,p.y+b,p.z+r.z*a+r.x*c)
  }
  function part(a,b,c,w,h,d,col){
   const m=new T.Matrix4().makeRotationY(yaw)
   m.scale(new T.Vector3(w,h,d))
   m.setPosition(point(a,b,c))
   parts.push([m,new T.Color(col)])
  }
  if(hang){
   const top=roofAt(st,styles[st.look]??{},x)
   part(x,(top+y)/2,-.04,.064,top-y,.065,0x595c5c)
  }else if(!st&&air(route,z)){
   part(x,1.07,-.14,.12,2.94,.12,0x606467)
   part(x,-.25,-.14,.31,.32,.34,0x989993)
  }else for(const a of [-1,1]){
   const h=y+a*.39*k,end=round?Math.sqrt(2.6**2-(h-1.96)**2):st?2.49:2.65
   part((x+end)/2,h,-.055,end-x,.075,.12,0x777972)
  }
  const panel=(b,c,w,h,d,col)=>part(x,y+b*k,c*k,w*k,h*k,d*k,col)
  panel(0,0,.34,1.04,.21,0x303336)
  panel(0,.11,.41,1.09,.035,0x868883)
  panel(0,.138,.375,1.05,.027,0x111419)
  for(const h of [.33,0,-.33]){
   panel(h+.134,.245,.285,.025,.20,0x373b3b)
   lenses.push({index:parts.length,p:point(x,y+h*k,.19*k)})
   for(let i=-2;i<=2;i++)panel(h+i*.045,.167,[.222,.204,.134][Math.abs(i)],.045,.028,0x192026)
  }
  heads.push({dir,s,k,r,parts,lenses,other:otherDistance(data,dir,s)})
 }
 // Cache transforms once. Only upload the neighbourhood of the current
 // cab, including the unlit backs on the opposite track.
 const active=[],mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),heads.length*23)
 mesh.name='Line 2 automatic signals'
 // Both termini start with an empty window. Allocate instance colours before compilation.
 mesh.setColorAt(0,new T.Color())
 const dots=lights(Math.max(...blocks.map(a=>a.length)),scene.userData.quality)
 dots.name='Line 2 signal lenses'
 mesh.frustumCulled=dots.frustumCulled=false
 scene.add(mesh,dots)
 const color=new T.Color(),{position,aspect,normalXZ}=dots.geometry.attributes
 let lastDir,lastLo,lastHi
 function update(dir,nose,lo,hi){
  const refresh=lo!==lastLo||hi!==lastHi||dir!==lastDir
  if(refresh){
   active.length=0
   let n=0
   for(const h of heads){
    // Match the loaded tunnel exactly. A bridge can see much further
    // than the last chunk, past where its occluding walls would end.
    const at=h.dir===dir?h.s:h.other
    if(at<lo*64-2||at>=(hi+1)*64-2)continue
    h.offset=n
    for(const part of h.parts){
     mesh.setMatrixAt(n,part[0]);mesh.setColorAt(n++,part[1])
    }
    if(h.dir===dir)active.push(h)
   }
   mesh.count=n
   mesh.instanceMatrix.needsUpdate=true
   dots.geometry.setDrawRange(0,active.length)
   lastLo=lo;lastHi=hi;lastDir=dir
  }
  let changed=refresh
  for(let i=0;i<active.length;i++){
   const h=active[i],state=nose<h.s?0:2
   if(!refresh&&state===h.state)continue
   h.state=state
   const p=h.lenses[state].p
   position.setXYZ(i,p.x,p.y,p.z)
   normalXZ.setXY(i,-h.r.z,h.r.x)
   aspect.setX(i,state?-h.k:h.k)
   for(let j=0;j<=2;j+=2){
    color.setHex(j===state?(j?0xff2e14:0x2bf698):0x192026)
    for(let k=0;k<5;k++)mesh.setColorAt(h.offset+h.lenses[j].index+k,color)
   }
   changed=true
  }
  if(changed)mesh.instanceColor.needsUpdate=normalXZ.needsUpdate=position.needsUpdate=aspect.needsUpdate=true
 }
 return {update,dispose(){
  scene.remove(mesh,dots);mesh.dispose()
  for(const m of [mesh,dots]){m.geometry.dispose();m.material.dispose()}
 }}
}
