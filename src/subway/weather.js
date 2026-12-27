// Evening, night, rain and snow on the lines that come outdoors (4 does not): sky, light, falling weather, street lamps and the headlight.
// A dry midday is left exactly as street.js was drawn for: nothing is added for it.
import {lotPool} from './lotlamps.js'
import * as T from 'three'
import {sheltered} from './lineScene.js'
import {styles} from './lines/styles.js'
import {TOD,SKY as SKYCODE,skyNoise} from '../daylight.js'
import {WX,Weather} from '../weather.js'
import {U} from '../materials.js'
import {amb,dark,snow,head,sun as sunlit} from './light.js'

// chosen by eye for these lines, which are drawn without tone mapping
const LOOK=[
 {sun:1.7,hemi:1.6,sunC:0xfff0d8,hemiC:0xcfe0ff,ground:0x6a6455,amb:0xffffff},
 {sun:1.5,hemi:1.25,sunC:0xffb877,hemiC:0xb9bfe0,ground:0x7d6a5c,amb:0xe2cdc4},
 {sun:.5,hemi:1.15,sunC:0x8fa8d8,hemiC:0x7486ac,ground:0x45454c,amb:0x7a819a}
]
// where the sun throws shadows: more of the light from the sun, less from the sky, about as bright in all on level ground
const SHADED=[{sun:2.75,hemi:1.02,sunC:0xffefd2},{sun:2.6,hemi:1}]
const SKY=0xa7cbe0,FOG=[.0022,.0042,.0055]
const lampsOn=[0,.55,1]

/** The state of the shared materials for a choice of time and weather. */
export function shared({tod,wx}){
 return {night:TOD[tod].n,wet:Number(wx===1),snow:Number(wx===2),sky:horizon(tod,wx)}
}
function horizon(tod,wx){return wx?WX[wx].b[tod]:tod?TOD[tod].b:SKY}
const BLUE=0x5c96cc   // overhead on a clear day, softer than the GO lines' own, which are toned down when drawn
function zenith(tod,wx){return wx?WX[wx].a[tod]:tod?TOD[tod].a:BLUE}

/** Underground at s metres: no weather and no daylight there. */
export const under=(model,s)=>model.covered(s)
/** The share of open sky round s, over 24 m either way, so that a portal is not a switch. */
export function open(model,s){
 let n=0
 for(let d=-24;d<=24;d+=8)if(!under(model,Math.min(model.END,Math.max(0,s+d))))n++
 return n/7
}

/** the GO lines' sky (main.js): clouds, a glow round the sun, stars. k: 0 in the tunnels */
function dome(scene,camera,a,b,night,dim,sun,glow){
 const m=new T.Mesh(new T.SphereGeometry(850,20,12),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,
  uniforms:{a:{value:new T.Color(a)},b:{value:new T.Color(b)},n:{value:night},m:{value:dim},s:{value:new T.Vector3(...sun).normalize()},g:{value:new T.Color(glow)},k:{value:1},skT:{value:skyNoise()}},
  vertexShader:'varying vec3 d;void main(){d=position;gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.)).xyww;}',
  fragmentShader:SKYCODE+`varying vec3 d;uniform vec3 a,b,s,g;uniform float n,m,k;
  void main(){vec3 v=normalize(d),c=skyAt(v,a,b,s,g,m);
   if(n>.5&&v.y>.05){vec2 q=floor(v.xz/(v.y+.3)*170.);c+=step(.9985,fract(sin(dot(q,vec2(12.99,78.23)))*43758.5))*.5*smoothstep(.05,.3,v.y);}
   gl_FragColor=vec4(mix(vec3(.0021,.0033,.0052),c,k),1.);
   #include <colorspace_fragment>
  }`}))
 m.name='sky';m.frustumCulled=false;m.renderOrder=9;   // after all that is solid, at the far end of the depth: only sky that shows is worked out
 m.onBeforeRender=()=>{}
 scene.add(m)
 return m
}

/** Where light falls: under every street lamp (3.2 m out along its arm) and every 9 m along the outdoor platforms.
 *  c: the middle of the pool, r: its radius, head: the light itself, tilt: the slope of the ground. */
