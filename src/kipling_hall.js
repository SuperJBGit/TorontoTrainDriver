// Kipling TTC from the Milton line. Vik Pahwa's railway-side view, 31 Jan 2017,
// shows the plain wall, glass, Y-shaped piers and pale concrete shells.
// Station Fixation (Kipling, 2014) counts 20 arches and describes the unused
// ledge outside. Heights inside the mapped envelope and the curve are estimates.
import * as THREE from 'three'
import {MB} from './util.js'
import {U,snowy} from './materials.js'
import {Frame,glassMat,PALE,GL} from './station_kit.js'

// The SE edge of -25,-2 #13 runs 197.9 m along (east,north) from
// (-12525.5,-858.9) to (-12396.1,-709.2). The hall #11 backs onto this
// ledge from a=-89.8 to +98.9, 18.8 to 22.6 m in from the edge.
// Keep the separate eastern block #12 and the bus terminal to the SW.
const X=-12460.8,N=-784.05,dx=129.4,dn=149.7
const count=20,width=188.6/count,h=width/2,start=-89.8,centre=start+10*width
const floor=48.35,spring=50.94,crown=52.9,front=-3.85,rear=-18.6
const frame=[.036,.045,.046],concrete=[.55,.565,.56],liner=[.35,.36,.37],roof=[.32,.30,.27]
export function ttcOutline(t,b){
  if(t.i!==-25||t.j!==-2||b[0]!==440||b[2])return false
  const q=b[3]
  return b[1]===89&&q.length===24&&q[0]===-236&&q[1]===1515||
    b[1]===55&&q.length===16&&q[0]===-77&&q[1]===1669
}

// One side faces the railway. Use the station glass shader, with only its
// outward face drawn, to avoid a second transparent pass for each window.
const glass=glassMat.clone()
glass.onBeforeCompile=glassMat.onBeforeCompile
glass.customProgramCacheKey=glassMat.customProgramCacheKey
glass.side=THREE.FrontSide

// The exposed ledge receives only scene light. Keep the fluorescent
// bounce behind the glazing, including on Light.
const outside=snowy(new THREE.MeshLambertMaterial({vertexColors:true}),.62,'kipBase')
const shells=snowy(new THREE.MeshLambertMaterial({vertexColors:true}),.62,'kipVault')
const snow=shells.onBeforeCompile
shells.onBeforeCompile=s=>{
  snow(s)
  s.uniforms.uN=U.night
  s.vertexShader='attribute float interior;varying float vRoom;\n'+s.vertexShader.replace(
    '#include <begin_vertex>','#include <begin_vertex>\nvRoom=interior;')
  s.fragmentShader='uniform float uN;varying float vRoom;\n'+s.fragmentShader.replace(
    '#include <emissivemap_fragment>',
    'totalEmissiveRadiance+=vec3(1.,.81,.56)*vColor.rgb*vRoom*uN*.64;')
}

