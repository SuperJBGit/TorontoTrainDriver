import * as T from 'three'
import {MB} from '../util.js'
import {amb,dark} from './light.js'
import {sheen,outsideFirst} from './sheen.js'

// https://www.metrolinx.com/en/news/finch-west-lrt-is-now-open (6500)
// https://www.ttc.ca/All-public-meetings/advisory-committee-on-accessible-transit---acat/2019/Meeting-348-Oct-31
// https://en.wikipedia.org/wiki/Alstom_Citadis_Spirit
// Seven double doors per side. Module cuts, door centres, cab profile and
// equipment placement estimated. Track height is zero, +Z points forward.
export const pitch=48.4,top=.35,edge=1.4
export const doors=[-19.6,-13.1,-6,1.9,8.1,13.1,19.6]
const cuts=[24.2,10.4,-1.6,-10.4,-24.2]
const [white,pearl,sill,shadow,ink,tyre,glass,sky,red,light,amber,yellow,seat]=
 [0xf0f2f1,0xc7cecf,0x888f91,0x42484d,0x14181b,0x25292a,0x263745,0x506573,0xbf202a,0xfffee0,0xffac29,0xf9c746,0x406578].map(c=>new T.Color(c).toArray())

export function section(i,mat,layout){
 const {cuts:bounds,doors:centres,nose:front}=layout??{cuts,doors,nose}
 const g=new T.Group(),m=new MB(),box=m.box.bind(m)
 const a=bounds[i],b=bounds[i+1],mid=(a+b)/2,h=(a-b)/2
 const end=i===0?1:i===bounds.length-2?-1:0
 const lo=-h+(end===-1?2.35:.29),hi=h-(end===1?2.35:.29),z=(hi+lo)/2,L=hi-lo
 const local=centres.filter(d=>d<a&&d>b).map(d=>d-mid)
 g.name='Module '+(i+1)
 box(0,.255,z,2.53,.2,L,shadow)
 box(0,.337,z,2.62,.046,L,sill)
 box(0,2.83,z,2.56,.23,L,pearl)
 box(0,3.16,z,2.28,.52,L-.15,sill)
 for(let k=-1;k<=1;k+=2){
  box(k*1.253,3.17,z,.045,.59,L,white)
  box(k*1.303,2.61,z,.055,.46,L,ink)
  box(k*1.3,2.895,z,.06,.09,L,white)
  box(k*1.314,.225,z,.035,.21,L,pearl)
  let from=lo
  for(const to of [...local.map(d=>d-.72),hi]){
   const span=to-from,c=(from+to)/2
   box(k*1.283,.74,c,.078,.78,span,white)
   box(k*1.305,1.77,c,.04,1.42,span,ink)
   const n=Math.max(1,Math.ceil(span/2.25))
   for(let j=0;j<n;j++){
    const w=span/n,u=from+(j+.5)*w
    box(k*1.329,1.79,u,.018,1.2,w-.13,glass)
    box(k*1.341,2.21,u,.009,.28,w-.17,sky)
    box(k*1.34,1.325,u,.008,.046,w-.17,shadow)
    box(k*1.332,.416,u,.015,.045,w-.03,sill)
   }
   from=to+1.44
  }
  for(const d of local){
   box(k*1.25,.367,d,.2,.025,1.47,yellow)
   for(const q of [-1,1]){
    box(k*1.27,1.39,d+q*.73,.12,2.07,.055,tyre)
    box(k*.94,1.45,d+q*.87,.035,2.15,.035,yellow)
    box(k*.84,.69,d+q*1.17,.49,.18,.44,seat)
   }
   box(k*1.34,2.556,d,.02,.065,.19,amber)
  }
  // Plug doors move out, then split to the sides.
  for(const d of local)for(const q of [-1,1]){
   const leaf=new MB(),u=d+q*.355
   leaf.box(k*1.317,1.385,u,.052,2.02,.701,ink)
   leaf.box(k*1.348,1.69,u,.014,1.16,.546,glass)
   leaf.box(k*1.357,2.1,u,.007,.24,.53,sky)
   leaf.box(k*1.35,.731,u,.022,.654,.62,pearl)
   leaf.box(k*1.366,1.188,u+q*.22,.02,.09,.08,yellow)
   leaf.box(k*1.354,.418,u,.024,.046,.67,tyre)
   const part=new T.Mesh(leaf.geo(),mat)
   part.name='Leaf';part.userData={side:k,dir:q,door:d+mid};g.add(part)
  }
 }
 for(const u of [lo+1.6,hi-1.6]){
  box(0,3.45,u,1.9,.12,2.1,shadow)
  for(let n=-5;n<=5;n++)box(0,3.525,u+n*.16,1.83,.035,.075,sill)
 }
 // Recessed wheel sets behind the low side skirt.
 if(!layout||i%2===0)for(const u of [-.91,.91])for(const k of [-1,1]){
  const centre=u+(end?end*(layout?.bogie??2.58):0)
  for(let j=0;j<16;j++){
   const point=t=>[k*1.05,.305+.302*Math.sin(t),centre+.302*Math.cos(t)]
   m.quad(point(j*Math.PI/8),point((j+1)*Math.PI/8),[k*1.05,.305,centre],[k*1.05,.305,centre],tyre)
  }
 }
 let panStart,panEnd
 if(i===(layout?.pantograph??1)){
  panStart=m.p.length
  const arm=(x,y,z,Y,Z)=>{
   m.quad([x,y,z],[x,y+.08,z],[x,Y+.08,Z],[x,Y,Z],shadow)
   m.quad([x-.04,y,z],[x+.04,y,z],[x+.04,Y,Z],[x-.04,Y,Z],ink)
  }
  for(const x of [-.36,.36]){
   arm(x,3.5,-1.2,4.38,1)
   arm(x,4.38,1,5.36,-.72)
   box(x,5.38,-.72,.06,.16,.52,tyre)
  }
  for(const q of [-1,1])box(0,5.475,-.72+q*.19,1.63,.05,.06,shadow)
  panEnd=m.p.length
 }
 if(end)front(m,h,end)
 const mesh=new T.Mesh(m.geo(),mat)
 if(panEnd&&layout?.collector)g.userData.contact=layout.collector(mesh.geometry,panStart,panEnd)
 g.add(mesh)
 return g
}

