// Prince Edward Viaduct over the Don. City of Toronto Archives construction
// photos, CSCE span table and TTC Asset Management Plan figs 8-5, 8-6.
// Pier stations follow OSM 195248139 flares. Heights, bracing and bearings
// are visual estimates. The lower deck is scenery, not a second active line.
import {beam} from './bridge_kit.js'

const stone=[.46,.428,.367],coping=[.61,.577,.494],foot=[.347,.327,.287]
const rib=[.123,.184,.171],lip=[.213,.287,.254],web=[.081,.127,.124]
const plate=[.17,.204,.199],iron=[.083,.1,.097],rail=[.445,.457,.446]
const piers=[80.3,136,215.5,310.7,392.7,448.5]
// From the packed terrain on both sides of each shaft, including the
// neighbouring tile beyond local x=500. All footings extend below grade.
const foundation=[10,3,-2,-2,6,15]
const spans=[[84.05,132.25,14.3,8],[139.05,212.65,23,12],[220.2,306,27,14],[314.9,388.5,22.5,12],[396.5,444.7,11.7,8]]
const ribs=[-9.35,-3.12,3.12,9.35]
export function isDonViaduct(k,origin){
  if(origin[0]!==1000||origin[1]!==-3000||k.P.length!==79||Math.abs(k.w-10.3)>.001)return false
  const [x,y,z]=k.P[0],[X,Y,Z]=k.P.at(-1)
  return Math.round(x*10)===1533&&Math.round(-z*10)===3532&&Math.round(y*10)===352&&
    Math.round(X*10)===6070&&Math.round(-Z*10)===4765&&Math.round(Y*10)===348
}
// Line 2 track plan sampled every 20 m relative to the packed road.
// Nominal railhead 5.5 m below roadway to allow a full T1 envelope.
const tracks=[
  [-2.74,-1.88,-1.63,-1.55,-1.53,-1.56,-1.59,-1.64,-1.7,-1.76,-1.84,-1.92,-2,-2.09,-2.19,-2.29,-2.38,-2.48,-2.59,-2.69,-2.79,-2.88,-2.96,-2.98,-2.84],
  [3.88,4.7,4.96,5.05,5.08,5.08,5.07,5.05,5,4.96,4.91,4.85,4.78,4.71,4.64,4.57,4.48,4.4,4.32,4.24,4.15,4.07,3.99,3.96,4.04]]
function track(i,s){
  const u=s/20,j=Math.floor(u),a=tracks[i]
  return a[j]+(a[j+1]-a[j])*(u-j)
}

