import{STEEL}from'./station_kit.js'

// Long waiting rooms on island platforms. Keep a clear corridor on
// both sides and leave a doorway in each transverse end. The bay
// lengths and the breaks around stairs and lifts are estimates.
export function hallBay(B,pf,a,c,w,style,opt={},ends,index=0){
  const {F,top}=pf
  const mint=style==='whitby',v=Math.min(1.26,w/2-(opt.narrow?.70:1.19))
  if(v<(opt.narrow?.68:.82)||opt.narrow&&!pf.fits(a,c,3.96,v+.09,1)||!pf.free(a,c,3.96,v+.085,.4))return false
  pf.claim(a,c,3.96,v+.085)
  const frame=opt.frame??(mint?[.31,.52,.414]:[.14,.15,.16]),base=opt.base??(mint?.36:.52),H=opt.height??(mint?3.58:3.48)
  const box=(mesh,u,b,y,l,h,d,color)=>F.box(mesh,a+u,c+b,top+y,l,h,d,color)
  const door=side=>{
    for(const hand of [-1,1]){
      const P=(u,y)=>F.P(a+side*3.94,c+hand*u,top+y)
      B.glass.quad(P(.53,0),P(v,0),P(v,H),P(.53,H),[1,1,1])
      box(B.m,side*3.94,hand*.53,H/2,.08,H,.07,frame)
    }
    box(B.m,side*3.94,0,H-.07,.12,.14,2*v,frame)
  }
  for(const side of [-1,1]){
    const b=side*v
    // Faces buried in the head and sill can be skipped. Flat trim has
    // one visible face on the platform and one inside the room.
    const trim=(x,y,l,h,d,col)=>{
      if(!ends)return box(B.m,x,b,y,l,h,d,col)
      for(const t of [-1,1]){
        const P=(u,z)=>F.P(a+x+u*t,c+b+t*d/2,top+y+z)
        B.m.quad(P(-l/2,-h/2),P(l/2,-h/2),P(l/2,h/2),P(-l/2,h/2),col)
      }
    }
    if(style==='appleby'){
      // app2 and app3. Windows stop at each masonry pier. A single
      // muted tile course turns up the jambs. Pier spacing estimated.
      const tile=[.067,.308,.154],pier=index%3===2
      function blocks(x,y,l,h){
        const first=B.m.p.length
        box(B.m,x,b,y,l,h,.19,opt.wall)
        // Save the local coordinates before the deck grade is applied.
        const uv=B.m.blockUV??=[]
        for(let j=first;j<B.m.p.length;j+=3){
          const u=(B.m.p[j]-F.ox)*F.ax+(B.m.p[j+2]-F.oz)*F.az-a
          uv.push(j/3,Math.round(u*30),1+Math.round((B.m.p[j+1]-top)*35))
        }
      }
      blocks(0,base/2,8,base)
      blocks(0,3.24,8,.52)
      if(pier){
        blocks(0,1.99,1.2,1.98)
        for(const t of [-1,1])trim(t*.514,1.99,.171,1.98,.21,tile)
      }
      for(const t of pier?[-1,1]:[0]){
        const x=t*2.3,l=pier?3.4:8
        box(B.glass,x,b,1.99,l,1.98,.02,[1,1,1])
        trim(x,.907,l,.18,.21,tile)
        trim(x,1.035,l,.07,.135,frame)
        trim(x,2.945,l,.07,.135,frame)
      }
      for(const x of (pier?[-3.97,-2,-.63,.63,2,3.97]:[-3.97,-2,0,2,3.97]))trim(x,1.99,.06,1.98,.13,frame)
      continue
    }
    box(B.m,0,b,base/2,7.96,base,.16,opt.wall??[.53,.52,.49])
    box(B.glass,0,b,(H+base)/2,7.92,H-base,.02,[1,1,1])
    for(const x of [-3.93,-1.98,0,1.98,3.93])trim(x,(H+base)/2,.072,H-base,.084,frame)
    trim(0,H-.04,7.96,.09,.1,frame)
    if(!mint){
      trim(0,base*.5,7.96,.034,.181,STEEL)
      trim(0,base,7.96,.055,.23,[.71,.7,.65])
      // Only the exposed face of a mortar joint is visible.
      for(let i=-3;i<=3;i++){
        const q=(x,y)=>F.P(a+i+x*side,c+b+side*.082,top+y)
        B.d.quad(q(-.014,.01),q(.014,.01),q(.014,.24),q(-.014,.24),STEEL)
      }
    }
  }
  // Rows of equal width share an interior. Only close the actual ends.
  if(ends)ends.push({a,c,v,door})
  else{door(-1);door(1)}
  return true
}

