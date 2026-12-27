function curve(a,b,turn,from){
 const length=b.z-a.z
 const x=from||!a.tip?a.x:0,y=from||!b.tip?b.x:0
 const u=from||!a.tip?a.m:0,v=from||!b.tip?b.m:0
 const mean=(y-x)/length
 // Constant change of gradient over the first and last quarter.
 const m=(mean-(u+v)/8)/.75,k=length/4
 function sample(z){
  const d=z-a.z,r=b.z-z,t=d/length
  let pos,slope
  if(!turn){
   const p=3*mean-2*u-v,q=u+v-2*mean
   pos=x+d*(u+t*(p+q*t))
   slope=u+t*(2*p+3*q*t)
  }else if(d<k){
   slope=u+(m-u)*d/k
   pos=x+d*(u+slope)/2
  }else if(r<k){
   slope=v+(m-v)*r/k
   pos=y-r*(v+slope)/2
  }else{
   pos=x+k*(u-m)/2+d*m
   slope=m
  }
  // Sections are perpendicular to the main, so project the gauge.
  return {z,x:pos,slope}
 }
 return sample
}

// Top and side faces share identical edges across all slice boundaries.
function strip(quad,a,b,l,r,L,R,top,base,col,side){
 if(r<=l&&R<=L)return
 const p=[l,top,a],q=[r,top,a],u=[R,top,b],v=[L,top,b]
 quad(p,q,u,v,col)
 quad([l,base,a],p,v,[L,base,b],side)
 quad(q,[r,base,a],[R,base,b],u,side)
}

// The survey polyline changes heading abruptly at some ten-metre
// vertices. Average its lateral displacement over a short neighbourhood
// for the siding alone. Taper to zero at the exact running-rail joints.
function soften(route,plan,t){
 const z=t.z
 const [p,r]=route.axis(z)
 let sum=0,dx=0,dz=0,side=0
 for(let i=-3;i<=3;i++)if(i){
  const [q,v]=route.axis(z+i*.5)
  if(Math.abs(i)===1){
   dx+=i*(q.x+v.x*t.x)
   dz+=i*(q.z+v.z*t.x)
  }
  const shift=(q.x-p.x)*r.x+(q.z-p.z)*r.z
  sum+=shift
  if(Math.abs(i)===3)side+=i*shift/9
 }
 const u=Math.min(1,(z-plan.first)/3,(plan.last-z)/3)
 const offset=sum/7*u*u*(3-2*u)
 // Account for main-track curvature projected onto the siding. The
 // lateral rate of the smoothed reference line is its blended heading.
 const along=dx*r.z-dz*r.x
 t.g=.7845*Math.hypot(1,(t.slope+side)/along)
 return offset
}

export {curve,strip,soften}