export function* viaductFrame(k,{S,D},origin){
  if(!isDonViaduct(k,origin))return
  // s along the road, t positive north, d positive down from the pavement.
  const {P,c}=k
  function p(s,t,d){
    let lo=0,hi=P.length-1
    while(hi-lo>1){const j=(lo+hi)>>1;if(c[j]>s)hi=j;else lo=j}
    const a=P[lo],b=P[hi],f=(s-c[lo])/(c[hi]-c[lo])
    return [a[0]+(b[0]-a[0])*f-.2623158*t,a[1]+(b[1]-a[1])*f-d,a[2]+(b[2]-a[2])*f-.96498208*t]
  }
  const bar=(m,s,t,d,u,v,h,w,r,col,cap=false)=>beam(m,p(s,t,d),p(u,v,h),w,r,col,cap)
  // End walls follow the grade into the hill. Set the tunnel mouths back
  // behind the jambs so the rails disappear into shadow at either end.
  for(const [outer,inner,sign] of [[0,18,1],[k.len,462,-1]]){
    const side=12.85,stop=inner-sign*3.5
    const dark=[.029,.035,.034]
    const face=(s,l,r,top,base,col)=>{
      if(sign<0)[l,r]=[r,l]
      S.quad(p(s,l,base),p(s,r,base),p(s,r,top),p(s,l,top),col)
    }
    for(const t of [-side,side]){
      const a=t*sign>0?inner:outer,b=a===inner?outer:inner
      S.quad(p(a,t,11),p(b,t,11),p(b,t,.3),p(a,t,.3),stone)
      bar(S,outer,t,.61,inner,t,.61,.35,.62,coping,true)
    }
    face(inner,-side,side,5.95,11,foot)
    face(inner,-side,side,.3,1.13,coping)
    let edge=-side
    for(const i of [0,1]){
      const x=track(i,inner),l=x-2.26,r=x+2.26
      face(inner,edge,l,1.13,5.95,stone)
      face(stop,l,r,1.13,5.95,dark)
      const a=Math.min(stop,inner),b=Math.max(stop,inner)
      S.quad(p(a,l,1.13),p(a,r,1.13),p(b,r,1.13),p(b,l,1.13),iron)
      S.quad(p(a,l,5.95),p(b,l,5.95),p(b,r,5.95),p(a,r,5.95),dark)
      for(const t of [l,r]){
        const a=(t===l)===(sign===1)?inner:stop,b=a===inner?stop:inner
        S.quad(p(a,t,5.95),p(b,t,5.95),p(b,t,1.13),p(a,t,1.13),foot)
      }
      for(const t of [x-.7845,x+.7845]){
        bar(S,stop,t,5.9,inner,t,5.9,.55,.49,foot)
        bar(D,stop,t,5.58,inner,t,5.58,.074,.16,iron)
      }
      edge=r
    }
    face(inner,edge,side,1.13,5.95,stone)
    const end=sign>0?29:451
    bar(S,inner,0,6.74,end,0,6.74,21.4,.7,stone,true)
  }
  // Curved cutwaters, tapered shanks and stepped cornices around the caps.
  for(let i=0;i<piers.length;i++){
    const s=piers[i],base=p(s,0,0)[1]-foundation[i]
    function band(bot,top,a,b,col){
      const ring=(r,y)=>{
        const pts=[]
        for(const sign of [1,-1])for(let j=0;j<=5;j++){
          const theta=Math.PI*j/5
          pts.push(p(s+sign*r*Math.cos(theta),sign*(9.22+r*Math.sin(theta)),y))
        }
        return pts
      }
      const L=ring(a,bot),U=ring(b,top)
      for(let j=0;j<L.length;j++){
        const q=(j+1)%L.length
        S.quad(L[j],L[q],U[q],U[j],col)
      }
      // Cap the straight section and both half-rounds.
      S.quad(U[11],U[0],U[5],U[6],col)
      for(const j of [0,6])for(let n=0;n<2;n++)
        S.quad(U[j+n],U[j+n+1],U[j+5-(n+1)],U[j+5-n],col)
    }
    band(base,base-3.2,2.96,2.96,foot)
    band(base-3.2,7.5,2.72,2.12,stone)
    band(7.5,6.98,2.12,2.67,foot)
    band(6.98,6.41,2.85,2.85,coping)
    for(const side of [-1,1]){
      bar(D,s,side*11.7,base-3.1,s,side*11.19,7.15,1.21,.58,coping,true)
      bar(D,s-.84,side*11.44,8.53,s+.84,side*11.44,8.53,.56,.45,foot,true)
    }
  }
  yield
  // Short western concrete approach. A separate shallow arch between
  // the hillside and pier A, with lighter edges to the reveals.
  for(let j=0;j<14;j++){
    const s=29+j*3.5,u=s+3.5,depth=x=>7.3+5.1*((x-53.5)/24.5)**2
    const a=depth(s),b=depth(u)
    for(const side of [-1,1]){
      const t=side*10.7,l=side<0?s:u,r=side<0?u:s
      S.quad(p(l,t,depth(l)),p(r,t,depth(r)),p(r,t,6.38),p(l,t,6.38),stone)
      bar(D,s,t,a-.24,u,t,b-.24,.26,.51,coping)
    }
    S.quad(p(s,10.7,a),p(u,10.7,b),p(u,-10.7,b),p(s,-10.7,a),foot)
  }
  // Steel arch sections. Each curved girder is a vertical-sided box
  // with paired rolled edges, spandrel posts and alternating web braces.
  for(let i=0;i<spans.length;i++){
    const [a,b,d,n]=spans[i],step=(b-a)/n
    const depth=j=>7.6+(d-7.6)*(2*j/n-1)**2
    for(let j=0;j<=n;j++){
      const s=a+j*step,u=s+step,y=depth(j),z=depth(j+1),h=y-1.08
      if(j===0||j===n){
        const x=piers[i+(j===n?1:0)]
        for(const t of ribs){
          bar(S,x,t,y+.37,s,t,y+.37,1.8,.84,stone,true)
          bar(D,s-.54,t,y-.18,s+.54,t,y-.18,1.29,.46,iron,true)
          bar(D,s,t-.73,y-.43,s,t+.73,y-.43,.44,.44,lip,true)
        }
      }
      for(const t of ribs){
        if(h>6.92)bar(S,s,t,6.41,s,t,h,.41,.43,rib)
        if(j===n)continue
        const x=t-.34,X=t+.34
        S.quad(p(s,x,y),p(u,x,z),p(u,x,z-1.13),p(s,x,y-1.13),rib)
        S.quad(p(u,X,z),p(s,X,y),p(s,X,y-1.13),p(u,X,z-1.13),rib)
        S.quad(p(s,X,y),p(u,X,z),p(u,x,z),p(s,x,y),web)
        S.quad(p(s,x,y-1.13),p(u,x,z-1.13),p(u,X,z-1.13),p(s,X,y-1.13),lip)
        if(Math.abs(t)>8){
          for(const e of [.08,1.04])bar(D,s,t,y-e,u,t,z-e,.91,.14,lip)
          bar(D,s,t,y-1.13,s,t,y,.84,.15,lip)
          if(Math.min(y,z)>8.6)
            bar(S,s,t,j%2?6.47:y-1.08,u,t,j%2?z-1.08:6.47,.21,.21,web)
        }
      }
      if(j===n)continue
      if(j%2===0)bar(S,s,-9.35,y-.61,s,9.35,y-.61,.36,.5,web)
      // One pair of diagonal ties across each two-panel bay.
      if(j%2===0)for(const sign of [-1,1])
        bar(D,s,sign*9.35,y-.56,s+2*step,sign*3.12,depth(j+2)-.56,.21,.25,rib)
    }
    yield
  }
  // Transverse beams at roughly 6.4 m pitch, outer window frames and
  // deck haunches. The middle column follows the space between tracks.
  const n=70,step=444/n
  for(let j=0;j<=n;j++){
    const s=18+j*step,u=s+step,mid=(track(0,s)+track(1,s))/2
    bar(S,s,-12.99,.68,s,12.99,.68,.45,.76,rib,true)
    bar(S,s,-9.9,6.39,s,9.9,6.39,.55,.55,web,true)
    for(const t of [-9.35,mid,9.35])bar(S,s,t,.74,s,t,6.35,.36,.36,rib)
    for(const side of [-1,1]){
      bar(S,s,side*9.35,3.43,s,side*12.37,.74,.33,.31,lip)
      if(j<n&&j%2===0)bar(D,s,side*9.35,5.92,s+2*step,side*9.35,.98,.16,.17,web)
    }
    if(j%12===0)yield
  }
  // Direct fixation beams and two exposed running rails per track.
  // Maintenance walk edges and railings sit outside the vehicle paths.
  for(let j=0;j<35;j++){
    const s=18+2*j*step,u=s+2*step
    for(const t of ribs)bar(S,s,t,6.14,u,t,6.14,.54,.77,rib)
    for(const t of [-9.35,9.35])bar(S,s,t,.75,u,t,.75,.37,.87,rib)
    for(const e of [-1,1]){
      bar(S,s,e*8.24,5.56,u,e*8.24,5.56,1.58,.18,plate)
      bar(D,s,e*8.96,4.42,u,e*8.96,4.42,.073,.073,lip)
      for(let h=0;h<4;h++){
        const l=s+h*step/2
        bar(D,l,e*8.96,5.5,l,e*8.96,4.42,.07,.07,lip)
      }
    }
    for(const i of [0,1])for(const offset of [-.7845,.7845]){
      const l=track(i,s)+offset,r=track(i,u)+offset
      bar(S,s,l,5.9,u,r,5.9,.55,.49,stone)
      bar(D,s,l,5.58,u,r,5.58,.074,.16,rail)
    }
    if(j%8===0)yield
  }
}