function nose(m,h,e){
 // Taper in plan and rake the windscreen back to the roof brow.
 const rows=[[.14,.31,1.01],[.35,.1,1.13],[.72,0,1.15],[1.04,.036,1.15],
  [1.24,.09,1.13],[2.56,.68,1.06],[2.94,.85,1.05],[3.14,1.03,1.02],[3.42,1.31,.98]]
 const bands=[shadow,white,white,ink,glass,ink,white,pearl]
 function ring([y,r,w]){
  const half=y>2.94?1.27:1.315
  return [[-half,2.36],[-half,r+.58],[-w,r+.145],[-w*.76,r],[w*.76,r],[w,r+.145],[half,r+.58],[half,2.36]]
   .map(([x,d])=>[x,y,e*(h-d)])
 }
 for(let j=1;j<rows.length;j++){
  const a=ring(rows[j-1]),b=ring(rows[j])
  for(let k=0;k<7;k++){
   const color=j===5&&k!==3?(k===0||k===6?glass:ink):bands[j-1]
   m.quad(a[k],a[k+1],b[k+1],b[k],color)
  }
 }
 for(const row of [rows[0],rows.at(-1)]){
  const r=ring(row)
  for(let i=1;i<7;i++)m.quad(r[i],r[i+1],r[0],r[0],pearl)
 }
 const box=(x,y,d,w,t,l,c)=>m.box(x,y,e*(h-d),w,t,l,c)
 box(0,.672,.002,1.56,.023,.025,sill)
 box(0,.355,.087,1.96,.031,.025,sill)
 box(0,.323,.093,1.62,.135,.11,tyre)
 box(0,.47,.047,.55,.18,.08,shadow)
 box(0,.53,.005,.36,.06,.025,ink)
 for(const k of [-1,1]){
  const lens=(x,y,d,w,t,c)=>m.box(k*x,y,e*(h-d),w,t,.036,c,k*e*.39)
  lens(.924,.901,.065,.421,.243,ink)
  lens(.924,.935,.039,.323,.046,e>0?light:red)
  lens(.883,.855,.023,.166,.057,e>0?light:red)
  lens(1.052,.854,.092,.064,.055,amber)
  for(let n=0;n<5;n++)box(k*1.317,.65+n*.056,1.79,.01,.022,.53,sill)
  box(k*1.324,2.46,1.78,.11,.16,.36,tyre)
  box(k*1.34,2.44,1.599,.082,.085,.025,glass)
 }
 box(0,1.337,.121,1.43,.026,.042,ink)
 m.quad([-.5,1.17,e*(h-.05)],[-.46,1.17,e*(h-.05)],[.43,1.67,e*(h-.265)],[.39,1.67,e*(h-.265)],ink)
}