export function pools(model){
 const L=model.lights.map(l=>{
  const x=l.p[0]+l.arm[0]*3.2,z=l.p[2]+l.arm[1]*3.2,y=l.p[1],f=(u,v)=>model.floorAt(x+u,z+v)
  // the slope counts where the lamp stands on the ground and not on a bridge
  const tilt=Math.abs((f(0,0)??1e9)-y)<.8?[(f(5,0)-f(-5,0))/10,(f(0,5)-f(0,-5))/10].map(v=>Math.abs(v)<.12?v:0):[0,0]
  return {c:[x,y+.1,z],r:15,head:[l.p[0]+l.arm[0]*2.4,y+8.6,l.p[2]+l.arm[1]*2.4],tilt}
 })
 for(const p of model.platforms)for(let s=p.a+5;s<p.b-3;s+=9){
  if(under(model,s))continue
  const [u,v]=p.span(s),y=model.route.axis(s)[0].y+.35,c=model.at(s,(u+v)/2,y+.06)
  L.push({c,r:6,head:[c[0],y+2.75,c[2]],tilt:[0,0]})
 }
 for(const l of model.lotlamps??[])L.push(lotPool(l.p,l.arm,l.tilt))
 return L
}
/** The pools and the lamps' own glow: one draw call each. more(L): the same for lamps that come later, for the caller to add and to free. */
function lampLight(scene,L,on,fog){
 const uniforms={on:{value:on},fog:{value:fog}}
 const glow={transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms}
 const ground=new T.ShaderMaterial({...glow,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-8,
  vertexShader:`attribute vec3 place;attribute vec3 tilt;varying vec2 u;varying float far;void main(){u=position.xz;vec3 p=vec3(u.x,0.,u.y)*tilt.z;p.y=dot(p.xz,tilt.xy);vec4 v=viewMatrix*vec4(place+p,1.);far=length(v.xyz);gl_Position=projectionMatrix*v;}`,
  fragmentShader:`varying vec2 u;varying float far;uniform float on,fog;void main(){float r=length(u);float k=pow(max(0.,1.-r),1.35)*exp(-far*far*fog*fog);gl_FragColor=vec4(vec3(.62,.50,.33)*on,k);}`})
 const light=new T.ShaderMaterial({...glow,
  vertexShader:`uniform float fog;varying float k;void main(){vec4 v=modelViewMatrix*vec4(position,1.);float d=length(v.xyz);k=exp(-d*d*fog*fog*.5);gl_Position=projectionMatrix*v;gl_PointSize=clamp(1500./d,3.,46.);}`,
  fragmentShader:`uniform float on;varying float k;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.88,.64)*on,k*(pow(max(0.,1.-r),3.)*.8+smoothstep(.22,.1,r)));}`})
 const make=L=>{
  const q=new T.InstancedBufferGeometry(),place=new Float32Array(L.length*3),tilt=new Float32Array(L.length*3),head=new Float32Array(L.flatMap(l=>l.head2?[...l.head,...l.head2]:l.head))
  L.forEach((l,i)=>{place.set(l.c,i*3);tilt.set([...l.tilt,l.r],i*3)})
  q.setAttribute('position',new T.Float32BufferAttribute([-1,0,-1,1,0,-1,1,0,1,-1,0,1],3));q.setIndex([0,2,1,0,3,2])
  q.setAttribute('place',new T.InstancedBufferAttribute(place,3));q.setAttribute('tilt',new T.InstancedBufferAttribute(tilt,3))
  const floor=new T.Mesh(q,ground),g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(head,3))
  const heads=new T.Points(g,light)
  floor.name='lamp light';heads.name='lamp glow'
  for(const m of [floor,heads]){m.frustumCulled=false;m.renderOrder=3}
  return [floor,heads]
 }
 const meshes=make(L);scene.add(...meshes)
 return {meshes,on:uniforms.on,more:make}
}