// Prince Edward Viaduct, Don section. Positive lateral offset faces south.
// The packed 19 m carriageway includes the two cycle lanes. Stripe widths
// and walk offsets are estimates within the measured road and model frame.
export function* donSurface(k,O,at){
  const {S,D}=O
  const asphalt=[.093,.093,.10], edge=[.34,.34,.32], walk=[.46,.45,.42]
  const yellow=[.88,.61,.08], white=[.78,.77,.69]
  const xyz=(p,l,h)=>[p.x-p.dz*l,p.y+h,p.z+p.dx*l]
  const strip=(mesh,a,b,l,r,h,g,color)=>mesh.quad(xyz(a,l,h),xyz(a,r,g),xyz(b,r,g),xyz(b,l,h),color)
  const count=Math.ceil(k.len/6)
  for(let j=0;j<count;j++){
    if(j%12===0)yield
    const u=k.len*j/count,v=k.len*(j+1)/count
    const a=at(k,u),b=at(k,v)
    strip(S,a,b,-9.5,9.5,0,0,asphalt)
    strip(S,a,b,13.1,-13.1,-.30,-.30,edge)
    for(const side of [-1,1]){
      const band=(l,r,h,g,col)=>side===1?strip(S,a,b,l,r,h,g,col):strip(S,a,b,-r,-l,g,h,col)
      band(9.5,9.5,0,.18,edge)
      band(9.5,13.1,.18,.18,walk)
      band(13.1,13.1,.18,-.30,edge)
      const x=7.75*side
      strip(D,a,b,x-.09,x+.09,.025,.025,white)
    }
    for(const x of [-1.69,-1.41])strip(D,a,b,x-.07,x+.07,.025,.025,yellow)
    for(let m=Math.floor(u/10)*10;m<v;m+=10){
      if(m+3<=u)continue
      const p=at(k,Math.max(u,m)),q=at(k,Math.min(v,m+3))
      for(const x of [-4.65,1.55,4.65])strip(D,p,q,x-.075,x+.075,.025,.025,white)
    }
  }
}

