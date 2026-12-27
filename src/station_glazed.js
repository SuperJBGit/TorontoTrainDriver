import{LAMP,pool,WHITE,STEEL}from'./station_kit.js'
const ink=[.026,.031,.033],silver=[.50,.50,.46],board=[.046,.052,.057],glass=[1,1,1]

// Bloor (Sep 2025), Burlington (2024), Eglinton (Apr 2025).
// Eight-metre spans. Post pitch, plate thickness and glazing offsets estimated.
export function glazedBay(B,pf,a,c,w,last,style,index){
 const {F,top}=pf,{m,d}=B
 const burl=style==='burlington',egl=style==='eglinton',bloor=style==='bloor'
 const h=w/2,y=burl?3.19:3.34,rise=burl?.53:0,t=bloor?.29:egl?.47:.24
 const edge=egl?ink:burl?STEEL:silver
 const Y=v=>top+y+rise*(v/w+.5)
 const P=(l,v,z=0)=>F.P(a+l,c+v,Y(v)+z)
 const box=(M,l,v,z,L,H,D,col)=>F.box(M,a+l,c+v,top+z,L,H,D,col)
 F.down(m,a-4,a+4,c-h,c+h,Y(-h),burl?board:[.34,.34,.32],Y(h))
 F.up(m,a-4,a+4,c-h,c+h,Y(-h)+t,silver,Y(h)+t)
 for(const s of [-1,1]){
  m.quad(P(-4*s,h*s),P(4*s,h*s),P(4*s,h*s,t),P(-4*s,h*s,t),edge)
  m.quad(P(4*s,h*s),P(4*s,-h*s),P(4*s,-h*s,t),P(4*s,h*s,t),edge)
  const v=s*(h-.44)
  for(const l of burl?[0]:[-2,2]){
   const u=bloor?.19:.38
   if(burl){
    box(m,0,v,Y(v)-top-.048,.86,.076,.34,ink)
    box(B.lamps,0,v,Y(v)-top-.09,.54,.015,.14,LAMP)
    continue
   }
   B.lamps.quad(P(l-u,v-.115,-.018),P(l+u,v-.115,-.018),P(l+u,v+.115,-.018),P(l-u,v+.115,-.018),LAMP)
  }
 }
 const v=burl?-.48:egl?(c>0?.36:-.36):0
 for(const u of [0,-1.8,1.8]){
  if(!pf.free(a+u,c+v,.22,.23,.48))continue
  pf.claim(a+u,c+v,.24,.24)
  const H=Y(v)-top
  box(m,u,v,H/2,.26,H,.27,bloor?silver:edge)
  break
 }
 pool(B,F,a,c,top,4,w)
 if(!last||Math.abs(last[0]-a+8)>.01||Math.abs(last[1]-c)>.25)return
 // Leave periodic door gaps and preserve stairs, lifts and their landings.
 const r=index%3===0?2.85:3.66,base=bloor?.78:.32
 for(const b of bloor?[-.94,.94]:[v]){
  if(!pf.free(a-4,c+b,r,.095,.54))continue
  pf.claim(a-4,c+b,r,.115)
  const H=Y(b)-top-.045
  const pt=(x,z)=>F.P(a-4+x,c+b,top+z)
  B.glass.quad(pt(-r,base),pt(r,base),pt(r,H),pt(-r,H),glass)
  box(m,-4,b,base/2,2*r,base,.16,[.42,.41,.39])
  for(const k of [-1,1])box(m,-4+k*r,b,(base+H)/2,.074,H-base,.11,edge)
  for(const k of [-.5,0,.5])for(const s of [-1,1]){
   const p=(x,z)=>F.P(a-4+k*r+s*x,c+b+s*.037,top+z)
   d.quad(p(-.024,base),p(.024,base),p(.024,H),p(-.024,H),edge)
  }
  box(d,-4,b,1.1,2*r,.056,.085,egl?ink:silver)
 }
}

