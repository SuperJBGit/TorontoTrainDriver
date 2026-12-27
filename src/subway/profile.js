// Local track distance uses the same horizontal metre scale as the station data.
export function profile(data,dir){
 const p=data.track[dir],n=p.length/3,dist=new Float64Array(n)
 for(let i=1;i<n;i++){
  const k=3*i
  dist[i]=dist[i-1]+Math.hypot(p[k]-p[k-3],p[k+1]-p[k-2])
 }
 function axis(s){
  let lo=0,hi=n-1
  while(hi-lo>1){
   const m=(lo+hi)>>1
   if(dist[m]<=s)lo=m
   else hi=m
  }
  const k=lo*3,len=dist[hi]-dist[lo]||1,u=(s-dist[lo])/len
  const dx=p[k+3]-p[k],dy=p[k+4]-p[k+1]
  // Blend headings through each survey vertex to keep the car and rails smooth.
  const a=Math.max(0,k-3),b=Math.min(p.length-3,k+6)
  // Past a terminal the centre continues on the end segment. Keep its
  // heading fixed there so extrapolating the blend cannot swap the rails.
  const h=Math.max(0,Math.min(1,u))
  const vx=(1-h)*(p[k+3]-p[a])+h*(p[b]-p[k])
  const vy=(1-h)*(p[k+4]-p[a+1])+h*(p[b+1]-p[k+1])
  const norm=Math.hypot(vx,vy)||1
  return [{x:p[k]+u*dx,y:p[k+2]+u*(p[k+5]-p[k+2]),z:-p[k+1]-u*dy},{x:vy/norm,z:vx/norm}]
 }
 function pos(x,y,s){
  const [p,r]=axis(s)
  return [p.x+x*r.x,p.y+y,p.z+x*r.z]
 }
 const stops=data.stops.map((st,i)=>({...st,index:i,s:st.s[dir],side:st.doors[dir],
  // Davisville's narrower west platform faces a third, non-service track.
  ...(st.look==='davisville'?{widths:dir?[5.5,5.9]:[5.9,5.5]}:{}),
  // Union: an island for one direction, a platform of its own for the other (tools/bake_subway.py)
  platform:st.divided&&st.doors[dir]==='right'?'side':st.platform}))
 if(dir)stops.reverse()
 function section(s){
  let a=s
  if(dir){
   const j=stops.findIndex(st=>st.s>=s)
   const prev=stops[Math.max(0,(j<0?stops.length-1:j)-1)]
   const next=stops[Math.max(1,j<0?stops.length-1:j)]
   const u=(s-prev.s)/(next.s-prev.s)
   a=data.stops[prev.index].s[0]*(1-u)+data.stops[next.index].s[0]*u
  }
  return data.sections.find(([start,end])=>start<=a&&a<end)?.[2]??'box'
 }
 return {axis,pos,stops,section,dist}
}