// The Luminous Veil is 5 m tall with rods at 120 mm spacing. Mast spacing,
// colour, rod width and the parapet section are approximations for this view.
export function* luminousVeil(k,{S,D,F},at,beam){
  const mast=[.33,.36,.37],rail=[.24,.29,.29],cap=[.45,.46,.44]
  const pos=(p,l,y)=>[p.x-l*p.dz,p.y+y,p.z+l*p.dx]
  const bays=40,n=Math.round(k.len/bays/.36) // each strip represents three rods at rail viewing distances
  for(let i=0;i<bays;i++){
    const a=at(k,i*k.len/bays),b=at(k,(i+1)*k.len/bays)
    for(const sign of [-1,1]){
      const p=(f,l,y)=>pos(f,sign*l,y)
      const run=(m,l,y,w,h,c)=>beam(m,p(a,l,y),p(b,l,y),w,h,c)
      run(S,12.86,.46,.42,.56,rail)
      run(S,12.86,1.2,.4,.17,cap)
      run(S,12.74,5,.33,.23,mast)
      run(D,13.27,4.85,.1,.1,rail)
      for(const f of i===0?[a,b]:[b]){
        beam(S,p(f,13.02,.2),p(f,13.45,3.5),.21,.21,mast)
        beam(S,p(f,13.45,3.5),p(f,12.75,5),.17,.17,mast)
        beam(D,p(f,13.45,3.5),p(f,13.27,4.85),.09,.09,rail)
      }
      const node=(t,h)=>{
        const u=p(a,12.74,h),v=p(b,12.74,h)
        return [u[0]+t*(v[0]-u[0]),u[1]+t*(v[1]-u[1]),u[2]+t*(v[2]-u[2])]
      }
      for(let j=0;j<n;j++){
        const l=(j+.435)/n,r=(j+.565)/n
        const A=node(l,.7),B=node(r,.7),C=node(r,4.91),E=node(l,4.91)
        F.quad(A,B,C,E,mast)
        F.u.push(.25,.25,.25,.25,.25,.25,.25,.25) // opaque chain intersection, double-sided
      }
    }
    yield
  }
}
// Don section only. Join the 13.1 m deck edges to the narrower approach,
// retaining the 19 m roadway through the complete transition.
export function donWalkEnds(S,ramp,pe,sign){
  const total=ramp.at(-1).d
  if(total<3||ramp.some(v=>v.join)||ramp.at(-1).w<9.7)return
  const walk=[.46,.45,.42],stone=[.34,.34,.32]
  const pt=(v,l,h)=>{
    const dx=v.d?v.dx:sign*pe.dx,dz=v.d?v.dz:sign*pe.dz
    return [v.x-dz*l,h,v.z+dx*l]
  }
  const first=ramp[0],base=pe.y-2.8
  // Short return wall below the road and footway. Stay inside the rail
  // deck outline at the nearest vertical face.
  S.quad(pt(first,-13.1,base),pt(first,-13.1,pe.y-.03),
         pt(first,13.1,pe.y-.03),pt(first,13.1,base),stone)
  for(const side of [-1,1]){
    let a
    for(const v of ramp){
      const f=v.d/total,r=side*(13.1-3.42*f)
      const h=v.d?v.y+.155*(1-f)+.004*f:pe.y+.18
      const b=[pt(v,side*9.5,v.d?v.y-.035:pe.y),pt(v,side*9.5,h),
               pt(v,r,h),pt(v,r,base)]
      if(a)for(let j=0;j<3;j++){
        const c=j===1?walk:stone
        if(side===1)S.quad(a[j],a[j+1],b[j+1],b[j],c)
        else S.quad(b[j],b[j+1],a[j+1],a[j],c)
      }
      a=b
    }
  }
}