// Streetsville. One low metal hip over each mapped pair of stairheads.
// Keep the stair wells and signs, with white glazed doors at both ends.
export function stairHouses(B,pf,fx){
 const {F,top}=pf,{m,d}=B
 for(const [f0,f1] of [[.23,.37],[.725,.857]]){
  const a=(fx(f0)+fx(f1))/2,r=(fx(f1)-fx(f0))/2
  const s=pf.span(a),b=(s[0]+s[1])/2,h=1.68,H=3.12,e=h+.68
  if(!pf.fits(a,b,r,e,.35))continue
  pf.claim(a,b,r+.55,h+.1)
  ;(pf.accessRoofs??=[]).push([a,b,r+.4,e])
  const p=(l,v,z)=>F.P(a+l,b+v,top+z)
  const box=(M,l,v,z,L,Y,W,c)=>F.box(M,a+l,b+v,top+z,L,Y,W,c)
  const coat=[.72,.70,.64],rim=[.69,.66,.56],R=r+.65,E=H+.72,T=E+.91
  const start=m.p.length
  F.down(m,a-R,a+R,b-e,b+e,top+H,[.42,.41,.38])
  for(const k of [-1,1]){
   const l=R-e
   m.quad(p(k*R,k*e,E),p(k*l,0,T),p(-k*l,0,T),p(-k*R,k*e,E),coat)
   const t=p(k*l,0,T)
   m.quad(p(k*R,k*e,E),p(k*R,-k*e,E),t,t,coat)
   box(m,0,k*e,H+.36,2*R,.72,.10,rim)
   box(m,k*R,0,H+.36,.10,.72,e*2,rim)
   // Raised gable vents over the two flights, repeated on both sides.
   for(const u of [-r*.51,r*.51]){
    const tip=p(u,k*1.91,T+.57)
    m.quad(p(u-k*1.58,k*1.91,E),p(u+k*1.58,k*1.91,E),tip,tip,coat)
    for(const side of [-1,1]){
     const at=(l,v,z)=>p(u+side*l,k*v,z)
     const q=[at(1.64,0,E+.18),at(0,0,T+.65),at(0,2.02,T+.65),at(1.64,2.02,E+.18)]
     if(side!==k)q.reverse()
     m.quad(...q,coat)
    }
   }
   for(const v of [-h,h])box(m,k*r,v,.31,.36,.62,.36,silver)
   // End doors sit flush in the white frame.
   const end=(v,z)=>p(k*r,k*v,z)
   B.glass.quad(end(-h,.12),end(h,.12),end(h,2.43),end(-h,2.43),glass)
   box(m,k*r,0,1.23,.12,2.46,.12,WHITE)
   for(const z of [.12,1.04,2.36])box(m,k*r,0,z,.14,.136,2*h,WHITE)
   for(const v of [-.38,.38])box(d,k*(r+.075),v,1.16,.04,.36,.045,STEEL)
   // Door jambs, transom and a solid kick plate under the glazed sides.
   for(const v of [-h,-.86,.86,h])box(m,k*r,v,H/2,.09,H,.097,WHITE)
   box(m,k*r,0,2.45,.12,.12,2*h,WHITE)
   box(m,0,k*h,.22,2*r,.44,.14,[.39,.39,.35])
   B.glass.quad(p(-r,k*h,.44),p(r,k*h,.44),p(r,k*h,H),p(-r,k*h,H),glass)
   const n=Math.round(2*r/2.4)
   for(let j=1;j<n;j++)box(d,-r+2*r*j/n,k*h,(H+.44)/2,.062,H-.44,.09,WHITE)
   box(d,0,k*h,1.08,2*r,.093,.096,[.29,.55,.064])
   box(m,k*r,0,2.79,.10,.53,2*h,WHITE)
  }
  ;(m.bayRanges??=[]).push([start,m.p.length,top,F,b,e*2,a,'street'])
  for(let l=-r+2;l<r;l+=5)F.down(B.lamps,a+l-.64,a+l+.64,b-.10,b+.10,top+H-.02,LAMP)
  pool(B,F,a,b,top,r,e*2)
 }
}
