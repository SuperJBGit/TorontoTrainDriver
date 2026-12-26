// +X forward. The three passenger profiles share the lane and bay footprint.
// Only the paint gets multiplied by instanceColor in the close-up shader.
import {MB} from './util.js'
const paint=[1,1,1],glass=[.034,.065,.098],tyre=[.014,.017,.022],trim=[.037,.046,.058],
 rim=[.39,.42,.45],lamp=[1,.97,.74],tail=[.77,.026,.02],plate=[.81,.83,.85]
export function vehicleShape(kind){
 const truck=kind==='truck',van=kind==='van',suv=kind==='suv'
 const m=new MB(),half=truck?4.094:2.244,w=truck?1.198:.908,r=truck?.45:.325
 const wheel=truck?2.54:1.395
 const top=truck?1.51:van?.96:suv?.94:.91
 // Outer panels wind counterclockwise as seen from their own side.
 function side(s,a,b,c,d,color){
  if(s>0)m.quad(a,b,c,d,color)
  else m.quad(b,a,d,c,color)
  // Let the top of the glazing catch the sky, even on dark paint.
  if(color===glass)for(let i=m.c.length-6;i<m.c.length;i+=3){
   m.c[i]=.18;m.c[i+1]=.27;m.c[i+2]=.36
  }
 }
 function end(s,x,y,z,dy,dz,col){
  const a=x*s
  side(s,[a,y-dy,z+dz],[a,y-dy,z-dz],[a,y+dy,z-dz],[a,y+dy,z+dz],col)
 }
 function band(x0,y0,w0,x1,y1,w1,col){
  m.quad([x0,y0,w0],[x1,y1,w1],[x1,y1,-w1],[x0,y0,-w0],col)
 }
 m.quad([-half,.025,w],[half,.025,w],[half,.025,-w],[-half,.025,-w],tyre)
 for(const s of [-1,1]){
  const z=s*w
  let previous=[-half,r*.73,z]
  function sill(x,y){
   const next=[x,y,z]
   side(s,previous,next,[x,top-.12,z],[previous[0],top-.12,z],paint)
   previous=next
  }
  for(const x of [-wheel,wheel]){
   const pt=(a,b,d)=>[x+Math.cos(a)*b,r+Math.sin(a)*b,s*d]
   const n=12,step=2*Math.PI/n
   // A recessed sidewall, a tyre tread, and a machined hub.
   for(let i=0;i<n;i++){
    const a=i*step,b=(i+1)*step,h=w-.012
    const p=pt(a,r,h),q=pt(b,r,h)
    side(s,p,q,pt(b,r*.56,h),pt(a,r*.56,h),tyre)
    side(s,p,pt(a,r,h-.22),pt(b,r,h-.22),q,tyre)
   }
   for(let i=0;i<6;i++){
    const a=2*i*step
    side(s,pt(a,.56*r,w-.012),pt(a+step,.56*r,w-.012),pt(a+2*step,.56*r,w-.012),[x,r,s*(w-.008)],i%2?rim:plate)
   }
   sill(x-r-.055,r*.73)
   for(let i=6;i>=0;i--){
    const a=i*step,p=pt(a,r+.035,w)
    sill(p[0],p[1])
    if(i<6)side(-s,pt(a+step,r+.035,w),p,pt(a,r-.055,w-.024),pt(a+step,r-.055,w-.024),tyre)
   }
   sill(x+r+.055,r*.73)
  }
  sill(half,r*.73)
  const skirt=wheel-r-.065
  function detail(x,y,a,b,color){
   const z=s*(w+.002)
   side(s,[x-a,y-b,z],[x+a,y-b,z],[x+a,y+b,z],[x-a,y+b,z],color)
  }
  detail(0,r*.75+.04,skirt,.04,trim)
  if(truck){
   detail(-1,1.26,3.05,.046,rim)
   detail(2.07,.96,.025,.48,trim)
   detail(2.44,1.28,.12,.028,trim)
   for(const x of [-3.82,1.83])detail(x,1.16,.078,.035,[.92,.33,.035])
  }else{
   for(const x of [-.82,.47])detail(x,top-.16,.085,.017,rim)
   detail(-.29,top-.35,.009,.21,trim)
   detail(half-.16,.68,.12,.058,lamp)
   detail(-half+.13,.69,.12,.071,tail)
  }
  end(s,half,(r*.73+top-.12)/2,0,(top-.12-r*.73)/2,w,paint)
  end(s,half+.002,r*.73+.085,0,.072,w-.055,trim)
  if(s>0)end(s,half+.004,r*.73+.09,0,.05,.17,plate)
  if(s<0)for(const k of [-1,1]){
   end(s,half+.004,truck?.65:.665,k*(w-.255),.096,.198,trim)
  }
  if(s===1){
   end(s,half+.003,truck?.95:.59,0,truck?.32:.105,.39,trim)
   for(const j of [-1,1])end(s,half+.004,(truck?.95:.59)+j*(truck?.11:.048),0,.012,.37,rim)
  }else{
   end(s,half+.002,truck?.65:.655,0,.078,.175,plate)
   end(s,half+.003,truck?.79:.77,0,.015,.45,rim)
  }
  for(const k of [-1,1])end(s,half+.006,truck?.65:.665,k*(w-.255),.082,.185,s>0?lamp:tail)
 }
 // A roof with inset glass and narrow painted pillars.
 function cabin(a,b,c,d,y,h,t,u,windows){
  for(const s of [-1,1]){
   const p=(v,f)=>[a+(b-a)*v+f*((c-a)+(d-c-b+a)*v),y+f*(h-y),s*(t+(u-t)*f)]
   let l=0
   for(const v of windows){
    side(s,p(l,0),p(v,0),p(v,1),p(l,1),paint)
    const e=v===windows.at(-1)?.96:v+(windows[1]-windows[0])-.032
    side(s,p(v,0),p(e,0),p(e,1),p(v,1),glass)
    l=e
   }
   side(s,p(l,0),p(1,0),p(1,1),p(l,1),paint)
   const x=s>0?b:a,j=s>0?d:c
   const f=.09,z=t+f*(u-t),q=x+f*(j-x),r=y+f*(h-y)
   side(s,[x,y,t],[x,y,-t],[q,r,-z],[q,r,z],trim)
   side(s,[q,r,z],[q,r,-z],[j,h,-u],[j,h,u],glass)
  }
 }
 if(truck){
  m.box(-1,2.24,0,6.1,2.02,2*w-.01,paint)
  m.box(-1,3.19,0,6.12,.085,2.4,rim)
  m.box(3.1,top-.06,0,1.988,.12,2*w,paint)
  cabin(2.11,4.09,2.15,3.8,top,2.4,w-.015,w-.13,[.15])
  m.box(2.96,2.47,0,1.69,.14,2*w-.22,paint)
  end(-1,4.06,2.22,0,.95,1.12,rim)
  for(const s of [-1,1]){
   end(-1,4.07,2.22,s*.555,.915,.53,plate)
   end(-1,4.08,2.22,s*.23,.85,.035,trim)
  }
 }else{
  const a=van?-2.13:suv?-2.08:-1.82,b=van?1.6:1.25
  const c=van?-2.04:suv?-1.81:-1.15,d=van?.89:.52,u=van?.78:suv?.74:.68
  const t=w-.045
  for(const s of [-1,1]){
   const z=w*s
   side(s,[-half,top-.12,z],[half,top-.12,z],[half-.11,top,s*t],[-half+.1,top,s*t],paint)
  }
  band(-half,top-.12,w,-half+.1,top,t,paint)
  band(-half+.1,top,t,a,top,t,paint)
  band(b,top,t,half-.11,top,t,paint)
  band(half-.11,top,t,half,top-.12,w,paint)
  cabin(a,b,c,d,top,1.42,t,u,van||suv?[.052,.34,.628]:[.084,.515])
  band(c,1.42,u,c+.12,1.46,u-.035,paint)
  band(c+.12,1.46,u-.035,d-.12,1.46,u-.035,paint)
  band(d-.12,1.46,u-.035,d,1.42,u,paint)
  for(const s of [-1,1])side(s,[c,1.42,s*u],[d,1.42,s*u],[d-.12,1.46,s*(u-.035)],[c+.12,1.46,s*(u-.035)],paint)
 }
 return m.geo()
}

// Use the ordinary Three instance colour for painted panels only. Preserve
// the existing weather and night-light shader hooks on each material.
export function paintPanels(mat){
 const first=mat.onBeforeCompile,key=mat.customProgramCacheKey()
 mat.onBeforeCompile=(sh,renderer)=>{
  first.call(mat,sh,renderer)
  sh.vertexShader=sh.vertexShader.replace('#include <color_vertex>',`#include <color_vertex>
   if(color.g<.999)vColor.rgb=color.rgb;`)
 }
 mat.customProgramCacheKey=()=>key+'-panels'
 return mat
}
export const closeRange=120
export const models=['sedan','suv','van','truck']
export function modelIndex(sample){
 return sample<.47?0:sample<.88?1:2
}
// Illustrative mix, weighted toward neutral tones.
export const palette=[
 0xf3f2ee,0xe5e8e7,0xf7f6f1,0xe6e4e0,0xebecee,
 0xbbc1c5,0x9ba1a8,0x878b90,0x6f767c,0xc4c7ca,
 0x24272b,0x17191b,0x313539,0x353e47,0x505963,
 0x992b29,0x70222b,0x24436b,0x436886,0x37504c
]