export function sign(g,e,h=6.9,number=6500,line=6){
 if(typeof document==='undefined')return
 const canvas=document.createElement('canvas')
 canvas.width=512;canvas.height=96
 const ctx=canvas.getContext('2d'),map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 const display=new T.Mesh(new T.PlaneGeometry(1.55,.295),new T.MeshBasicMaterial({map}))
 display.position.set(0,2.731,e*(h-.733))
 display.rotation.order='YXZ'
 display.rotation.y=e>0?0:Math.PI
 display.rotation.x=-.421
 g.add(display)
 const fleet=document.createElement('canvas')
 fleet.width=512;fleet.height=96
 const print=fleet.getContext('2d')
 print.fillStyle='#22303a'
 print.font='bold 48px Arial';print.fillText(String(number),12,68)
 print.fillStyle='#167647';print.font='bold 34px Arial';print.fillText('METROLINX',252,64)
 const lettering=new T.CanvasTexture(fleet)
 lettering.colorSpace=T.SRGBColorSpace
 const decal=new T.Mesh(new T.PlaneGeometry(1.4,.258),new T.MeshBasicMaterial({map:lettering,transparent:true,depthWrite:false}))
 decal.position.set(0,.874,e*(h-.005))
 decal.rotation.order='YXZ'
 decal.rotation.y=e>0?0:Math.PI
 decal.rotation.x=-.116
 g.add(decal)
 let last
 return name=>{
  if(name===last)return
  last=name
  ctx.fillStyle='#101317';ctx.fillRect(0,0,512,96)
  ctx.fillStyle='#ffb739';ctx.font='bold 58px monospace';ctx.textAlign='center'
  ctx.fillText(line+' '+name.toUpperCase(),256,69,490)
  map.needsUpdate=true
 }
}
export function joint(mat){
 const m=new MB()
 m.box(0,1.75,0,2.32,2.98,.67,tyre)
 for(let n=-3;n<=3;n++)m.box(0,1.75,n*.086,2.45,3.08,.039,shadow)
 return new T.Mesh(m.geo(),mat)
}
export function citadis(scene,pos,signal,data){
 const train=new T.Group(),mat=tramMaterial(scene)
 train.name='Citadis 6500';train.visible=false
 const units=[0,1,2,3].map(i=>section(i,mat))
 for(const g of units)for(const p of g.children)if(p.userData.dir)p.userData.index=doors.findIndex(u=>Math.abs(u-p.userData.door)<.001)
 const ends=[sign(units[0],1),sign(units[3],-1)]
 const joints=[joint(mat),joint(mat),joint(mat)]
 const axes=cuts.map(()=>new T.Vector3())
 train.add(...units,...joints);scene.add(train);outsideFirst(train)
 signal.addEventListener('abort',()=>{
  scene.remove(train)
  train.traverse(m=>{
   if(!m.isMesh)return
   m.geometry.dispose()
   if(m.material!==mat){m.material.map?.dispose();m.material.dispose()}
  })
  mat.dispose()
 },{once:true})
 return (camera,t,west,active,opening=0,offset=0,oppositeIndex,route)=>{
  train.visible=false
  if(!active||!route)return false
  const s=t.s-pitch/2
  const st=route.stops[oppositeIndex]??route.stops.find(a=>Math.abs(s-a.s)<76)
  if(!st&&oppositeIndex===undefined)return false
  train.visible=true
  const mask=opening?st?.doorMask?.(t.s):0
  const side=st?.side==='right'?1:-1
  for(let i=0;i<axes.length;i++)axes[i].fromArray(pos(0,0,s+cuts[i]))
  for(let i=0;i<4;i++){
   const g=units[i],front=axes[i],back=axes[i+1]
   g.position.lerpVectors(front,back,.5)
   g.lookAt(front)
   g.scale.z=front.distanceTo(back)/(cuts[i]-cuts[i+1])
   for(const p of g.children){
    const {side:x,dir}=p.userData
    if(!dir)continue
    const allowed=mask===undefined||mask&(1<<p.userData.index)
    const u=x===-side&&allowed?Math.min(1,Math.max(0,opening)):0
    p.position.set(x*.074*Math.min(1,7*u),0,dir*.724*Math.max(0,(u-.12)/.88))
   }
   if(i){
    const link=joints[i-1]
    link.position.copy(front)
    link.quaternion.slerpQuaternions(units[i-1].quaternion,g.quaternion,.5)
   }
  }
  for(const set of ends)set?.(route.stops.at(-1).name)
  if(oppositeIndex!==undefined)return true
  const eye=st.s+27.15,aim=Math.min(st.s+19.3,t.s-4)
  const edge=st.platform==='centre'?Math.min(3.36,(st.gap??7)/2-.35):3.36
  camera.position.set(...pos(side*edge,2.02,eye))
  camera.lookAt(...pos(side*-.4,1.82,aim))
  camera.rotateY(offset)
  return true
 }
}

