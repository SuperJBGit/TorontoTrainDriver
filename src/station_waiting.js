import{LAMP,pool}from'./station_kit.js'

const white=[.76,.77,.75],metal=[.54,.57,.58],rail=[.33,.37,.38],charcoal=[.022,.029,.034],glass=[1,1,1]
const ring=Array.from({length:8},(_,k)=>[.117*Math.cos(k*Math.PI/4),.117*Math.sin(k*Math.PI/4)])

// One 8 m span. Dates and sources in the station survey. Positions of
// individual mullions, lamps and openings are proportional estimates.
export function waitingBay(B,pf,a,c,w,previous,style,index){
  const {m,d}=B,{F,top}=pf,h=w/2,left=a-4,right=a+4
  const bram=style==='bramalea',bronte=style==='bronte'
  const y=bram?3.31:3.48,depth=bram?.87:bronte?.40:.33
  const soffit=bram?[.26,.28,.29]:[.71,.715,.70],trim=bram?charcoal:metal
  const box=(mesh,u,b,z,l,t,s,col)=>F.box(mesh,u,b,top+z,l,t,s,col)
  const point=(u,b,z)=>F.P(u,b,top+z)
  F.down(m,left,right,c-h,c+h,top+y,soffit)
  F.up(m,left,right,c-h,c+h,top+y+depth,[.53,.55,.55])
  for(const s of [-1,1]){
    // Vertical faces meet the top and soffit without internal box walls.
    const q=(u,z)=>point(a+u*s,c+s*h,y+z)
    m.quad(q(-4,0),q(4,0),q(4,depth),q(-4,depth),trim)
    const end=(b,z)=>point(a+4*s,c-s*b,y+z)
    m.quad(end(-h,0),end(h,0),end(h,depth),end(-h,depth),trim)
    const light=c+s*(h-(bram?.48:.39))
    if(bronte){
      // Recessed round lights in rows parallel to the rails.
      for(const u of [-2.67,0,2.67]){
        const p=k=>point(a+u+ring[k][0],light+ring[k][1],y-.015)
        for(const k of [1,3,5])B.lamps.quad(p(0),p(k),p(k+1),p(k+2),LAMP)
      }
    }else if(bram){
      for(const u of [-3,-1,1,3])F.down(B.lamps,a+u-.30,a+u+.30,light-.09,light+.09,top+y-.016,LAMP)
      if(s===1)for(const u of [-2,0,2])F.down(d,a+u-.012,a+u+.012,c-h,c+h,top+y-.008,charcoal)
    }else F.down(B.lamps,left+.9,right-.9,light-.067,light+.067,top+y-.014,LAMP)
    // The broad concrete feet must stay outside stair and lift clearances.
    if(bram||s===1){
      const b=c+(bram?s*h*.70:0),r=bram?.37:.18
      for(const u of [a,a-1.7,a+1.7]){
        if(!pf.free(u,b,r,r,.59))continue
        pf.claim(u,b,r+.03,r+.03)
        if(bram){
          box(m,u,b,.435,.69,.87,.69,[.51,.51,.49])
          box(d,u,b,.855,.73,.14,.73,metal)
          box(m,u,b,(y+.87)/2,.22,y-.87,.22,white)
        }else box(m,u,b,y/2,bronte?.24:.29,y,bronte?.24:.29,bronte?rail:white)
        break
      }
    }
  }
  pool(B,F,a,c,top,4,w)
  if(!previous||Math.abs(previous[0]-a+8)>.01||Math.abs(previous[1]-c)>.23)return
  // Glass sits between the posts. Keep a break for access near every
  // third joint. Glass material already shows both faces of each pane.
  const u=a-4,opening=index%3===1,r=opening?3.05:3.68
  const offset=bram?Math.min(1.31,h*.42):0
  for(const b of bram?[c-offset,c+offset]:[c]){
    if(!pf.free(u,b,r,.12,.35))continue
    pf.claim(u,b,r,.14)
    const p=(x,z)=>point(u+x,b,z),base=bronte?.36:.28
    B.glass.quad(p(-r,base),p(r,base),p(r,y-.035),p(-r,y-.035),glass)
    box(m,u,b,base/2,2*r,base,.15,[.47,.47,.45])
    for(const l of [-r,r])box(m,u+l,b,(base+y)/2,.063,y-base,.087,metal)
    // Narrow intermediate mullions and pull surrounds sit against the
    // glass. Show the two exposed faces without invisible caps.
    function trim(x,z,width,height,tint){
      for(const sign of [-1,1]){
        const p=(l,k)=>point(u+x+sign*l*width/2,b+sign*.035,z+k*height/2)
        d.quad(p(-1,-1),p(1,-1),p(1,1),p(-1,1),tint)
      }
    }
    for(const l of [-r/3,r/3])trim(l,(base+y)/2,.046,y-base,metal)
    if(bram)trim(0,1.06,2*r,.062,metal)
    else box(d,u,b,1.06,2*r,.062,.11,bronte?rail:metal)
    if(bram&&opening){
      trim(r-.87,1.35,.055,2.15,metal)
      trim(r-.45,2.43,.9,.055,metal)
      box(d,u+r-.16,b+.07,1.21,.032,.58,.045,rail)
    }
  }
}
