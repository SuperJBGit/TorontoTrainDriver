// Water remains the final coat over the soil. Each width here is metres
// outside the mapped polygon or the stream's existing half-width.
function shores(d,visit){
  for(const [kind,q] of d.a)if(kind==='w')visit(q,0)
  for(const [kind,w,q] of d.r)if(kind==='v')visit(q,w/20)
}

// Reeds every four metres, bank texture every two. The 500 m tile
// size is an exact multiple, so clipping a long bank does not restart it.
function margins(q,r,emit,step=4){
  let winding=0
  if(!r)for(let i=0,j=q.length-2;i<q.length;j=i,i+=2)winding+=q[j]*q[i+1]-q[j+1]*q[i]
  for(let i=0;i<(r?q.length-2:q.length);i+=2){
    const j=(i+2)%q.length,x=q[i]/10,y=q[i+1]/10,dx=q[j]/10-x,dy=q[j+1]/10-y
    const L=Math.hypot(dx,dy)
    if(!L)continue
    const along=Math.abs(dx)>=Math.abs(dy),a=along?x:y,b=along?dx:dy
    for(let g=(Math.ceil(Math.min(a,a+b)/step-.5)+.5)*step;g<Math.max(a,a+b);g+=step){
      const f=(g-a)/b,X=x+dx*f,Y=y+dy*f
      for(let s=-1;s<=1;s+=2){
        if(!r&&(winding>0?s>0:s<0))continue
        const u=X-s*dy/L*r,v=Y+s*dx/L*r
        // Mask outside the canvas, allowing the outer fringe to overlap.
        if(u< -5||u>505||v< -5||v>505)continue
        const h=Math.imul((Math.round(u)+500)%500,73856093)^Math.imul((Math.round(v)+500)%500,19349663)
        emit(u,v,-s*dy/L,s*dx/L,(Math.imul(h^(h>>>16),0x85ebca6b)>>>0)/4294967296)
      }
    }
  }
}

export function paintBanks(g,d,S){
  const u=S/500
  g.save()
  g.lineJoin=g.lineCap='round'
  // Paint all shores before the darker damp lip at the waterline.
  // Keep the linear green/blue ratio below groundMat's rail tint.
  const band=(w,c)=>shores(d,(q,r)=>{
    g.beginPath()
    for(let i=0;i<q.length;i+=2)g.lineTo(q[i]*u/10,S-q[i+1]*u/10)
    if(!r)g.closePath()
    g.lineWidth=2*(r+w)*u
    g.strokeStyle=c
    g.stroke()
  })
  band(1.04,'#706863')
  // Irregular patches of silt centred on the actual water edge.
  // Both radii stay under 2 m, including on bends and at tile boundaries.
  g.beginPath()
  shores(d,(q,r)=>margins(q,r,(x,y,nx,ny,h)=>{
    const a=x*u,b=S-y*u,l=u*(1.04+.92*h)
    g.moveTo(a+nx*l,b-ny*l)
    g.ellipse(a,b,l,u*(1.13+.8*(h*7%1)),Math.atan2(-ny,nx),0,2*Math.PI)
  },2))
  g.fillStyle='#6b635f'
  g.fill()
  band(.46,'#5b5450')
  g.restore()
}

// Return possible dry-side stalks. Corridor also tests surrounding lots,
// roads, tracks, building fronts, platforms and filled water polygons.
export function seedReeds(d,quality,emit){
  if(!quality)return
  const flips=d.flip?.length?new Set(d.flip):null
  const lines=d.r.filter(([kind])=>kind==='v')
  shores(d,(q,r)=>margins(q,r,(x,y,nx,ny,h)=>{
    if(h<(quality===1 ? .75 : .47))return
    const X=x+nx*(.85+h*.6),Y=y+ny*(.85+h*.6)
    if(X<0||X>=500||Y<0||Y>=500)return
    for(const [,w,p]of lines)for(let i=2;i<p.length;i+=2){
      const a=p[i-2]/10,b=p[i-1]/10,dx=p[i]/10-a,dy=p[i+1]/10-b
      const t=Math.max(0,Math.min(1,((X-a)*dx+(Y-b)*dy)/(dx*dx+dy*dy||1)))
      if((X-a-t*dx)**2+(Y-b-t*dy)**2<(w/20+.35)**2)return
    }
    // The bank bake flips a few diagonal edges to follow the shore.
    // Offset the normal corridor height to the actual pair of triangles.
    let lift=0
    if(flips){
      const n=d.n,a=X*(n-1)/500,b=Y*(n-1)/500,i=Math.floor(a),j=Math.floor(b),k=j*n+i
      if(flips.has(k))lift=(d.h[k+1]+d.h[k+n]-d.h[k]-d.h[k+n+1])*.1*Math.min(a-i,b-j,1-a+i,1-b+j)
    }
    emit(X,-Y,h,lift)
  }))
}