export function tramMaterial(scene){
 const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 // Baked shading works in the unlit route scenes as well as outdoors.
 mat.onBeforeCompile=shader=>{
  shader.uniforms.uAmb={value:amb};shader.uniforms.uDark=dark
  shader.vertexShader='varying vec3 cPos,cNormal;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n cPos=position;cNormal=normal;')
  shader.fragmentShader='uniform vec3 uAmb;uniform float uDark;varying vec3 cPos,cNormal;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float side=abs(cNormal.x);
   float y=cPos.y;
   float shade=.54+.44*smoothstep(.16,2.92,y)-.12*side;
   vec3 base=diffuseColor.rgb;
   if(base.b>base.r*1.7 && base.b>.04 && y>1.16 && y<2.64){
    float glint=smoothstep(1.22,2.62,y);
    float band=smoothstep(.88,1.,cos(1.45*(cPos.z*side+cPos.x)+y*.9));
    diffuseColor.rgb=base*.65+vec3(.062,.088,.102)*(glint+.19*band);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.55,.40)*(.5+.5*smoothstep(1.2,2.5,y)),uDark*.85*smoothstep(.55,.8,side));
   }else if(base.b>.55 && base.r>.45){
    diffuseColor.rgb*=shade*uAmb;
   }else if(max(base.r,base.g)<.8)diffuseColor.rgb*=uAmb;
  `)
  // glass, the black panels between and the white paint, told apart by their colour
  sheen(shader,scene,{pos:'cPos',norm:'cNormal',floor:top,from:edge,kinds:`if(paint.b>paint.r*1.7&&hi>.04&&hi<.2)gloss=1.-.6*uDark;else if(hi<.02)gloss=.28;else if(paint.b>.55&&paint.r>.45)gloss=.3;`})
 }
 return mat
}

// Platform spans are measured on the first alignment. Project both edges of
// each doorway onto that alignment and exclude the sloped access ramp.
// doors count from the middle of the whole train, half: from there to its nose.
export const platformDoors=(doors,half)=>(routes,street)=>{
 for(const [d,route] of routes.entries())for(const st of route.stops){
  const p=street.platforms.find(p=>p.stop===st.index&&p.dirs.includes(d))
  if(!p)continue
  const lo=p.a+(p.ramp<0?p.len:0),hi=p.b-(p.ramp>0?p.len:0)
  function level(s){
   if(d){
    const [x,,z]=route.pos(0,0,s)
    s=street.locate(x,z,12).s
   }
   return s>=lo&&s<=hi
  }
  let last,mask,count
  st.doorMask=nose=>{
   if(last===nose)return mask
   last=nose;mask=0;count=0
   for(const [i,offset] of doors.entries()){
    const s=nose-half+offset
    if(level(s-.72)&&level(s+.72)){mask|=1<<i;count++}
   }
   return mask
  }
  st.doorCount=nose=>{
   st.doorMask(nose)
   return count===doors.length?'':count+'/'+doors.length
  }
 }
}
citadis.bindPlatforms=platformDoors(doors,pitch/2)
