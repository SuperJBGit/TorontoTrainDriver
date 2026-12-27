// CPU-only builder. Coordinates enter as east/north and leave as world xyz.
// No Three dependency, so tessellation and JSON parsing run off the UI thread.
export function valley(d,rich,snow=false){
 const p=[],c=[],idx=[],trees=[],sky=[]
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
 const edge=(x,n)=>Math.abs((n-3418)*.966-(x-1400)*.259)
 const rand=(i,j)=>{const h=Math.sin(i*45.4+j*78.77)*43758.5;return h-Math.floor(h)}
 const colour=(v,m=1)=>[16,8,0].map(k=>((v>>k&255)/255)**2.2*m)
 function vertex(x,n,h,v,cover=.22){
  const i=p.length/3
  p.push(x,h,-n);c.push(...v)
  // The subway outdoor shader applies 72% coverage per unit of sky.
  // Match GO groundMat: clear water, 22-52% on cleared pavement.
  if(snow)sky.push(cover/.72)
  return i
 }
 function quad(a,b,e,f){
  idx.push(a,b,e,a,e,f)
 }
 function ground(x,n){
  const u=clamp((x-400)/20,0,99.999),v=clamp((n-2420)/20,0,99.999)
  const i=u|0,j=v|0,k=i+101*j,a=u-i,b=v-j,h=d.h
  // Match the SW-NE diagonal used by the terrain index buffer.
  return ((1-Math.max(a,b))*h[k]+Math.min(a,b)*h[k+102]+Math.abs(a-b)*h[k+(a>b?1:101)])/10
 }
 const dense=(i,j,bits=d.canopy)=>{
  const k=i+j*251
  return (parseInt(bits[k>>2],16)>>(3-(k&3)))&1
 }
 // One continuous terrain mesh. The small buried skirt intersects the old
 // apron below the existing route, well away from the running rails.
 for(let j=0;j<=100;j++)for(let i=0;i<=100;i++){
  const x=400+i*20,n=2420+j*20,r=edge(x,n),h=ground(x,n)
  const v=colour(dense(Math.round(i*2.5),Math.round(j*2.5))?0x51633a:0x61773f,.83+rand(i,j)*.22)
  v[1]+=2
  const k=vertex(x,n,h-.37-clamp((65-r)/25,0,1)*1.8,v,.72)
  if(i&&j&&edge(x-10,n-10)>36)quad(k-102,k-101,k,k-1)
 }
 // Continuous ribbons. Carry the last pair of vertices around bends.
 function ribbon(path,lo,hi,tone,dy,cover=.22){
  const tint=colour(tone)
  let prev
  for(let i=0;i<path.length;i++){
   const [x,n,y]=path[i],a=path[Math.max(0,i-1)],b=path[Math.min(i+1,path.length-1)]
   const dx=b[0]-a[0],dn=b[1]-a[1],len=Math.hypot(dx,dn)||1
   const side=w=>vertex(x+dn*w/len,n-dx*w/len,y+dy,tint,cover===.22?.22+.3*clamp((rand(x,n)-.62)/.18,0,1):cover)
   const l=side(lo),r=side(hi)
   if(i&&edge(x,n)>55&&edge(a[0],a[1])>45)quad(prev,prev+1,r,l)
   prev=l
  }
 }
 function path(q,k,spacing){
  const points=[]
  for(let i=k;i<q.length;i+=k){
   const a=i-k,dx=q[i]-q[a],dn=q[i+1]-q[a+1]
   const steps=Math.ceil(Math.hypot(dx,dn)/(spacing*10))
   for(let s=points.length?1:0;s<=steps;s++){
    const t=steps?s/steps:0,x=(q[a]+dx*t)/10,n=(q[a+1]+dn*t)/10
    const y=k===3?(q[a+2]+t*(q[i+2]-q[a+2]))/10:ground(x,n)
    points.push([x,n,y])
   }
  }
  return points
 }
 for(const [kind,lanes,,q] of d.roads){
  const road=path(q,2,kind?9:5)
  if(!kind){
   for(const a of road)a[2]=Math.max(.14,a[2]+.22)
   ribbon(road,-8,8,0x456976,0,0)
   continue
  }
  const half=lanes*1.75
  for(const a of road)a[2]=Math.max(a[2],ground(a[0]+4,a[1]),ground(a[0]-4,a[1]),ground(a[0],a[1]+4),ground(a[0],a[1]-4))
  ribbon(road,-half-1,half+1,0x616566,.12)
  ribbon(road,-half-.14,-half+.14,kind===2?0xd7b454:0xc0bdac,.17)
  ribbon(road,half-.14,half+.14,0xd8d4c4,.17)
  for(let j=1;j<lanes;j++)for(let i=1;i<road.length;i++){
   const a=road[i-1],b=road[i],x=j*3.5-half
   ribbon([a,a.map((v,k)=>v+.43*(b[k]-v))],x-.105,x+.105,0xd0cec4,.18)
  }
 }
 for(const [width,q] of d.lanes){
  const lane=path(q,2,2),w=width/20
  let last
  for(let i=0;i<lane.length;i++){
   const [x,n]=lane[i],a=lane[Math.max(0,i-1)],b=lane[Math.min(lane.length-1,i+1)]
   const dx=b[0]-a[0],dn=b[1]-a[1],len=Math.hypot(dx,dn)||1
   const start=p.length/3
   for(const t of [-w,0,w]){
    const e=x+t*dn/len,y=n-t*dx/len
    vertex(e,y,ground(e,y)-.19,colour(0x696964))
   }
   if(i&&edge(x,n)>60&&edge(a[0],a[1])>60){
    for(let j=0;j<2;j++)quad(last+j,last+j+1,start+j+1,start+j)
   }
   last=start
  }
 }
 for(const q of d.rails){
  const rail=path(q,3,10)
  // Trackmat's snow settles heavily on the shoulders and less across
  // the tie bed. Bare railheads darken instead of turning white.
  if(snow){
   ribbon(rail,-2.3,-1.25,0x736659,-.25,.86)
   ribbon(rail,1.25,2.3,0x736659,-.25,.86)
   ribbon(rail,-1.25,1.25,0x736659,-.25,.39)
   for(let i=1;i<rail.length;i++){
    const a=rail[i-1],b=rail[i]
    if(Math.hypot(a[0]-1400,a[1]-3418)>300)continue
    const len=Math.hypot(a[0]-b[0],a[1]-b[1])
    const at=t=>a.map((v,j)=>v+t*(b[j]-v)/len)
    for(let t=0;t+.24<=len;t+=.62)ribbon([at(t),at(t+.24)],-1.25,1.25,0x493e34,-.17,.14)
   }
  }else ribbon(rail,-2.3,2.3,0x736659,-.25)
  for(const x of [-.72,.72])ribbon(rail,x-.11,x+.11,snow?0x494a49:0xbbb3a7,0,0)
 }
 for(const [width,q] of d.decks){
  const deck=path(q,3,16),w=width/20
  // The outer DVP data ends before the northern pair of overpasses.
  // Only draw spans in the part of the valley with approaches.
  if(deck[0][1]>4200)continue
  ribbon(deck,-w,w,0x757572,.08)
  const cement=colour(0x726e67)
  for(let i=0;i<deck.length;i++){
   const [x,n,y]=deck[i],a=deck[Math.max(0,i-1)],b=deck[Math.min(deck.length-1,i+1)]
   const dx=b[0]-a[0],dn=b[1]-a[1],len=Math.hypot(dx,dn)||1
   for(const side of [-w,w]){
    const xx=x+side*dn/len,nn=n-side*dx/len
    const k=vertex(xx,nn,y+.94,cement)
    vertex(xx,nn,y-1.1,cement)
    if(i)quad(k-4,k-3,k+1,k)
   }
  }
  for(let i=0;i<deck.length;i+=4){
   const [x,n,y]=deck[i],base=ground(x,n)-1
   if(y-base<1)continue
   const k=p.length/3
   for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    vertex(x+u,n+v,base,cement);vertex(x+u,n+v,y,cement)
   }
   for(let t=0;t<8;t+=2)quad(k+t,k+t+1,k+(t+2)%8+1,k+(t+2)%8)
  }
  for(const x of [-w,w])ribbon(deck,x-.24,x+.24,0xbab4a7,.94)
 }
 // GO canopy vertices carry ground elevation, rise and tint in separate fields.
 const verts=[],top=[],crowns=[],tips=new Map()
 function tip(i,j){
  const key=i+j*251
  if(tips.has(key))return tips.get(key)
  const u=rand(i,j),v=rand(j+77,i),x=400+i*8+u*3-1.5,n=2420+j*8+v*3-1.5
  const r=edge(x,n),bank=dense(i,j,d.shore),tree=dense(i,j)&&r>65
  const close=tree&&r<151&&Math.abs(x-1400)<375
  const near=close
  const neighbours=dense(i-1,j)+dense(i+1,j)+dense(i,j-1)+dense(i,j+1)
  const sparse=neighbours<2
  if(tree&&!near&&(close||neighbours<4||v>.73)){
   const dist=Math.hypot(x-1400,n-3418)
   crowns.push([x,n,ground(x,n)+(sparse?-1.2:bank?0:1.5),dist*(.7+.55*v)])
  }
  const y=ground(x,n)-.48,h=(bank?5.5:9)+u*3.8
  const k=verts.length/5
  verts.push(x*10,n*10,y*10,tree&&!close&&!sparse?(h-(neighbours<4?4:1.8))/.058:-5,60+v*190)
  tips.set(key,k)
  if(near)trees.push([x,y,-n,h+1.5])
  return k
 }
 for(let j=0;j<250;j++)for(let i=0;i<250;i++){
  if(!dense(i,j)&&!dense(i+1,j)&&!dense(i,j+1)&&!dense(i+1,j+1))continue
  if(edge(404+i*8,2424+j*8)<59)continue
  const a=tip(i,j),b=tip(i+1,j),e=tip(i+1,j+1),f=tip(i,j+1)
  if([a,b,e,f].some(k=>verts[k*5+3]>0))top.push(a,b,e,a,e,f)
 }
 // Carry window bays down the downhill facade. The optional roof flag
 // suppresses the automatic penthouse that overhangs concave footprints.
 const blocks=[]
 function building(h,pts){
  let x=0,n=0,low=Infinity
  for(let i=0;i<pts.length;i+=2){
   x+=pts[i]/10;n+=pts[i+1]/10
   const j=(i+2)%pts.length
   const steps=Math.ceil(Math.hypot(pts[i]-pts[j],pts[i+1]-pts[j+1])/25)||1
   for(let t=0;t<steps;t++){
    const a=t/steps
    low=Math.min(low,ground(((1-a)*pts[i]+a*pts[j])/10,((1-a)*pts[i+1]+a*pts[j+1])/10))
   }
  }
  const top=Math.round(ground(2*x/pts.length,2*n/pts.length)*10)+h
  const base=Math.floor(low*10)
  blocks.push([base,Math.max(h,top-base),0,pts,undefined,low-1,true])
 }
 for(const [x,n,h,w,l] of d.blocks){
  building(h,[x-w/2,n-l/2,x+w/2,n-l/2,x+w/2,n+l/2,x-w/2,n+l/2].map(v=>Math.round(v*10)))
 }
 for(const [h,pts] of d.original)building(h,pts)
 // Near trees keep their trunks on every tier. Smaller bank shrubs stay
 // clear of the channel and grow only along the measured river path.
 const shrubs=[]
 for(const [x,n] of d.banks){
  const r=edge(x,n)
  if(r<63)continue
  if(r<165)shrubs.push([x,ground(x,n)-1.6,-n,4+rand(x,n)*4])
  else crowns.push([x,n,ground(x,n)-2.5,r*.55])
 }
 trees.sort((a,b)=>rand(a[0],a[2])-rand(b[0],b[2]))
 trees.unshift(...shrubs)
 const budget=98000-(top.length+idx.length)/3-blocks.length*30
 const keep=Math.min(rich?180:163,trees.length,Math.floor(budget/156))
 // Broad overlapping low crowns connect the banks to the forest surface.
 crowns.sort((a,b)=>a[3]-b[3])
 for(const [x,n,y] of crowns.slice(0,Math.floor((budget-keep*156)/15))){
  const h=ground(x,n),r=4+rand(n,x)*1.6,peak=y+6+rand(x,n)*2.7
  const k=verts.length/5
  const tip=(a,b,z,tint)=>verts.push(a*10,b*10,h*10,(z-h)/(z<h?.1:.058),tint)
  tip(x,n,peak,240)
  for(let j=0;j<5;j++){
   const a=j*1.256637+rand(x,n),u=Math.cos(a),v=Math.sin(a)
   tip(x+u*r,n+v*r,peak-1.7-rand(x+j,n)*1.8,130+rand(n+j,x)*90)
   tip(x+u*r*.82,n+v*r*.82,Math.min(peak-3.8,ground(x+u*r*.82,n+v*r*.82)-1),62)
   const a0=k+j*2+1,b0=k+(j+1)%5*2+1
   top.push(k,a0,b0,a0,a0+1,b0,b0,a0+1,b0+1)
  }
 }
 return {p:new Float32Array(p),col:new Float32Array(c),idx:new Uint32Array(idx),trees:trees.slice(0,keep),
  sky:new Float32Array(sky),blocks,verts:new Float32Array(verts),top:new Uint32Array(top)}
}
// Prepare the attributes used by the shared GO canopy shader here so
// neither the index remap nor face normal generation blocks a cab frame.
export function foliage({verts,top}){
 const n=verts.length/5,position=new Float32Array(n*3),normal=new Float32Array(n*3)
 const color=new Float32Array(n*3),rise=new Float32Array(n)
 for(let i=0;i<n;i++){
  const j=i*5,a=i*3,t=.4+verts[j+4]*.4/255
  rise[i]=verts[j+3]*(verts[j+3]>0?.058:.1)
  position[a]=verts[j]*.1;position[a+1]=verts[j+2]*.1+rise[i];position[a+2]=-verts[j+1]*.1
  color[a]=.058*t;color[a+1]=.131*t;color[a+2]=.029*t
 }
 const p=position
 for(let i=0;i<top.length;i+=3){
  const a=top[i]*3,b=top[i+1]*3,c=top[i+2]*3
  const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2]
  const u=p[c]-p[a],v=p[c+1]-p[a+1],w=p[c+2]-p[a+2]
  for(let j=i;j<i+3;j++){
   const k=top[j]*3
   normal[k]+=y*w-z*v;normal[k+1]+=z*u-x*w;normal[k+2]+=x*v-y*u
  }
 }
 for(let a=0;a<normal.length;a+=3){
  const len=Math.hypot(normal[a],normal[a+1],normal[a+2])||1
  normal[a]/=len;normal[a+1]/=len;normal[a+2]/=len
 }
 return {position,color,normal,rise}
}
if(typeof self!=='undefined'&&typeof document==='undefined')self.onmessage=async({data})=>{
 try{
  const r=await fetch(data.url)
  if(!r.ok)throw Error('Don valley unavailable')
  const out=valley(await r.json(),data.rich,data.snow)
  out.leaves=foliage(out)
  delete out.verts
  self.postMessage(out,[out.sky.buffer,out.p.buffer,out.col.buffer,out.idx.buffer,out.top.buffer,
   ...Object.values(out.leaves).map(a=>a.buffer)])
 }catch{self.postMessage(null)}
}