/** The light, the sky and the falling weather for a choice of time and weather. Returns frame(air, route, sim, dt):
 *  air is the share of open sky, route the one driven. Call it with the camera in place.
 *  places: gives the pools of light. eye: the driver's eye over the rail. unlit: the ground takes light from light.js. */
export function weather(scene,camera,choice,signal,{places,eye:height=2.45,unlit=false}){
 const {tod,wx}=choice,shade=wx||tod===2?null:scene.userData.shade,look=shade?{...LOOK[tod],...SHADED[tod]}:LOOK[tod],w=WX[wx],own=[]
 const before=[U.night.value,U.snow.value,U.wet.value,U.sky.value.clone()],v=shared(choice)
 U.night.value=v.night;U.snow.value=v.snow;U.wet.value=v.wet;U.sky.value.set(v.sky)
 scene.background.set(v.sky);scene.fog.color.set(v.sky);scene.fog.density=FOG[wx]
 const place=tod===1?[-.9,.32,.35]:shade?[.56,.64,.4]:[.5,.8,.35]   // toward the sun: as high as on the GO lines where it throws shadows
 const sun=new T.DirectionalLight(look.sunC,look.sun*w.sun),hemi=new T.HemisphereLight(look.hemiC,look.ground,look.hemi*w.hemi)
 sun.position.set(...place);scene.add(hemi,sun)
 // Shadows on a dry midday or evening, drawn again only after 8 m or when a piece of street has come or gone
 const toSun=sun.position.clone().normalize()
 if(shade){
  const c=sun.shadow.camera;c.left=c.bottom=-120;c.right=c.top=120;c.near=10;c.far=700
  sun.shadow.mapSize.set(shade.size,shade.size);sun.shadow.bias=-.0006;sun.shadow.normalBias=.3;sun.shadow.autoUpdate=false
  sun.castShadow=true;scene.add(sun.target);shade.sun=sun
  sunlit.from=sun;sunlit.to.value.copy(toSun)
 }
 const outside=new T.Color(look.amb).multiplyScalar(wx&&!tod?.88:1),full=new T.Color(1,1,1)
 const sunC=new T.Color(look.sunC),hemiC=new T.Color(look.hemiC),ground=new T.Color(look.ground)
 let sky,fall,spot,lamps
 sky=dome(scene,camera,zenith(tod,wx),v.sky,tod===2&&!wx?1:0,TOD[tod].n,place,wx||tod===2?0:look.sunC);own.push(sky)
 if(wx){fall=new Weather(scene);own.push(fall.rain,fall.snow)}
 if(tod){
  lamps=lampLight(scene,places(),lampsOn[tod],FOG[wx]);own.push(...lamps.meshes)
  if(!unlit){spot=new T.SpotLight(0xfff0d0,0,260,.3,.9,.9);scene.add(spot,spot.target)}
 }
 signal.addEventListener('abort',()=>{
  [U.night.value,U.snow.value,U.wet.value]=before;U.sky.value.copy(before[3])
  amb.setRGB(1,1,1);dark.value=snow.value=head.on.value=0
  sun.shadow.dispose();sunlit.from=null;sunlit.on.value=0
  for(const m of own){scene.remove(m);m.geometry.dispose();m.material.dispose()}
 },{once:true})
 const still=new T.Vector3(),speed=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3()
 const frame=(air,route,sim,dt)=>{
  const eye=camera.position
  amb.copy(full).lerp(outside,air);dark.value=v.night*air
  sky.position.copy(eye)
  // no snow and midday's own light in the tunnels: Line 6's is drawn in the street's materials
  U.snow.value=v.snow*air
  sun.intensity=T.MathUtils.lerp(LOOK[0].sun,look.sun*w.sun,air);hemi.intensity=T.MathUtils.lerp(LOOK[0].hemi,look.hemi*w.hemi,air)
  sun.color.set(LOOK[0].sunC).lerp(sunC,air);hemi.color.set(LOOK[0].hemiC).lerp(hemiC,air);hemi.groundColor.set(LOOK[0].ground).lerp(ground,air)
  if(unlit){sky.visible=air>0;sky.material.uniforms.k.value=air;snow.value=v.snow*air;if(lamps)lamps.on.value=lampsOn[tod]*air}
  if(!sim)return
  const s=sim.t.s
  if(shade){
   sun.shadow.intensity=air;sunlit.on.value=sun.shadow.map?air:0
   b.set(...route.pos(0,0,s+60)).divideScalar(8).round().multiplyScalar(8)
   if(air&&(shade.fresh||!b.equals(sun.target.position))){
    shade.fresh=false;sun.target.position.copy(b);sun.position.copy(b).addScaledVector(toSun,350);sun.shadow.needsUpdate=true
   }
  }
  a.set(...route.pos(0,height,s-1.6))
  const inCab=a.distanceTo(eye)<1
  if(tod){
   // the lamps light what is outdoors, not the inside of a tunnel, which is drawn with its own light
   b.set(...route.pos(0,.6,s+60));a.set(...route.pos(0,1.1,s+.6))
   if(spot){spot.position.copy(a);spot.target.position.copy(b);spot.intensity=85*v.night*air}
   else{head.at.value.copy(a);head.to.value.copy(b).sub(a).normalize();head.on.value=2*v.night*air}
  }
  if(fall){
   const covered=air<.5||!!route.stops&&sheltered(route,styles,s,74)
   scene.userData.precipitation?.(wx,Math.min(dt,.1),v.night,covered)
   b.set(...route.pos(0,height,s+1.6))
   speed.copy(b).sub(a.set(...route.pos(0,height,s-1.6))).normalize().multiplyScalar(sim.t.v)
   fall.update(wx,camera,Math.min(dt,.1),inCab?speed:still,inCab,covered,[1,.75,.42][tod],innerHeight*Math.min(devicePixelRatio,2))
  }
 }
 return Object.assign(frame,{lamps:lamps?.more,horizon:new T.Color(v.sky),thick:FOG[wx]/FOG[0]})
}

