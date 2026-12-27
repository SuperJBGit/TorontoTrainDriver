import {MUSEUM_PANEL} from './museum.js'
import {ALLEN} from './outside.js'
import {line2Signals} from './line2signals.js'
import {windEnabled,updateWind} from '../wind.js'
import {waitingArea,platformEnd} from './waiting.js'
import {access} from './shepAccess.js'
import {profile} from './profile.js'
import {slice,beside,oncoming,snowed,air,lampsAt,spill} from './lineScene.js'
import {nearestTram} from './finchmeet.js'
import {sunShades} from '../sun_shade.js'
import {kitMaterials,bands} from './stationKit.js'
import {surroundings,prepare} from './surroundings.js'
import {treeCut} from '../world.js'
import {bare,first} from './warm.js'
import {sun,amb,outdoors,lampLight,halo,grass} from './light.js'
import {opposing,trafficProfile,otherTrack} from './traffic.js'
import {riders} from './riders.js'
import {desk} from './cab.js'
import {rocket} from './rocket.js'
import {roof} from './architecture.js'
import {finishes,stationDetails} from './stations.js'
import {BRIDGE_FLOOR,BRIDGE_PAD,amber,PEBBLE,TIES,RUST,powerRails,trackbed,section,portal,bore,boreSignal,concrete,oppositeApproach} from './infrastructure.js'
import * as T from 'three'
import * as T1 from './t1.js'
import {points,stops,westX,carPitch} from './service.js'
const length=stops.at(-1).s
const path=new T.CatmullRomCurve3(points.map(([lat,lon])=>new T.Vector3((points[0][0]-lat)*111150,0,(points[0][1]-lon)*80450)))
path.arcLengthDivisions=3000
const cache=new Map()
function axis(s){
 if(cache.size>11000)cache.clear()
 if(!cache.has(s)){
  const u=T.MathUtils.clamp(s/length,0,1),dir=path.getTangentAt(u)
  const center=path.getPointAt(u).addScaledVector(dir,s-u*length)
  cache.set(s,[center,new T.Vector3(-dir.z,0,dir.x)])
 }
 return cache.get(s)
}
function pos(x,y,s){
 const [p,r]=axis(s)
 return [p.x+x*r.x,y,p.z+x*r.z]
}
function label(name,tint,letters,line){
 const c=document.createElement('canvas');c.width=1024;c.height=128
 const ctx=c.getContext('2d')
 if(name==="Queen's Park")name=name.toUpperCase()
 const museum=name==='Museum'
 if(!museum){
  ctx.fillStyle='#10161b';ctx.fillRect(0,0,1024,128)
  if(letters||tint==='#dc483d'){ctx.fillStyle=tint;ctx.fillRect(0,0,1024,128)}
 }
 if(museum){name='MUSEUM';letters='#38282a';ctx.letterSpacing='12px'}
 ctx.fillStyle=letters??'#fff';ctx.font=museum?'84px Arial':name==='ST PATRICK'?'70px Arial':'bold 84px Arial';ctx.textAlign='center'
 ctx.fillText(name,512,99,945)
 if(line){ctx.fillStyle=line;ctx.fillRect(0,0,1024,11)}
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 return new T.MeshBasicMaterial({map,transparent:museum,depthWrite:!museum,side:T.FrontSide})
}
const legacy={pos,axis}
// in daylight as they are, without the painted light of the tunnels
const OPEN=new Set([BRIDGE_FLOOR,BRIDGE_PAD,PEBBLE,RUST,...TIES])
export function world(canvas,quality,signal,data=null,styles={}){
 // Lines 5 and 6 bring their own vehicle and street: {tram, avenue}
 const lrt=data?.kit
 const routes=data?[profile(data,0),profile(data,1)]:null
 if(routes)for(const [d,r] of routes.entries()){
  if(data.id==='1')r.allen=r.stops.filter(st=>['Wilson','Cedarvale','Eglinton West'].includes(st.name)).map(st=>st.s)
  r.half=data.cars*carPitch(data)/2
  r.id=data.id;r.out=!!data.out;r.beside=beside(r,routes[1-d])
  for(const st of r.stops){
   const a=r.pos(0,0,st.s),b=routes[1-d].pos(0,0,data.stops[st.index].s[1-d])
   st.gap=Math.max(3.4,Math.min(18,Math.hypot(a[0]-b[0],a[2]-b[2])))
  }
 }
 const beds=new Set(Object.values(styles).map(k=>k.bed).filter(b=>typeof b==='number'))
 let route=null
 const pos=(...args)=>(route??legacy).pos(...args),axis=s=>(route??legacy).axis(s)
 const renderer=new T.WebGLRenderer({canvas,antialias:true})
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(65,1,.05,280)
 // sun shadows on the street-level lines; weather.js decides when there are any
 if((lrt||data?.out)&&quality){renderer.shadowMap.enabled=true;scene.userData.shade={size:[0,1536,2048][quality],fresh:true,fixed:lrt?0:.25}}   // fixed: how dark light.js makes shade on Lines 1 and 2
 scene.userData.quality=quality;grass.value=quality
 const cab=desk(scene,camera,signal,data)
 // car: a data line's own {pitch,doors}; left out, the Toronto Rocket's.
 const updateRiders=riders(scene,pos,signal,data,routes,lrt?{...lrt.tram,stands:(...a)=>street.stands(...a)}:data?.train==='T1'?T1:undefined,camera.position)
 const lanes=routes&&[otherTrack(routes,false),otherTrack(routes,true)]
 let otherPos=lanes?.[1]
 const platformCamera=(lrt?lrt.tram.vehicle:rocket)(scene,pos,signal,data)
 // The avenue renders the second tram on its own surveyed alignment.
 const blocks=data?.id==='2'?line2Signals(scene,routes,data,styles):null
 const otherTrain=lrt?null:rocket(scene,data?(...a)=>otherPos(...a):pos,signal,data)
 const resize=()=>{renderer.setPixelRatio(Math.min(devicePixelRatio,[.82,1.25,1.75][quality]));renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.fov=innerWidth<innerHeight?78:64;camera.updateProjectionMatrix()}
 resize();addEventListener('resize',resize,{signal})
 scene.background=new T.Color(0x070b10);scene.fog=new T.FogExp2(0x070b10,.0105)
 const street=lrt?lrt.avenue(scene,camera,data,signal,routes):null
 const around=data?.out&&!lrt?surroundings(scene,camera,data,signal,routes,renderer):null
 const glazing=data?.id==='1'&&quality?roofGlass(quality):null
 const metal=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 const textures=finishes(!data,quality)
 // the sun's shadows of the trains, the driven one's too: a flat shape for every eight metres
 const shades=scene.userData.shade?sunShades(scene,80,.04,scene.userData.shade.fixed):null,turn=new T.Matrix4(),fore=new T.Vector3(),left=new T.Vector3(),high=new T.Vector3()
 /** at: the train's own way through space; nose: metres along it; out: is it outdoors there? */
 function shadow(at,nose,size,out){
  const n=Math.round(size/8),d=size/n,p=Array.from({length:n+1},(_,i)=>at(0,0,nose-i*d)),open=p.slice(1).map((_,i)=>out(nose-(i+.5)*d))
  for(let i=0;i<n;i++){
   if(!open[i])continue
   const a=p[i],b=p[i+1]
   fore.set(a[0]-b[0],a[1]-b[1],a[2]-b[2]);const l=fore.length();fore.divideScalar(l)
   left.crossVectors(fore,camera.up).normalize();high.crossVectors(left,fore)
   shades.add(turn.makeBasis(fore,high,left).setPosition((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2),l/2,lrt?1.3:1.5,3.5,1,!!open[i-1],!!open[i+1])
  }
 }
 // The liner uses world-space texture so the train passes a stationary
 // surface. A camera-relative pool of light reveals joints in the dark.
 const grain=new Uint8Array(256*256)
 let seed=48
 for(let n=0;n<grain.length;n++){seed=(seed*16807)%2147483647;grain[n]=seed%256}
 const noise=new T.DataTexture(grain,256,256,T.RedFormat)
 noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.generateMipmaps=true
 noise.minFilter=T.LinearMipMapLinearFilter;noise.magFilter=T.LinearFilter;noise.needsUpdate=true
 const eyeAt={value:new T.Vector3(0,2.3,0)}   // the eye, measured along the track
 const glare=quality>1&&!lrt?new T.PointsMaterial({size:1.9,map:halo(),alphaMap:null,vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false}):null
 if(glare)glare.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_particle_fragment>','diffuseColor.rgb*=texture2D(map,gl_PointCoord).r*vNear;');s.fragmentShader='varying float vNear;\n'+s.fragmentShader
  // drawn as if a metre nearer, so that the wall behind does not cut it off; gone where it would fill the view
  s.vertexShader='varying float vNear;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nfloat far=length(mvPosition.xyz);vNear=smoothstep(2.,9.,far);gl_Position=projectionMatrix*vec4(mvPosition.xyz*max(.1,1.-1.3/far),1.);')}
 metal.onBeforeCompile=shader=>{
  shader.uniforms.grainMap={value:noise};shader.uniforms.uEye=eyeAt
  shader.vertexShader='attribute vec3 localTrack; attribute vec4 lampAt; varying vec3 vTrack; varying vec4 vLamp; varying vec3 vCamSpace;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvTrack=localTrack;vLamp=lampAt;vCamSpace=(modelViewMatrix*vec4(position,1.)).xyz;')
  shader.fragmentShader=lampLight(quality)+'uniform vec3 uEye; uniform sampler2D grainMap; varying vec3 vTrack; varying vec4 vLamp; varying vec3 vCamSpace;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 uvG=vec2(vTrack.x+vTrack.y*.73,vTrack.z+vTrack.y*.41);
    float grain=texture2D(grainMap,uvG*.51).r-.5;
    float patches=${quality?'texture2D(grainMap,uvG*.032).r-.5':'0.'};
    float d=length(vCamSpace);
    float beam=exp(-.009*(d-11.)*(d-11.))*(1.-smoothstep(.8,4.4,vTrack.y));
    float foot=1.-smoothstep(0.,2.,abs(vTrack.x));
    vec3 lightTint=vec3(.82,.88,.96);
    // Unlit panels carry their smooth finish in the unused fourth lamp component.
    if(vLamp.z==0. && vLamp.w>2.5){
     float seam=abs(fract(vTrack.z+.5)-.5);
     diffuseColor.rgb*=.84+.16*smoothstep(0.,.019,seam);
    }else if(vLamp.z==0. && vLamp.w>1.5){
     // Enamel. Following local track height keeps the joints continuous
     // around each curved wall, without putting geometry at every seam.
     float y=vTrack.y;
     float dz=abs(fract(vTrack.z*.75+.5)-.5)/.75;
     float dy=min(abs(y-1.42),abs(y-3.93));
     float edge=min(dz,dy);
     float px=max(.004,.5*fwidth(vTrack.z));
     float joint=(1.-smoothstep(.0,.009+px,edge))*min(1.,.012/px);
     float sheen=exp(-18.*(y-2.18)*(y-2.18))+.65*exp(-36.*(y-3.82)*(y-3.82));
     diffuseColor.rgb=(diffuseColor.rgb+vec3(.061,.067,.059)*sheen*${quality>1?'1.3':'1.'})*(1.-.53*joint);
    }else diffuseColor.rgb*=1.+(grain*.32+patches*.15)*(vLamp.z==0. && vLamp.w>.5 ? .25 : 1.);
    ${quality?`if(vLamp.z>120.){   // a polished platform: the lamp bands over it, mirrored; sharper and brighter on High
     float up=max(uEye.y-vTrack.y,.05),t=(vLamp.w*.05-vTrack.y)/up,X=vTrack.x+(vTrack.x-uEye.x)*t+grain*${quality>1?'.12':'.05'}*t,w=${quality>1?'.13+.07':'.3+.14'}*t;
     vec2 e=(vLamp.xy*.15-X)/w;float low=1.-up/max(length(uEye-vTrack),.05);
     diffuseColor.rgb+=vec3(.95,.93,.87)*(exp(-e.x*e.x)+exp(-e.y*e.y))*(vLamp.z-121.)/6.*(.12+.5*low*low)*${quality>1?'.8':'.45'};
    }else `:''}if(vLamp.z!=0.&&vLamp.z<120.){   // in a tunnel: the pools of light under its lamps, and the dark between them
     float every=floor(abs(vLamp.z)+.5);vec3 n=vec3(0.),v=n;
     ${quality>1?`n=normalize(cross(dFdx(vTrack),dFdy(vTrack)));v=uEye-vTrack;if(dot(n,v)<0.)n=-n;v=normalize(v);
     n=normalize(n+vec3(grain,patches,-grain)*.14);`:''}
     diffuseColor.rgb*=vLamp.w*.01+1.2*lampLight(vLamp.xy*.15-vTrack.x,(every>14.?3.1:3.58)-vTrack.y,vTrack.z,every,.9,vLamp.z<0.,n,v);
    }
    diffuseColor.rgb+=beam*lightTint*(.013+diffuseColor.rgb*.41)*(.55+foot*.45);
  `)
 }
 // the finishes too (the yellow edge, tiles); names, posters and signs are lit
 if(around){outdoors(metal,'metal','sky');Object.values(textures).flat().forEach(m=>outdoors(m,'finish',true))}
 const names=lrt?[]:data?data.stops.map(st=>{const k=styles[st.look]??{};return label(k.platformName??st.name,k.board??k.trim??'#252525',k.board?'#fff':k.letters??'#fff',k.line)}):stops.map(st=>label(st.name,'#c623bb'))
 const kit=data&&!lrt?kitMaterials(data,styles):null
 if(kit)kit.quality=quality
 const kitMats=kit?[...kit.names,kit.sheet]:[]
 const exit=label('EXIT   ↗','#dc483d')
 const west=label('←  Sheppard-Yonge   4','#b300b3')
 const signs=label('→  Don Mills     /     4','#c623bb')
 let reverse=false,passer=null
 const chunks=new Map()
 // A shader built when its material first shows costs up to a second in mid-drive. Build them all
 // before the first frame, hidden trains and surroundings included. Logs are for development only:
 // reading one makes the browser wait for the graphics card.
 renderer.debug.checkShaderErrors=import.meta.env.DEV
 const swatch=bare(new T.PlaneGeometry(1,1)),warm=new T.Group();warm.visible=false
 if(!lrt)for(const mat of [metal,names[0],...kitMats.slice(0,1),...kitMats.slice(-1),...Object.values(textures).flat()])warm.add(new T.Mesh(swatch,mat))
 if(glazing)warm.add(new T.Mesh(swatch,glazing))
 // Lamp points use gl_PointCoord. The plane's UVs select a different
 // shader variant, leaving the real lamp program cold until the first tunnel.
 const lampSample=glare?new T.BufferGeometry():null
 if(glare){
  lampSample.setAttribute('position',new T.Float32BufferAttribute([0,0,0],3))
  lampSample.setAttribute('color',new T.Float32BufferAttribute([0,0,0],3))
  warm.add(new T.Points(lampSample,glare))
 }
 scene.add(warm)
 let ready=false
 signal.addEventListener('abort',()=>{
  for(const g of chunks.values())g.children.forEach(m=>m.geometry.dispose())
  const materials=new Set([metal,...names,...kitMats,exit,west,signs,...Object.values(textures).flat()])
  for(const mat of materials){mat.map?.dispose();mat.dispose()}
  glare?.map.dispose();glare?.dispose()
  glazing?.dispose()
  blocks?.dispose()
  lampSample?.dispose();swatch.dispose();noise.dispose();chunks.clear();cache.clear()
  renderer.dispose();renderer.forceContextLoss()
 },{once:true})
 // One piece of 64 m, made a slice at a time: each call of the function returned does a little, until it returns true.
 function build(k){
  const group=new T.Group(),verts=[],local=[],rgb=[],idx=[]
  const colors=new Map(),decals=new Map(),glow=[],shine={p:[],c:[]}
  let shift=0,lamps=null,shiny=null
  function quad(a,b,c,d,color,endLight=1,enamel=false){
   const n=verts.length/3
   // Retain the normal gravel shader and snow flag on the driven bed.
   const tint=color===PEBBLE&&route?.allen&&a[2]>=route.allen[0]&&a[2]<route.allen[1]
    ?(Math.abs(b[0]-a[0])>4?ALLEN.stone:ALLEN.bed):color
   if(!colors.has(tint))colors.set(tint,new T.Color(tint).toArray())
   const cc=colors.get(tint),plain=OPEN.has(color)||beds.has(color)
   // a lamp itself, a signal and the tops of the rails keep their brightness
   const own=!lamps||Math.max(...cc)>.45
   // the top of a platform: which lamp bands it mirrors, how well and from how high (see bands)
   const top=shiny&&Math.abs(a[1]-1.05)<.002&&Math.abs(c[1]-1.05)<.002&&Math.abs(c[0]-a[0])>1
   for(const p of [a,b,c,d]){
    if(top)glow.push(shiny.x[0],shiny.x[1],121+Math.round(6*shiny.k),shiny.h)
    else if(color===0xe6e4da)glow.push(0,0,0,3)
    else if(enamel)glow.push(0,0,0,2)
    else if(color===MUSEUM_PANEL)glow.push(0,0,0,1)
    else if(own)glow.push(0,0,0,0)
    else glow.push(lamps.x[0],lamps.x[1],lamps.every,lamps.dark[0]+(lamps.dark[1]-lamps.dark[0])*Math.max(0,Math.min(1,(p[2]-lamps.s+2)/4)))
    verts.push(...pos(p[0]+shift,p[1],p[2]));local.push(...p)
    // 2 more red: gravel, see light.js
    if(plain){rgb.push(cc[0]+(color===PEBBLE?2:0),cc[1],cc[2]);continue}
    const [x,y,z]=p
    let shade=cc[0]>.85?1:Math.min(1,.53+.13*Math.max(0,y)+.075*Math.cos(z*.3927))
    if(endLight!==1&&(p===c||p===d))shade*=endLight
    if(y<.12&&Math.abs(x)<1.5&&color!==0xfcffff&&color!==0xbdc7ce){
     shade*=.64+.18*Math.cos(z*.3927)
    }
    rgb.push(cc[0]*shade,cc[1]*shade,cc[2]*shade)
   }
   idx.push(n,n+1,n+2,n,n+2,n+3)
  }
  // One transparent mesh per visible chunk of the Yorkdale vault.
  if(glazing)quad.glass=(...corners)=>{
   let q=decals.get(glazing)
   if(!q){q={p:[],uv:[],indices:[]};decals.set(glazing,q)}
   const n=q.p.length/3
   for(const p of corners)q.p.push(...pos(...p))
   q.uv.push(0,0,1,0,1,1,0,1)
   q.indices.push(n,n+1,n+2,n,n+2,n+3)
  }
  const bayNear=0x716456,bayFar=0x5b5146
  function box(x,y,s,w,h,l,col,side=col,dx=0){
   // dx is the lateral change between the two ends of a rail.
   const a=x-w/2-dx/2,b=a+w,c=y-h/2,d=y+h/2,e=s-l/2,f=s+l/2
   if(y===-.23&&w===2.27&&(col===bayNear||col===bayFar)){
    // Bayview slab tops. Darken the centre between the rails with
    // irregular edges, keeping the existing slab ends and side faces.
    const cut=z=>.27+.17*Math.sin(z*1.94)+.06*Math.cos(z*5)
    const ce=x+cut(e),cf=x+cut(f),de=x-cut(e+6),df=x-cut(f+6)
    const start=rgb.length
    quad([a,d,e],[de,d,e],[df,d,f],[a,d,f],col)
    quad([de,d,e],[ce,d,e],[cf,d,f],[df,d,f],col)
    quad([ce,d,e],[b,d,e],[b,d,f],[cf,d,f],col)
    for(const j of [1,2,4,5,6,7,8,11]){
     const n=start+j*3,shade=.65+.14*Math.sin(local[n+2]*1.4+local[n]*2)
     for(let u=0;u<3;u++)rgb[n+u]*=shade
    }
   }else quad([a,d,e],[b,d,e],[b+dx,d,f],[a+dx,d,f],col)
   quad([a,c,e],[a+dx,c,f],[b+dx,c,f],[b,c,e],side)
   for(const z of [a,b])quad([z,c,e],[z,d,e],[z+dx,d,f],[z+dx,c,f],side)
   quad([a,c,e],[a,d,e],[b,d,e],[b,c,e],col)
   quad([a+dx,c,f],[a+dx,d,f],[b+dx,d,f],[b+dx,c,f],col)
  }
  function sign(mat,x,y,s,w,turn,h=w/8,floor=false,cell){
   // One draw per material per chunk. Floor tiles and signs share their
   // parent texture but conform to the local tangent of the track.
   let q=decals.get(mat)
   if(!q){q={p:[],uv:[],indices:[]};decals.set(mat,q)}
   const n=q.p.length/3,origin=pos(x,y,s),r=axis(s)[1],angle=-Math.atan2(r.z,r.x)+turn
   const cos=Math.cos(angle),sin=Math.sin(angle)
   for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
    const dx=(u-.5)*w,dy=(v-.5)*h,dz=floor?-dy:0
    q.p.push(origin[0]+dx*cos+dz*sin,origin[1]+(floor?0:dy),origin[2]-dx*sin+dz*cos)
    // cell: the strip of a shared picture that this quad shows
    q.uv.push(cell?cell[0]+u*(cell[1]-cell[0]):u,v)
   }
   q.indices.push(n,n+1,n+2,n,n+2,n+3)
  }
  // where the lamps are beside this slice, and how dark it is without them at its two ends
  function lampsBy(s){
   let at,light=()=>0
   if(route){at=lampsAt(route,s);light=z=>spill(route,z)}
   else if(!stops.some(st=>Math.abs(s-st.s)<76)){
    const type=section(s).type
    at={at:type==='bore'?[-2.02,2.02]:[type==='junction'?-12.73:-2.49,2.49],every:type==='bore'?16:12}
    light=z=>Math.min(1,Math.max(0,...stops.map(st=>1-(Math.abs(st.s-z)-76)/24)))
   }
   // whole numbers of a byte, see lampAt
   return at&&{s,x:at.at.map(x=>Math.max(-127,Math.min(127,Math.round(x/.15)))),every:at.every*(at.warm?-1:1),dark:[s-2,s+2].map(z=>Math.round(34+66*light(z)))}
  }
  const part=s=>{
   if(!lrt)lamps=lampsBy(s)
   shiny=null
   if(route&&quality){const st=route.stops.find(q=>Math.abs(q.s-s)<76),at=st&&bands(st,styles[st.look]??{});if(at)shiny={x:at.x.map(x=>Math.max(-127,Math.min(127,Math.round(x/.15)))),h:Math.min(127,Math.round(at.h*20)),k:at.k}}
   if(glare&&lamps&&s%Math.abs(lamps.every)===0)for(const x of new Set(lamps.x)){
    shine.p.push(...pos(x*.15-Math.sign(x)*.12,lamps.every%16?3.58:3.09,s))
    shine.c.push(...(lamps.every<0&&amber(s,-lamps.every)?[.5,.33,.15]:[.36,.4,.42]))
   }
   if(route){slice(route,s,styles,box,quad,sign,names,exit,textures.edge,kit);return}
   const i=stops.findIndex(st=>Math.abs(s-st.s)<76),lit=i>=0
   const bend=(s%16+16)%16,side=i===0?1:-1
   shift=reverse&&s>0&&!lit&&section(s).type!=='junction'?-10.24:0
   // Bayview, April 2026 platform photo. The paired concrete slabs are
   // stained brown. The track at x=0 receives more baked shade in quad().
   const bay=lit&&stops[i].name==='Bayview'
   box(0,-.49,s,6,.2,4,bay?0x48433f:lit?0x635f5a:0x292d31)
   const info=section(s)
   trackbed(s,lit,box,0,false,bay?bayNear:null)
   let parallel=false
   shift=0
   if(lit){
    sign(textures.floors[i],side*5.1,1.061,s,6.78,0,4.01,true)
    sign(textures.edge,side*1.9,1.079,s,.48,0,4.01,true)
    if(i>0)sign(textures.edge,-8.26,1.079,s,.48,0,4.01,true)
    // Build the far running rail across each island. The origin uses a side platform.
    if(i>0){
     box(-10.24,-.49,s,4.5,.2,4,bay?0x403b35:0x343335)
     box(-8.26,1.05,s,.48,.04,4,0xffc942,0xad8c42)
     trackbed(s,true,box,-10.24,false,bay?bayFar:null)
     if(!bend&&s%32){sign(west,-6.41,3.82,s-2,2.72,0);sign(west,-6.41,3.82,s-1.98,2.72,Math.PI)}
    }
    const ds=s-stops[i].s
    // Frame the circular bore in a concrete station end wall.
    if(Math.abs(ds+4)>=76||Math.abs(ds-4)>=76){
     const z=s+Math.sign(ds)*1.99
     if(section(s+4*Math.sign(ds)).type==='bore')portal(z,quad)
     platformEnd(side,z,Math.sign(ds),box,i===1&&ds>0)
     if(i===0)box(-5.5,2.56,z,5.46,5.5,.1,0x56514b)
     if(i>0&&section(s+4*Math.sign(ds)).type==='bore'){
      shift=-10.24;portal(z,quad);shift=0
     }
    }
    box(side*5.1,.48,s,6.94,1.12,4,0xb7bbbe,0x636b72)
    box(side*1.9,1.05,s,.48,.04,4,0xffc942,0x977539)
    box(side*4.7,1.056,s,.04,.01,4,0x7c8281)
    box(side*5.3,1.055,s-2,6.25,.012,.035,0x858787)
    roof(i,s,side,box,quad,sign,textures,names,quality)
    if(i===3&&Math.abs(ds-12)<6){
     box(-5.45,2.94,s,.26,3.73,4,0xc4bcb1)
     sign(textures.lettering,-5.31,2.94,s,4.01,Math.PI/2,3.73)
    }
    stationDetails(i,side,s,ds,box,quad)
    waitingArea(i,side,s,ds,box,sign,textures)
    if(bend===0){
     if(s%32===0&&!(i===2&&Math.abs(ds)<18)){
      box(side*4.92,3.72,s-1.3,3.63,.54,.19,0x101719)
      for(const x of [3.42,6.4])box(side*x,4.53,s-1.3,.045,1.16,.045,0x44494c)
      sign(signs,side*4.92,3.72,s-1.403,3.57,0);sign(west,side*4.92,3.72,s-1.193,3.57,Math.PI)
     }
    }
    access(i,s,reverse,box,sign,exit)
   }else{
    if(info.type==='junction')concrete(s,info,box,quad)
    else{
     shift=reverse&&s>0?-10.24:0
     if(info.type==='bore'){bore(s,box,quad);boreSignal(s,reverse,box,quad)}
     else concrete(s,info,box,quad)
     shift=reverse?0:-10.24
     parallel=oppositeApproach(s,info,box,quad)
     shift=0
    }
   }
   powerRails(s,info,reverse,parallel,box)
  }
  const pictures=()=>{for(const [mat,q] of decals){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(q.p,3))
   g.setAttribute('uv',new T.Float32BufferAttribute(q.uv,2));g.setIndex(q.indices)
   group.add(new T.Mesh(g,mat))
  }}
  const solid=()=>{const geo=new T.BufferGeometry()
  if(around)geo.setAttribute('sky',new T.Float32BufferAttribute(snowed(route,styles,local,rgb,quality),1))
  geo.setAttribute('lampAt',new T.Int8BufferAttribute(glow,4))
  geo.setAttribute('localTrack',new T.Float32BufferAttribute(local,3));geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.setIndex(idx)
  const m=new T.Mesh(geo,metal);m.castShadow=!!around;group.add(m)
  if(shine.p.length){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(shine.p,3));g.setAttribute('color',new T.Float32BufferAttribute(shine.c,3))
   group.add(new T.Points(g,glare))
  }}   // roofs, walls and bridges shade what is below them
  let at=0
  const step=()=>{if(at<16)part(k*64+4*at);else if(at===16)pictures();else if(at===17)solid();return ++at>17}
  return {k,reverse,step,place(){while(at<18)step();scene.add(group);chunks.set(k,group);if(scene.userData.shade)scene.userData.shade.fresh=true}}
 }
 let coming=null
 return (t,look=0,west=false,cam=-1,opening=0,sim=null)=>{
  // the GO lines' outside view shrinks trees near its camera, and stays set while they wait
  treeCut.value=0
  const inbound=west
  const nose=routes||!west?t.s:length-t.s
  let other
  if(routes){
   route=routes[Number(west)]
   if(windEnabled&&(lrt||around))updateWind(sim?.time??0,quality,data.sky?.wx??0,t.v,route.pos(0,0,t.s))
   if(around&&data.id==='2'&&route.chamberAt===undefined)route.chamberAt=prepare(data,Number(west)).chamberAt??null
   if(sim)sim.profile=route
   if(otherTrain){
    // d: the other direction's route; w: whether it runs west
    const d=Number(!inbound),w=!inbound
    otherPos=lanes[d]
    if(sim){
     const table=trafficProfile(w,data)
     // the eye sees as far as the fog lets it
     passer=oncoming(data,route,w,table,routes[d].stops,sim.time,t.s-1.6,Math.min(700,2.6/scene.fog.density),lanes[d],passer)
    }else passer=null
    otherTrain(null,passer?.t,false,!!passer,passer?.opening,0,passer?.i,routes[d])
   }
   west=false
   if(!around&&!street){
    const type=route.section(t.s)
    const outdoor=type==='open'||type==='bridge'||route.stops.some(st=>st.outside&&Math.abs(st.s-t.s)<76)
    scene.background.setHex(outdoor?0xa7cbe0:0x070b10)
    scene.fog.color.copy(scene.background)
   }
  }else{
  if(sim)trafficProfile(!west)
  other=opposing(sim,nose)
  otherTrain(null,other?.t,!west,other?.visible,other?.opening,0,other?.index)
  }
  const direction=west?-1:1
  const s=west?length-t.s+1.6:t.s-1.6,k=Math.floor(s/64)
  const lo=k-(west||cam===2?4:1),hi=k+(!west||cam===2?4:1)
  blocks?.update(Number(inbound),t.s,lo,hi)
  for(const [i,g] of chunks)if(reverse!==inbound||i<lo||i>hi){
   g.children.forEach(m=>m.geometry.dispose());scene.remove(g);chunks.delete(i)
  }
  reverse=inbound
  if(!street){
   const due=i=>coming?.k===i&&coming.reverse===reverse
   for(let i=lo;i<=hi;i++)if(!chunks.has(i)){if(due(i)){coming.place();coming=null}else build(i).place()}
   // the piece after these, a slice a frame: made in one go it cost a visible jerk every 64 m
   const next=west?lo-1:hi+1
   if(!due(next))coming=build(next)
   if(!coming.done)coming.done=coming.step()
  }
  const v=reduced.matches?0:Math.min(1,t.v/20),x=z=>(west?westX(z):0)+(lrt?0:.33*direction),eye=lrt?2.45:2.34
  eyeAt.value.set(x(s),eye,s)
  camera.position.set(...pos(x(s)+.015*v*Math.sin(s*.51),eye+.014*v*Math.cos(s*.88),s))
  const aim=s+direction*7
  camera.lookAt(...pos(x(aim),eye-.12,aim));camera.rotateY(look)
  const outside=platformCamera(camera,t,west,cam===2,opening,look,undefined,route)
  if(outside){   // the eye on the platform, along and across the track: what its polished floor mirrors depends on it
   const c=camera.position;let z=s,o
   for(let i=0;i<5;i++){o=pos(0,0,z);const f=pos(0,0,z+1);z+=(c.x-o[0])*(f[0]-o[0])+(c.y-o[1])*(f[1]-o[1])+(c.z-o[2])*(f[2]-o[2])}
   o=pos(0,0,z);const r=pos(1,0,z);eyeAt.value.set((c.x-o[0])*(r[0]-o[0])+(c.z-o[2])*(r[2]-o[2]),c.y-o[1],z)
  }
  updateRiders(nose,inbound,sim,other)
  if(!outside&&v){
   camera.rotateZ(.0009*v*Math.sin(s*.28))
   camera.rotateX(.0015*v*Math.max(-1,Math.min(1,t.a||0)))
  }
  const fov=outside?(innerWidth<innerHeight?68:45):(innerWidth<innerHeight?78:64)+v*6
  if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
  cab(cam===0&&!outside,t,opening,look)
  street?.(inbound,sim,cam===2||Math.abs(look)>1)
  around?.(Number(inbound),inbound?-1:1,cam===2||Math.abs(look)>1,route,(hi+1)*64-.5,sim)
  if(shades){
   const back=routes[Number(!inbound)],size=2*route.half,meets=lrt?sim?.meet&&nearestTram(sim,back,camera.position):passer
   shades.start()
   shadow(route.pos,t.s,size,s=>lrt||air(route,s))
   if(meets?.t)shadow(lrt?back.pos:otherPos,meets.t.s,size,s=>lrt||air(back,s))
   shades.done()
  }
  if(!ready){ready=true;renderer.compile(scene,camera);first(scene,()=>renderer.render(scene,camera))}
  else renderer.render(scene,camera)
  if(import.meta.env.DEV)canvas.three={scene,renderer};
  if(import.meta.env.DEV)canvas.dataset.stats=renderer.info.render.calls+','+renderer.info.render.triangles
  return outside
 }
}

function roofGlass(quality){
 const mat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide})
 mat.forceSinglePass=true
 mat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{daylight:{value:amb},solar:sun.to,power:sun.on})
  shader.vertexShader='varying vec3 panePos;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n panePos=(modelMatrix*vec4(position,1.)).xyz;')
  shader.fragmentShader='varying vec3 panePos;uniform vec3 daylight,solar;uniform float power;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 eye=normalize(panePos-cameraPosition);
   vec3 normalPane=normalize(cross(dFdx(panePos),dFdy(panePos)));
   vec3 ray=reflect(eye,normalPane);
   float grazing=pow(1.-abs(dot(normalPane,eye)),3.);
   vec3 tint=mix(vec3(.23,.29,.31),vec3(.75,.88,.95),smoothstep(-.04,.16,ray.y));
   outgoingLight=tint*daylight;
   diffuseColor.a=.21+.44*grazing;
   ${quality===2?'float gleam=power*pow(max(0.,dot(ray,solar)),110.);outgoingLight+=vec3(1.,.9,.68)*gleam;diffuseColor.a+=.28*gleam;':''}
   #include <opaque_fragment>
  `)
 }
 return mat
}