// Colours and approximate sill heights from platform photos. Keep the
// sill and glazing independent of the canopy span over each stair.
export const hallStyles={
  guildwood:{base:.26,frame:[.81,.82,.806],height:3.08},
  scarborough:{base:.34,frame:[.13,.105,.09],height:3.08,narrow:true},
  malton:{base:.32,frame:[.39,.49,.45],height:3.53},
  appleby:{base:1,wall:[.697,.69,.648],frame:[.074,.088,.083]},
  oak:{base:.39,frame:[.71,.69,.61],height:3.24},
  aldershot:{narrow:true,base:.51,frame:[.135,.16,.155]},
  cooksville:{base:.5,frame:[.18,.21,.195]}
}

// Short rooms between consecutive supports. Reserve the whole footprint
// before furnishing. Leave a 1.2 m entrance facing each walking strip.
export function shortRoom(B,pf,bays,style,milliken=false){
  const [a,c,w]=bays.at(-1),prev=bays.at(-2)
  if(!prev||Math.abs(a-prev[0]-8)>.001)return false
  const {F,top}=pf,elm=style==='elm',go=style==='agmil',u=a-4
  const b=elm?c+Math.min(.87,w/2-.47)-.85:(c+prev[1])/2
  const r=elm?3.34:go?2.5:3.1,v=.85,H=elm?3.19:go?3.55:3.35
  if(Math.abs(b-c)+1>w/2||Math.abs(b-prev[1])+1>prev[2]/2||!pf.free(u,b,r+.08,v+.07,1))return false
  pf.claim(u,b,r+.08,v+.07)
  const brick=style==='brampton',red=[.427,.214,.153]
  const dark=[.109,.125,.134],sill=brick?.66:elm?.09:.28,base=elm?dark:[.53,.54,.52]
  const box=(x,z,y,l,h,d,col)=>F.box(B.m,u+x,b+z,top+y,l,h,d,col)
  const pane=(x,z,dx,dz,y,Y,col,mesh=B.glass)=>{
    const p=(t,h)=>F.P(u+x+dx*t,b+z+dz*t,top+h)
    mesh.quad(p(-1,y),p(1,y),p(1,Y),p(-1,Y),col)
  }
  const mark=elm?[.85,.86,.82]:go?[.21,.55,.055]:[.56,.62,.64]
  for(const t of [-1,1]){
    box(t*r,0,sill/2,.12,sill,2*v,base)
    pane(t*r,0,0,v,sill,H,[1,1,1])
    box(t*r,0,H-.13,.09,.26,2*v,dark)
    box(t*r,0,H/2,.085,H,.08,dark)
    box(t*r,0,1.16,.055,.09,2*v,mark)
    box(0,t*v,H-.07,2*r,.14,.09,dark)
    for(const k of [-1,1]){
      const x=k*(r+.60)/2,l=r-.60,z=t*v
      box(k*r,z,H/2,.083,H,.083,dark)
      box(k*.6,z,H/2,.068,H,.082,dark)
      box(x,z,sill/2,l,sill,.12,base)
      pane(x,z,l/2,0,sill,H,[1,1,1])
      if(brick){
        // Brampton south. Segmental arches, with the spring line
        // estimated relative to the rail on the approach photograph.
        for(const j of [-1,1])box(x+j*(l/2-.16),z,2,.32,2.68,.158,red)
        const P=(i,y)=>F.P(u+x+t*(i/8-.5)*(l-.64),b+z+t*.073,top+y)
        const arch=i=>2.37+.51*Math.sin(Math.PI*i/8)
        for(let i=0;i<8;i++){
          const y=arch(i),h=arch(i+1)
          B.m.quad(P(i,y),P(i+1,h),P(i+1,H),P(i,H),red)
          B.m.quad(P(i,y-.068),P(i+1,h-.068),P(i+1,h),P(i,y),dark)
        }
        box(x,z,2.31,l-.64,.074,.11,dark)
        box(x,z,1.75,.057,2.2,.11,dark)
        continue
      }
      box(x,z,1.16,l,elm?.045:.086,.037,mark)
      if(elm)box(x,z,1.29,l,.045,.037,mark)
      if(milliken)for(let i=-3;i<=3;i++)for(const face of [-1,1])
        pane(x+i*.233,z+face*.016,face*.06,0,1.27,1.355,mark,B.m)
    }
  }
  return true
}