/** Lines 5 and 6. Returns frame(west, sim, dt). */
export function conditions(scene,camera,model,routes,choice,signal){
 const frame=weather(scene,camera,choice,signal,{places:()=>pools(model)})
 return (west,sim,dt)=>{
  const eye=camera.position,here=model.locate(eye.x,eye.z,12)
  frame(here?open(model,here.s):1,routes[Number(west)],sim,dt)
 }
}

/** Lines 1 and 2: light along the outdoor platforms (both directions' routes, so that both of a pair are lit) and
 *  over the streets beside the line, whose lamps the map does not have: 36 m apart is an estimate. */
export function metroPools(model,routes){
 const L=[]
 for(const [d,route] of routes.entries())for(const st of route.stops){
  if(!st.outside||st.platform==='centre'&&d)continue
  const side=st.side==='right'?1:-1
  for(let s=-63;s<=63;s+=9){
   const c=route.pos(side*(st.platform==='centre'?4.4:3.4),1.14,st.s+s)
   L.push({c,r:6,head:[c[0],c[1]+2.65,c[2]],tilt:[0,0]})
  }
 }
 for(const {kind,w,p} of model.roads){
  if(kind!=='street'&&kind!=='major')continue
  let left=18
  for(let i=1;i<p.length;i++){
   const [a,b]=[p[i-1],p[i]],n=Math.hypot(b[0]-a[0],b[2]-a[2])
   if(n<.1)continue
   const ux=(b[0]-a[0])/n,uz=(b[2]-a[2])/n,rise=(b[1]-a[1])/n
   for(;left<n;left+=36){
    const o=w/2-1.6,x=a[0]+ux*left-uz*o,z=a[2]+uz*left+ux*o,y=a[1]+rise*left,l=model.locate(x,z,3)
    // beside the line only, and never over its own tracks
    if(!l||l.d>90||Math.abs(l.across)<7)continue
    L.push({c:[x,y+.12,z],r:14,head:[x,y+8,z],tilt:[ux*rise,uz*rise].map(v=>Math.abs(v)<.12?v:0)})
   }
   left-=n
  }
 }
 return L
}
