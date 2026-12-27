// University line, TTC Platform Edge Door Study (March 2025) pp. 118,128.
// https://www.toronto.ca/legdocs/mmis/2025/ttc/bgrd/backgroundfile-256301.pdf
// Type 4B. The two trainways are separate cast-iron tubes, with the stairs
// between them. Our track spacing leaves only a narrow core between halls.
// Keep the measured 3.29 m ceiling above the platform and approximate the
// typical 4.468 m rise to the structural crown. Shoulder and rib profiles
// are estimates from the St Patrick platform photo of 29 July 2026.
const arch=[[-2.34,0],[-2.18,.33],[-1.98,.68],[-1.39,.97],[-.7,1.13],
 [0,1.178],[.76,1.08],[1.18,.86],[1.48,.55],[1.68,0]]
export function tubeTop(q,x){
 const u=x*q.side,t=Math.min(u,q.far+1.68-u)
 for(let i=1;i<arch.length;i++){
  const [a,b]=arch[i-1],[c,d]=arch[i]
  if(t<=c)return q.height+b+(d-b)*Math.max(0,(t-a)/(c-a))
 }
 return q.height
}
export function tubes(st,p,style,s,box,quad,lid){
 const {height:h,side,width}=p.q,mid=side*(1.68+width/2)
 // Each half starts at its outer wall. The dark lining rises independently
 // over the train, then drops to a white suspended soffit over the walkway.
 for(const n of [-1,1]){
  const at=t=>mid+n*(st.gap/2-t)
  for(let i=1;i<arch.length;i++){
   const [a,b]=arch[i-1],[c,d]=arch[i],x=at(a),y=at(c)
   function strip(z,l,down,tint){
    quad([x,h+b-down,z],[y,h+d-down,z],[y,h+d-down,z+l],[x,h+b-down,z+l],tint)
   }
   strip(s-2,4,0,0x19191b)
   strip(s-2,.065,.02,0x353436)
  }
  // The portal face stands 10 mm inside the slice. Stop the white
  // metalwork behind it so its end cannot be seen from the tunnel.
  const a=s-2+(s-st.s<=-72?.04:0),b=s+2-(s-st.s>=72?.04:0)
  const e=at(1.68)
  lid((e+mid)/2,h+.07,Math.abs(mid-e),.14,(a+b)/2,b-a,0xe6e4da)
  const u=e-n*.19
  quad([u-.19,h-.01,a],[u+.19,h-.01,a],[u+.19,h-.01,b],[u-.19,h-.01,b],0x252526)
  quad([u-.12,h-.014,a],[u+.12,h-.014,a],[u+.12,h-.014,b],[u-.12,h-.014,b],0xfff9ec)
 }
}
// Form the enamel panels from horizontal strips. The broadest part is
// near shoulder height. Joint lines and the long highlights use the same
// local coordinates across adjacent strips. The lip stays 2.34 m out.
function panels(x,n,a,b,style,outer,quality,quad){
 let ys=quality?[1.05,1.36,1.67,2,2.33,2.65,2.98,3.22,3.57,3.83,4.08,4.34]:[1.05,1.67,2.65,3.22,3.57,3.98,4.34]
 // August 2025 Queen's Park photo: the band is narrower and higher.
 if(style.tubeBand)ys=quality?[1.05,1.36,1.67,2,2.33,2.65,2.98,3.22,3.5,3.8,4.06,4.34]:[1.05,1.67,2.65,3.22,3.8,4.06,4.34]
 const at=y=>x+n*(outer?.20:.32)*((y-2.55)/1.79)**2
 if(outer)ys.unshift(-.49,.26,.68)
 for(let i=1;i<ys.length;i++){
  const l=ys[i-1],h=ys[i],u=l<1.05?at(1.05):at(l),v=h<1.05?at(1.05):at(h)
  const tint=l===(style.tubeBand??3.22)?style.trim:style.wall
  quad([u,l,a],[v,h,a],[v,h,b],[u,l,b],tint,1,true)
 }
}
export function lining(st,p,style,s,quality,quad){
 const mid=p.q.side*st.gap/2
 for(const d of [-1,1])panels(mid+d*(st.gap/2+2.54),-d,s-2,s+2,style,true,quality,quad)
}
// Only the modelled stair bays break the central divider.
export function partition(st,p,style,s,box,quad,quality){
 const mid=p.q.side*st.gap/2,h=p.q.height,low=1.05
 function span(a,b){
  if(b<=a)return
  for(const d of [-1,1])panels(mid+d*.16,d,a,b,style,false,quality,quad)
 }
 let start=s-2
 for(const stair of p.stairs){
  const z=st.s+stair.ds,r=stair.len/2+2.2
  if(z+r<=start||z-r>=s+2)continue
  span(start,z-r)
  for(const c of [z-r,z+r])if(c>=s-2&&c<s+2)box(mid,(low+h)/2,c,.96,h-low,.11,style.wall)
  start=z+r
 }
 span(start,s+2)
}

// One continuous end face. Adjacent tubes can overlap on tight track
// centres. Fill only the space outside their union, splitting each course
// where the pier between the openings starts or ends. A mapped switch can
// also require the far opening to span a range of track positions.
export function tubeEnd(z,d,o,quad,lo=-3.05,hi=3.05,height=6.05,real=o){
 const lanes=[[0,0]]
 if(o!==null)lanes.push([Math.min(o,real),Math.max(o,real)])
 lanes.sort((a,b)=>a[0]-b[0])
 const left=Math.min(lo,lanes[0][0]-3.05),right=Math.max(hi,lanes.at(-1)[1]+3.05)
 const half=lanes.length===1?Infinity:(lanes[1][0]-lanes[0][1])/2
 const rim=Array.from({length:19},(_,i)=>{
  const t=i*Math.PI/18
  return [i===18?0:2.58*Math.sin(t),1.96-2.58*Math.cos(t)]
 })
 rim.push([0,Math.max(6.05,height)])
 function course(a,b){
  const [r,y]=a,[t,h]=b
  if((r-half)*(t-half)<0){
   const cross=[half,y+(h-y)*(half-r)/(t-r)]
   course(a,cross);course(cross,b);return
  }
  const face=(x,u,v,w)=>quad([x,y,z],[u,y,z],[v,h,z],[w,h,z],0x343a40)
  const l=lanes[0][0],last=lanes.at(-1)[1]
  if(r===0&&t===0){
   const mid=o===null?0:o/2
   face(left,mid,mid,left);face(mid,right,right,mid);return
  }
  face(left,l-r,l-t,left)
  face(last+r,right,right,last+t)
  const separate=lanes.length===2&&Math.max(r,t)<=half
  if(separate){
   const mid=(lanes[0][1]+lanes[1][0])/2
   face(lanes[0][1]+r,mid,mid,lanes[0][1]+t)
   face(mid,lanes[1][0]-r,lanes[1][0]-t,mid)
  }
  // The reveal follows the same chords as the concrete lining.
  for(const [i,lane] of lanes.entries())for(const sign of [-1,1]){
   if(!separate&&(i===0?sign>0&&lanes.length>1:sign<0))continue
   const x=lane[sign<0?0:1],u=x+sign*r,v=x+sign*t
   quad([u,y,z],[v,h,z],[v,h,z-d*.18],[u,y,z-d*.18],0x474e55)
  }
 }
 for(let i=1;i<rim.length;i++)course(rim[i-1],rim[i])
}
