import{UV,LAMP,pool}from'./station_kit.js'

// Three mapped sections from the Union end. The October 2026 photos give
// proportions, not surveyed wall heights or exact door locations.
export function pickeringRooms(B,pf,start){
  const {F,top}=pf,{m,d}=B,bays=[],metal=[.76,.77,.76],edge=[.59,.60,.60],base=[.46,.45,.42],dark=[.12,.15,.17]
  const box=(mesh,a,b,y,l,h,w,col)=>F.box(mesh,a,b,top+y,l,h,w,col)
  const mid=pf.span(start+60)
  if(!mid)return bays
  const island=mid[1]-mid[0]>5
  const centre=(mid[0]+mid[1])/2
  // Keep the central stair and lift approaches open. Reserve each wall and
  // post separately so passenger placement can still use the interior.
  function post(a,b){
    if(!pf.free(a,b,.24,.24,.36))return
    pf.claim(a,b,.24,.24)
    box(m,a,b,.39,.41,.78,.41,base)
    box(d,a,b,.77,.46,.13,.46,metal)
    box(m,a,b,1.86,.155,2.14,.155,metal)
  }
  function frame(a,b,w){
    box(m,a,b,3.17,.18,.58,w,metal)
    F.cross(B.signs,a-.095,b-.56,top+3.17,1.43,.48,UV.up,1)
    for(const s of [-1,1])box(m,a+3.96,b+s*(w/2-.08),3.17,7.92,.58,.16,metal)
    for(const u of [0,2.65,5.3,7.94]){
      if(u)box(m,a+u,b,3.03,.12,.18,w-.19,edge)
      for(const s of [-1,1])post(a+u,b+s*(w/2-.46))
    }
    bays.push([a+4,b,w,0])
  }
  function wall(a,b,l){
    if(!pf.free(a,b,l/2,.08,.29)){
      // Shorten a section at a lift instead of leaving the whole bay empty.
      if(l>4)for(const s of [-1,1])wall(a+s*l/4,b,l/2-.03)
      return
    }
    pf.claim(a,b,l/2,.09)
    box(m,a,b,.34,l,.68,.16,base)
    const p=(x,y)=>F.P(a+x,b,top+y)
    B.glass.quad(p(-l/2,.68),p(l/2,.68),p(l/2,2.93),p(-l/2,2.93),[1,1,1])
    for(const h of [.7,1.25,1.8,2.35])box(d,a,b,h,l,.052,.085,metal)
    for(const v of l>4?[-.49,-.25,0,.25,.49]:[-.49,0,.49])box(v===0?m:d,a+v*l,b,1.8,.065,2.26,.11,edge)
  }
  for(const [i,lo,hi] of [[0,8,32],[1,36,84],[2,88,120]]){
    const left=start+lo,right=start+hi,len=hi-lo,a=(left+right)/2
    const w=island?(i===1?3.98:3.06):(i===1?3.18:2.88),h=w/2
    const b=island?centre:mid[0]+.31+h
    if(!pf.fits(a,b,len/2,h,.17))continue
    const im=m.p.length,id=d.p.length,di=d.i.length
    if(!i)frame(start,b,w)
    const rise=.52*h
    F.down(m,left,right,b-h,b+h,top+2.92,[.64,.67,.68])
    box(m,a,b,3.47+rise,len,.07,.13,metal)
    for(const s of [-1,1]){
      const x=b+s*h,l=Math.min(x,b),r=Math.max(x,b)
      const y=top+3.46,yl=y+(s>0?rise:0),yr=y+(s<0?rise:0)
      // Match the eight-metre shelter footprints used by the weather system.
      for(let t=0;t<len;t+=8)F.up(m,left+t,left+t+8,l,r,yl,metal,yr)
      box(m,a,x-s*.06,3.19,len,.56,.12,edge)
      box(d,a,x,3.46,len,.055,.07,metal)
      const end=s<0?left:right
      box(m,end,b,3.19,.14,.56,w,metal)
      const p=(z,v)=>F.P(end+s*.05,b-s*z,y+v)
      // Two sloping halves of the gable with horizontal louvres.
      m.quad(p(-h,0),p(0,0),p(0,rise),p(-h+.045,.012),dark)
      m.quad(p(0,0),p(h,0),p(h-.045,.012),p(0,rise),dark)
      for(let j=1;j<7;j++)box(d,end+s*.074,b,3.46+rise*j/7,.048,.045,w*(1-j/7),metal)
    }
    const n=Math.round(len/8),pitch=len/n
    for(let k=0;k<n;k++){
      const u=left+(k+.5)*pitch
      bays.push([u,b,w,pitch/2])
      for(const s of [-1,1]){
        const z=b+s*(island?1.46:1.00)
        // Recessed entries between runs. The stair and elevator have
        // priority over glass where a landing projects through the wall.
        wall(u,z,pitch-(k%2?1.65:.22))
        box(B.lamps,u,b+s*(h-.54),2.898,2.2,.04,.115,LAMP)
      }
      pool(B,F,u,b,top,pitch/2,w)
    }
    for(const t of [left+.2,right-.2])for(const s of [-1,1]){
      const half=island?1.46:1.00,z=b+s*(half+.61)/2,v=half-.61
      if(!pf.free(t,z,.09,v/2,.3))continue
      pf.claim(t,z,.09,v/2)
      box(m,t,z,.34,.16,.68,v,base)
      box(B.glass,t,z,1.8,.022,2.24,v,[1,1,1])
      box(m,t,b+s*.61,1.46,.1,2.92,.1,edge)
      box(d,t,z,1.27,.09,.055,v,metal)
    }
    for(const [mesh,first] of [[m,im],[d,id]])(mesh.bayRanges??=[]).push([first,mesh.p.length,top,F,b,w,a,'pickering'])
    const detail=d.roofDetail??=[]
    for(let j=di;j<d.i.length;j++)detail.push(d.i[j])
    d.i.length=di
  }
  return bays
}