function arch(n){
  const m=new MB(),pane=new MB()
  const rise=crown-spring,R=(h*h+rise*rise)/(2*rise),half=Math.asin(h/R)
  const lip=-2.37,back=rear-.15
  const pt=(i,z,d=0)=>{
    const a=(2*i/n-1)*half
    return [R*Math.sin(a),crown+R*(Math.cos(a)-1)-d,z]
  }
  const soffit=[]
  function lit(){
    for(let j=soffit.length;j<m.p.length/3;j++)soffit.push(0)
    soffit.push(255,255,255,255)
  }
  for(let i=0;i<n;i++){
    const j=i+1
    m.quad(pt(i,lip),pt(j,lip),pt(j,back),pt(i,back),roof)
    lit()
    m.quad(pt(i,front,.17),pt(i,back,.17),pt(j,back,.17),pt(j,front,.17),liner)
    m.quad(pt(i,lip,.17),pt(j,lip,.17),pt(j,lip),pt(i,lip),PALE)
    const l=pt(i,front,.165),r=pt(j,front,.165)
    pane.quad([l[0],floor,front],[r[0],floor,front],r,l,GL)
    m.quad(pt(i,lip,.17),pt(i,front,.17),pt(j,front,.17),pt(j,lip,.17),liner)
    // close the back under each shell
    m.quad([l[0],spring-.22,back],pt(i,back),pt(j,back),[r[0],spring-.22,back],concrete)
    lit()
    m.quad([r[0],spring-.22,back+.03],pt(j,back+.03,.16),pt(i,back+.03,.16),[l[0],spring-.22,back+.03],liner)
  }
  lit()
  const wall=rear+.10
  m.quad([-h,floor,wall],[h,floor,wall],[h,spring-.18,wall],[-h,spring-.18,wall],liner)
  // Two half-piers meet at the shared valley. Each flares below the rim.
  for(const s of [-1,1]){
    // Match the pier head to the faceted vault at each quality.
    const x=s*h,edge=x-s*.21,tip=x-s*1.64,z=lip-.14
    let top=spring
    for(let i=0;i<n;i++){
      const a=pt(i,0,.14),b=pt(i+1,0,.14)
      if(tip>=a[0]&&tip<=b[0])top=a[1]+(b[1]-a[1])*(tip-a[0])/(b[0]-a[0])
    }
    const face=(...p)=>m.quad(...(s<0?p.reverse():p),concrete)
    face([edge,floor,z],[x,floor,z],[x,49.61,z],[edge,49.61,z])
    face([edge,49.61,z],[x,49.61,z],[x,spring-.13,z],[tip,top,z])
    face([edge,floor,front],[edge,floor,z],[edge,49.61,z],[edge,49.61,front])
    face([edge,49.61,front],[edge,49.61,z],[tip,top,z],[tip,top,front])
  }
  for(const x of [-h/2,0,h/2]){
    let top=crown-.17
    for(let i=0;i<n;i++){
      const a=pt(i,0,.17),b=pt(i+1,0,.17)
      if(x>=a[0]&&x<=b[0])top=a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])
    }
    m.box(x,(floor+top)/2,front+.041,.085,top-floor,.09,frame)
  }
  m.box(0,50.52,front+.064,width-.48,.10,.09,frame)
  m.box(0,floor+.088,front+.055,width-.48,.176,.11,frame)
  const geo=m.geo(),a=new Uint8Array(m.p.length/3)
  a.set(soffit)
  geo.setAttribute('interior',new THREE.BufferAttribute(a,1,true))
  return [geo,pane.geo()]
}

export function kiplingHall(B,g,ox,oz,quality){
  const F=new Frame(dx,-dn,X-ox,-N-oz)
  // Retaining wall, the narrower rail-side ledge and its projecting coping.
  const base=new MB()
  const block=(x,z,w,d,lo,hi,c)=>F.box(base,x,z,(lo+hi)/2,w,hi-lo,d,c)
  block(centre,-11.9,count*width,13.4,40,floor,concrete)
  block(0,-2.6,197.8,5.2,40,floor-.09,concrete)
  block(0,-2.52,197.96,5.48,floor-.09,floor+.07,PALE)
  block(centre,rear-.08,188.6,.33,floor,spring-.18,liner)
  // The central 155 m of #11 steps back another four metres.
  block(9.7,-20.64,155.1,3.95,40,spring-.26,concrete)
  for(const x of [start+.12,start+188.6-.12])
    block(x,(front+rear)/2,.24,front-rear,floor,spring-.17,concrete)
  const ledge=new THREE.Mesh(base.geo(),outside)
  ledge.name='Kipling TTC ledge'
  ledge.castShadow=ledge.receiveShadow=true
  g.add(ledge)
  // Lamps stay with the other station lamps, including at night.
  for(let i=0;i<count;i++){
    const a=start+(i+.5)*width
    F.box(B.lamps,a,front-2,52.06,5.6,.15,.30,[1.55,1.36,1.04])
    F.box(B.lamps,a,front-8,51.95,5.6,.15,.30,[1.55,1.36,1.04])
  }
  let level,meshes
  function setQuality(q){
    if(level===q)return
    level=q
    const shapes=arch(4+2*Math.min(q,2))
    if(meshes){
      meshes.forEach((m,i)=>{m.geometry.dispose();m.geometry=shapes[i];m.computeBoundingSphere()})
      return
    }
    meshes=shapes.map((shape,k)=>{
      const mesh=new THREE.InstancedMesh(shape,k?glass:shells,count)
      mesh.name=k?'Kipling TTC glass':'Kipling TTC vaults'
      mesh.castShadow=mesh.receiveShadow=!k
      for(let i=0;i<count;i++){
        const matrix=new THREE.Matrix4().makeRotationY(F.ang)
        mesh.setMatrixAt(i,matrix.setPosition(...F.P(start+(i+.5)*width,0,0)))
      }
      mesh.computeBoundingSphere()
      g.add(mesh)
      return mesh
    })
  }
  setQuality(quality)
  return setQuality
}
