// York Street under Union. The OSM tunnel ways 28614359 / 45291840
// branch from the two ends of the packed primary road. Four lanes,
// ramps, divider, walks and soffit are estimates. See tools/york_road.py.
import {P,block} from './union_common.js'

export const york=[
 // v, u centre, pavement, median half width, pavement half width
 [-105,-87.86,.53,.06,9.5],[-100,-87.75,.81,.06,9.5],
 [-89.93,-87.53,.04,.06,9.5],[-76,-87.24,-1.05,2.15,9],
 [-67,-87.1,-1.76,2.15,9],[-62,-87.02,-1.97,2.15,9],
 [-56,-86.93,-2.03,2.1,9],[32,-85.66,-2.03,1.9,8.75],
 [37,-85.61,-1.99,1.65,8.75],[40,-85.83,-1.93,.98,9.07],[44.09,-86.14,-1.81,.06,9.5],
 [49,-86.21,-1.56,.06,9.5],[53,-86.26,-1.56,.06,9.5]
]
const asphalt=[.074,.078,.084],con=[.28,.27,.24],shadow=[.14,.135,.125],cap=[.36,.35,.32],paint=[.68,.66,.57],yellow=[.72,.46,.04]
export function yorkRoad(m,house){
  const slab=(a,b,y,Y,v,V,c)=>block(m,a,b,y,Y,v,V,c,false)
  // Steel and concrete crossing beneath the platform walls. Its underside
  // conceals the footings and clears both signed headrooms, even at the ramp.
  slab(-106,-67,2.52,3.61,-67,40,shadow)
  for(const u of [-106,-67])slab(u-.08,u+.08,-2.55,3.55,-67,40,shadow)
  for(const v of [-67,40]){
    slab(-106.1,-66.9,2.5,3.67,v-.16,v+.16,con)
    slab(-106.2,-66.8,3.54,3.7,v-.22,v+.22,cap)
  }
  for(let v=-63;v<38;v+=8){
    const u=-86.16+v*.014
    slab(u-.27,u+.27,-2.1,2.55,v-.38,v+.38,con)
    for(const s of [-1,1])block(m,u+s*5-.21,u+s*5+.21,2.42,2.53,v-.85,v+.85,[1.1,1.08,1.02],false)
  }
  // York Street median arcade and the east Teamway panes. WSP, Union
  // Station heritage impact assessment (2021), plates 56-57. Dimensions
  // and bay counts are estimates. Each opening stays behind the curb.
  const east=v=>{
    const i=york.findIndex(r=>r[0]>=v),a=york[i-1],b=york[i],t=(v-a[0])/(b[0]-a[0])
    return a[1]+a[4]+2+(b[1]+b[4]-a[1]-a[4])*t
  }
  for(let v=-63;v<33;v+=8){
    const arc=t=>1.52+.80*(1-(2*t-1)**2)
    const mullion=[.116,.12,.126],pane=[.060,.105,.135]
    const panel=(a,b,lo,L,hi,H,offset,c)=>{
      const pt=(w,y)=>P(east(w)-offset,y,w)
      m.quad(pt(a,lo),pt(a,hi),pt(b,H),pt(b,L),c)
    }
    for(let j=0;j<6;j++){
      const a=v+.38+7.24*j/6,b=v+.38+7.24*(j+1)/6
      const u=-86.16+.014*a,U=-86.16+.014*b,y=arc(j/6),Y=arc((j+1)/6)
      const lo=k=>P(u+k,y,a),hi=k=>P(U+k,Y,b)
      for(const k of [-.27,.27]){
        const q=[lo(k),P(u+k,2.52,a),P(U+k,2.52,b),hi(k)]
        m.quad(...(k<0?q:q.reverse()),con)
      }
      m.quad(lo(-.27),hi(-.27),hi(.27),lo(.27),shadow)
      panel(a,b,-1.25,-1.25,y,Y,.032,pane)
      panel(a,b,y,Y,2.52,2.52,.034,cap)
      panel(a,a+.06,-1.25,-1.25,y,y,.05,mullion)
    }
    for(const h of [-.32,.61,1.54])panel(v+.38,v+7.62,h,h,h+.05,h+.05,.054,mullion)
  }
  // Enclosed connector between the existing south wings. Original outline
  // retained to the nearest decimetre. Height of the underside estimated.
  const link=(a,b,y,Y,v,V,c)=>block(house,a,b,y,Y,v,V,c,false)
  link(-102.68,-70,5.25,8.99,-88.38,-82.81,con)
  for(const v of [-88.39,-82.8]){
    link(-102.55,-70.1,5.74,8.39,v-.04,v+.04,[.059,.093,.124])
    for(let u=-102;u<-70;u+=2)link(u-.05,u+.05,5.7,8.43,v-.08,v+.08,shadow)
  }
  const mix=(a,b,t)=>a.map((x,k)=>x+(b[k]-x)*t)
  for(let i=1;i<york.length;i++){
    const a=york[i-1],b=york[i]
    const strip=(p,q,f,g,col)=>m.quad(f(p),g(p),g(q),f(q),col)
    const point=(f,h)=>r=>P(r[1]+f(r),r[2]+h,r[0])
    strip(a,b,point(r=>-r[4],0),point(r=>r[4],0),asphalt)
    for(const s of [-1,1]){
      const inner=r=>s*r[3],edge=r=>s*r[4],walk=r=>s*(r[4]+2)
      const top=(p,q,f,g,y,c)=>strip(p,q,point(s>0?f:g,y),point(s>0?g:f,y),c)
      const face=(f,y,Y,c)=>strip(a,b,point(f,s>0?y:Y),point(f,s>0?Y:y),c)
      top(a,b,r=>inner(r)+s*.13,r=>inner(r)+s*.26,.017,yellow)
      top(a,b,r=>edge(r)-s*.23,r=>edge(r)-s*.1,.017,paint)
      if(i>=3&&i<=10){
        top(a,b,()=>0,inner,.19,con)
        face(inner,.19,0,shadow)
        if(i===3||i===10){
          const r=i===3?a:b,u=r[1]+s*r[3]/2
          block(m,u-r[3]/2,u+r[3]/2,r[2],r[2]+.188,r[0]-.01,r[0]+.01,shadow,false)
        }
      }
      top(a,b,edge,walk,.15,cap)
      face(edge,0,.15,con)
      // Retaining walls behind the walks, closing the side of the cut.
      const wall=(r,h)=>P(r[1]+walk(r),h,r[0])
      const crown=r=>r[0]<-67?Math.max(r[2]+.2,2.9+.109*(r[0]+67)):r[0]>40?r[2]+.2+Math.max(0,(49-r[0])*.45):2.9
      const lip=r=>wall(r,crown(r)),outside=r=>P(r[1]+s*19,crown(r)-.18,r[0])
      strip(a,b,s>0?point(walk,.15):lip,s>0?lip:point(walk,.15),con)
      strip(a,b,s>0?lip:outside,s>0?outside:lip,shadow)
      strip(a,b,s>0?outside:point(()=>s*19,-1),s>0?point(()=>s*19,-1):outside,shadow)
      for(let v=Math.ceil(a[0]/9)*9-9;v<b[0];v+=9){
        const lo=Math.max(v,a[0]),hi=Math.min(v+3,b[0])
        if(hi<=lo)continue
        const at=t=>mix(a,b,(t-a[0])/(b[0]-a[0]))
        top(at(lo),at(hi),r=>(inner(r)+edge(r))*.5-s*.07,r=>(inner(r)+edge(r))*.5+s*.07,.018,paint)
      }
    }
  }
}
