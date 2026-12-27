import {rainLights} from './lights.js'
import * as T from 'three'

// Cab metres. The GO blade is offset 18 mm below the pivot axis.
// The subway blade joins (.05,.138) to (.402,.25) in inward/up coordinates.
export function blade(x,y,metro,pivot=x<0?-.55:.55){
 const u=metro ? .93-Math.abs(x) : x-pivot,v=y-(metro?-.42:2.515)
 const r=Math.hypot(u,v)
 if(metro){
  if(r<.146||r>.474)return -9
  return Math.atan2(v,u)-.308-Math.asin(.1163/r)
 }
 if(r<.24||r>.802)return -9
 return Math.atan2(v,u)+Math.asin(.018/r)
}

// One instanced quad per bead. No copy of the frame or screen-space pass.
export function glass(group,z,metro=false){
 const capacity=metro?410:1550,geo=new T.InstancedBufferGeometry(),base=new T.PlaneGeometry(2,2)
 geo.instanceCount=0;geo.setIndex(base.index);geo.setAttribute('position',base.attributes.position)
 const beads=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('bead',beads)
 // Preserve shape as the blade removes earlier entries in the packed buffer.
 const shape=new T.InstancedBufferAttribute(new Float32Array(capacity),1).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('shape',shape)
 const ice={value:0},light={value:1}
 const fade={value:0},wind={value:0},outside={value:metro?0:1}
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{fade,ice,light,wind,outside,...rainLights},
  vertexShader:`attribute vec4 bead; attribute float shape;
    uniform vec4 uRainPoint[8];
    uniform vec3 uRainColor[8];
    uniform float wind,ice,light,outside;
    varying vec2 p;
    varying vec3 sparkle;
    varying float seed;
    void main(){
     bool side=shape>=1.;
     vec3 pos=side?vec3(1.578,bead.y,bead.x):vec3(bead.xy,0.);
     vec4 centre=projectionMatrix*modelViewMatrix*vec4(pos,1.);
     vec2 ndc=centre.xy/centre.w;
     seed=fract(shape);
     float run=clamp(bead.w/max(bead.z,.00001)-1.,0.,1.)*(1.-ice);
     float trail=run*wind*2.6;
     p=vec2(position.x,position.y*(1.+.5*trail)-.5*trail);
     vec2 offset=p*bead.zw;
     offset.x+=offset.y*wind*run*(bead.x-.9)*.4;
     gl_Position=centre+projectionMatrix*modelViewMatrix*vec4(side?vec3(0.,offset.y,offset.x):vec3(offset,0.),0.);
     sparkle=vec3(0.);
     if(light<.95&&outside>.5&&ice<.5){
      float nearest=1.;
      for(int i=0;i<8;i++){
       vec4 bulb=uRainPoint[i];
       if(bulb.w<=0.)break;
       vec2 d=(ndc-bulb.xy)*vec2(1.78,1.);
       float dist=dot(d,d);
       if(dist<nearest){
        nearest=dist;
        sparkle=uRainColor[i]*bulb.w*exp2(-dist*19.);
       }
      }
     }
    }`,
  fragmentShader:`varying vec2 p;
    varying vec3 sparkle;
    varying float seed;
    uniform float ice,light,fade;
    void main(){
     vec2 q=p;
     float tilt=fract(seed*53.)-.5;
     q.x+=tilt*.7*q.y+(seed-.5)*.57*q.y*q.y;
     q.x*=1.03+.21*fract(seed*17.);
     q.y*=1.+.34*seed;
     float r=dot(q,q);
     vec2 small=q-vec2(.45,tilt)*sign(seed-.5);
     if(seed>.77)r=min(r,dot(small,small)*2.45+.05);
     float tail=(1.-smoothstep(.03,.19,abs(p.x)))*smoothstep(-3.3,-.7,p.y)*(1.-smoothstep(-.87,-.55,p.y));
     float edge=1.-smoothstep(.48,1.,r);
     float rim=smoothstep(.30,.86,r);
     vec2 a=q+vec2(.23,-.29);
     float glint=1.-smoothstep(.012,.14,dot(a,a));
     float sky=1.-smoothstep(-.3,.14,q.y+.12*q.x);
     vec3 rain=mix(vec3(.064,.084,.095),vec3(.70,.86,.97),sky);
     rain=mix(rain,vec3(.018,.029,.04),rim*.68);
     float daylight=smoothstep(.45,1.,light);
     rain*=.075+.925*daylight;
     rain+=glint*(.08+.79*daylight);
     rain+=min(vec3(1.1),sparkle*2.65)*(.28+sky*.68+glint*.72)*(1.-.75*rim);
     vec3 snow=mix(vec3(.42,.55,.65),vec3(.93,.97,1.),1.-r*.65+p.y*.26);
     float opacity=edge*(.21+.26*rim+.19*glint+.12*sky+.22*min(1.,length(sparkle)));
     gl_FragColor=vec4(mix(rain,snow*light,ice),fade*mix(max(tail*.24,opacity),.66*edge,ice));
    }`})
 const mesh=new T.Mesh(geo,mat)
 mesh.name='windscreen precipitation';mesh.position.z=z;mesh.frustumCulled=false;mesh.renderOrder=7;mesh.visible=false;group.add(mesh)
 let seed=143,mode=0,quality=-1,last=0,width=0,n=0
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const top=metro ? .48 : 3.67,bottom=metro?-.405:2.53
 const drops=Array.from({length:capacity},()=>({}))
 const bins=new Uint16Array(192*72)
 function sweepAt(d){
  d.angle=blade(d.x,d.y,metro)
  d.other=!metro&&d.x>0&&d.x<.26?blade(d.x,d.y,false,-.55):-9
 }
 const swept=(d,lo,hi)=>d.angle>=lo&&d.angle<=hi||d.other>=lo&&d.other<=hi
 function reset(d,initial){
  const snow=mode===2
  d.radius=(snow ? .005 : .002)+(snow ? .013 : .005)*random()**2
  if(!snow&&!metro)d.radius=random()<.025 ? .012+random()*.004:.0035+random()**1.6*.005
  d.x=(random()*2-1)*(width-.019)
  d.y=bottom+.019+random()*(top-bottom-.038)
  if(!metro&&!snow){
   // Keep the distant track and signals legible through the blade path.
   const dx=(d.x-.9)/.32,dy=(d.y-3.035)/.22
   d.radius*=.45+.55*Math.min(1,dx*dx+dy*dy)
  }
  if(snow){
   const side=random(),offset=.006+random()**2*.042
   if(side<.69)d.y=bottom+offset
   else if(side<.91)d.x=Math.sign(d.x)*(width-offset)
   else d.y=top-offset
  }
  d.speed=!snow&&d.radius>.0045 ? .024+random()*.083 : 0
  d.life=1.7+random()*4.3
  d.age=initial?random()*d.life:-.03-random()*.23
  sweepAt(d)
 }
 function tick(q,wx,dt,angle,night,w,covered,speed=0){
  wind.value=wx===1&&q?Math.min(1,speed/19):0
  if(!q){fade.value=0;mesh.visible=false;mode=0;last=angle;return}
  outside.value=!metro&&q===2?1:0
  if(!wx||covered){
   fade.value=Math.max(0,fade.value-dt/1.5)
   if(fade.value<1e-6){fade.value=0;mesh.visible=false;mode=0}
   last=angle
   return
  }
  fade.value=Math.min(1,fade.value+2*dt)
  const fresh=mode!==wx||quality!==q||width!==w
  if(fresh){
   quality=q;mode=wx;width=w;seed=143;last=angle
   n=(wx===1?[0,metro?184:670,metro?312:1350]:[0,238,406])[q]
   ice.value=wx===2?1:0
   for(let i=0;i<n;i++){
    const d=drops[i];reset(d,true)
   }
  }
  light.value=1-.51*night;mesh.visible=true
  if(!fresh&&(!q||!dt))return
  const lo=Math.min(last,angle)-.026,hi=Math.max(last,angle)+.026
  last=angle
  let count=0
  if(q&&wx===1)bins.fill(0)
  for(let i=0;i<n;i++){
   const d=drops[i]
   if(q){
    d.age+=dt
    if(d.age<=0)continue
    if(d.speed&&d.age>.28){
     const dist=d.speed*Math.min(1,d.age-.28)*dt
     d.y+=dist*(wind.value*3.1-1)
     d.x+=dist*wind.value*(d.x-.9)*.78
     sweepAt(d)
    }
    if(d.age>d.life||d.y<bottom+.01||d.y>top-.01||Math.abs(d.x)>width-.008||swept(d,lo,hi)){reset(d,false);continue}
   }
   // Nearby beads pool into a heavier drop and run down the glass.
   if(q&&wx===1){
    const k=Math.floor((d.y-bottom)*60)*192+Math.floor((d.x+1.55)*60)
    const prev=drops[bins[k]-1]
    if(prev&&(prev.x-d.x)**2+(prev.y-d.y)**2<(prev.radius+d.radius)**2){
     prev.radius=Math.min(metro ? .009:.017,Math.sqrt(prev.radius**2+d.radius**2))
     prev.speed=Math.min(.135,prev.speed+.038)
     reset(d,false);continue
    }
    bins[k]=i+1
   }
   const inside=wx===1&&swept(d,-.026,metro?.94:2.12)
   const r=d.radius*Math.min(1,d.age*(inside?1.65:7))
   shape.setX(count,(i*.618034)%1)
   beads.setXYZW(count++,d.x,d.y,r,r*(1+(d.age>.28?d.speed*5:0)))
  }
  // Fixed fine beads on the driver's right pane share the front draw.
  if(!metro&&wx===1&&q){
   for(let i=0;i<(q===2?164:80);i++){
    const t=(i*.754877666)%1,r=.0018+.0029*t
    shape.setX(count,1+t)
    beads.setXYZW(count++,.34+((i*.56984029)%1)*.94,2.57+((i*.41421356)%1)*.85,r,r)
   }
  }
  geo.instanceCount=count;beads.needsUpdate=shape.needsUpdate=true
 }
 return {mesh,tick}
}
