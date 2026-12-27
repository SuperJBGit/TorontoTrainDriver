// Interpolate the same triangles as world.gridIndex.
function heightAt({n,h},x,z){
  const u=x*(n-1)/500,v=-z*(n-1)/500,i=Math.min(n-2,Math.floor(u)),j=Math.min(n-2,Math.floor(v)),a=u-i,b=v-j,o=j*n+i;
  return ((1-Math.max(a,b))*h[o]+Math.min(a,b)*h[o+n+1]+Math.abs(a-b)*h[o+(a>b?1:n)])/10;
}

const SHORT=10;
// Endpoints shared by the road and deck have been rounded to decimetres.
// Index only the ends. A street underneath can pass right through the deck in plan.
export function approaches(all,terrain){
  const ends=new Map(),key=(x,z)=>Math.round(10*x)+','+Math.round(10*z);
  for(const [tile,ox,oz] of all)for(const [type,w,q] of tile.r){
    if(type==='v'||q.length<4)continue;
    for(const step of [2,-2]){
      const j=step>0?0:q.length-2,x=ox+q[j]/10,z=oz-q[j+1]/10,k=key(x,z);
      if(!ends.has(k))ends.set(k,[]);
      ends.get(k).push({w:w/20,q,ox,oz,j,step});
    }
  }
  function ground(x,z){
    // The worker may omit neighbouring terrain. Skip an unsupported edge.
    if(x>=0&&x<=500&&z<=0&&z>=-500)return heightAt(terrain,x,z);
    for(const [t,ox,oz] of all)if(t.h&&x>=ox&&x<=ox+500&&z<=oz&&z>=oz-500)return heightAt(t,x-ox,z-oz);
    return NaN;
  }
  return (p,sign,width,T)=>{
    const dx=p.dx*sign,dz=p.dz*sign;
    let best=null,score=.55;
    for(const road of ends.get(key(p.x,p.z))||[]){
      const {ox,oz,w,q,j,step}=road;
      if(w<width*.45||w>width*2)continue;
      const x=ox+q[j+step]/10-p.x,z=oz-q[j+step+1]/10-p.z;
      const s=(x*dx+z*dz)/(Math.hypot(x,z)||1)-.15*Math.abs(w-width)/width;
      if(s>score){best=road;score=s}
    }
    if(!best)return;
    // Dundas Street East's west abutment belongs to the neighbour tile.
    // Its 6 m border clips the road before the pavement reaches grade.
    // Use the same road in its own tile when that copy is loaded.
    if(best.q.length===4&&best.q.join()==='-8,4043,-60,4032'){
      const full=ends.get(key(p.x,p.z)).find(r=>r.j===0&&r.ox===best.ox-500&&r.oz===best.oz&&r.w===best.w&&r.q.join()==='4992,4043,4775,3989,3801,3670')
      if(full)best=full
    }
    // Oblique cuts with a level centre before the outside lanes reach land.
    // Match only surveyed approach ways. Prefer the longer neighbouring
    // copy of the 427 Express where it crosses the clipping boundary.
    const clipped=best.q.length===4?best.q.join():'';
    if(best.step<0&&clipped==='-60,1118,-31,1026'){
      const full=ends.get(key(p.x,p.z)).find(r=>r.step===best.step&&r.ox===best.ox-500&&r.oz===best.oz&&r.w===best.w&&
        r.q.join()==='3684,5060,3946,4202,4353,2926,4666,1997,4969,1026');
      if(full)best=full;
    }
    let landing=0,main=false,millwood=false;
    if(best.q.length<=10)switch(best.step+':'+best.q.join()){
      case '-2:4550,2128,4125,4500':landing=10;break; // Don Mills
      case '-2:553,-60,243,889':landing=20;break; // 427 Express
      case '-2:3684,5060,3946,4202,4353,2926,4666,1997,4969,1026':landing=14;break;
      case '2:4387,4740,4818,4852':landing=6;break; // John
      case '2:4030,2384,3863,2777,3790,2907,3643,3134':landing=9;millwood=true;break; // Millwood
      case '-2:5022,4760,4957,4975':
      case '-2:22,4760,-43,4975':landing=19;main=true;break; // Main
    }
    // The upper 427 ramp crosses the edge of the lower fork before
    // meeting its bank. Allow 28 m to reach the centre, then support the low shoulder.
    const fork=best.q.length===4&&best.q[0]===133&&best.q[1]===-60&&best.q[2]===630&&best.q[3]===1347;
    // The 32 m north-south link between the two bridges at LSW km 5.13.
    const link=best.q.length===4&&best.q[0]===1779&&best.q[1]===2639&&best.q[2]===1873&&best.q[3]===2332;
    const w=best.w,seen=new Set();
    // Continue over short OSM ways at intersections, following the straight
    // continuation only. The opposite direction fails the heading test.
    const limit=fork?100:w>=7?60:44;
    const a=[{x:p.x,z:p.z,dx,dz,d:0}];
    while(best&&!seen.has(best)&&a.at(-1).d<limit){
      seen.add(best);
      const {q,ox,oz,j,step}=best;
      for(let i=j+step;i>=0&&i<q.length&&a.at(-1).d<limit;i+=step){
        const v=a.at(-1),x=ox+q[i]/10-v.x,z=oz-q[i+1]/10-v.z,l=Math.hypot(x,z);
        if(l<.1)continue;
        if((x*v.dx+z*v.dz)/l<.8)break;
        // Split at the normal search limit so the extra shoulder
        // samples don't shift the original deck-to-ground transition.
        let start=0;
        for(const stop of [44,limit]){
          const end=Math.min(stop-v.d,l);
          if(end<=start)continue;
          const n=Math.ceil((end-start)/2);
          for(let h=1;h<=n;h++){
            const u=start+h*(end-start)/n;
            a.push({x:v.x+x*u/l,z:v.z+z*u/l,dx:x/l,dz:z/l,d:v.d+u});
          }
          start=end;
        }
      }
      const v=a.at(-1);
      best=null;score=.88;
      for(const r of ends.get(key(v.x,v.z))||[]){
        const x=r.ox+r.q[r.j+r.step]/10-v.x,z=r.oz-r.q[r.j+r.step+1]/10-v.z;
        const cos=(v.dx*x+v.dz*z)/Math.hypot(x,z);
        if(cos>score&&Math.abs(w-r.w)<w*.4){score=cos;best=r}
      }
    }
    // Track cuts can continue well past the mapped bridge. Carry the road
    // over the cut until the hillside reaches the pavement again.
    const byRail=T.dist(p.x,p.z,1e9,width+22)<width+20;
    const halfWidth=d=>width+(w-width)*Math.min(1,d/10);
    let end=-1,high=false,floor=p.y;
    for(const [i,v] of a.entries()){
      if(v.d>44.001)break;
      v.w=halfWidth(v.d);
      v.h=ground(v.x,v.z);
      if(!Number.isFinite(v.h))return;
      if(p.y-v.h>.5)high=true;
      // Lower bound for the approach profile, including gradient and rail clearance.
      const prev=a[i-1];
      if(prev)floor-=.09*(v.d-prev.d);
      floor=Math.max(floor,v.h);
      T.near(v.x,v.z,v.w+4.5,(rail,d,y)=>{
        if(y+6.05<=floor)return;
        // A track beside the road at its own level is not one to climb over.
        const lx=rail.bx-rail.ax,lz=rail.bz-rail.az,ll=Math.hypot(lx,lz)||1;
        if(Math.abs(y-p.y)<1.2&&Math.abs(v.dx*lx+v.dz*lz)/ll>.96&&Math.abs((v.x-rail.ax)*lz-(v.z-rail.az)*lx)/ll>v.w+1.7)return;
        // Network Road passes beneath an elevated track. Reserve room for
        // a 3.5 m guideway and 4.6 m vehicle envelope, then check again
        // after smoothing. Never skip a track running at ground level.
        if(rail.br&&y>=floor+8.2){
          v.over=Math.min(v.over??Infinity,y);
          return;
        }
        // Test the actual cross-section, including the spaces between samples.
        const n=Math.ceil(v.w);
        for(let i=-n;i<=n;i++){
          const x=v.x-v.dz*i*v.w/n-rail.ax,z=v.z+v.dx*i*v.w/n-rail.az;
          const dx=rail.bx-rail.ax,dz=rail.bz-rail.az;
          const u=Math.min(1,Math.max(0,(dx*x+dz*z)/(dx*dx+dz*dz||1)));
          if((x-u*dx)**2+(z-u*dz)**2<4.5**2){floor=Math.max(floor,y+6.05);break}
        }
      });
      v.floor=floor;
      if(floor>p.y+.09*v.d+.12)return;
      if(v.d>=(fork?28:landing||4)&&Math.abs(floor-v.h)<.1&&Math.abs(v.h-p.y)<=.09*v.d){
        // On the approach beneath the elevated line, wait until both
        // shoulders meet the pavement as well as the centre of the road.
        if(a.some(q=>q.over!==undefined)&&[-1,1].some(side=>{
          const h=ground(v.x-side*v.w*v.dz,v.z+side*v.w*v.dx);
          return !Number.isFinite(h)||Math.abs(h-v.h)>.12;
        }))continue;
        end=i;break
      }
    }
    // Away from a railway no long bank is raised, only the last metres that
    // the ground falls short of the deck: without them the road has a trench.
    if(end<0||high&&!byRail&&a[end].d>(fork?28:landing?landing+2:SHORT))return;
    // At an oblique railway crossing the inside lane can reach grade
    // well before the outside lane. Keep carrying the road across that
    // last wedge of the cut, following the centre once it reaches grade.
    let tip=end,outer=0;
    if(byRail&&high&&w>=4){
      for(let i=end;i<a.length;i++){
        const v=a[i],prev=a[i-1];
        if(i>end){v.w=halfWidth(v.d);v.h=ground(v.x,v.z)}
        if(!Number.isFinite(v.h)||T.dist(v.x,v.z,1e9,v.w+6)<v.w+5)break;
        // The ground under the approach can fall steeply into the cut.
        // Limit grade from the last pavement height, not that ground.
        if(i===end)v.top=v.floor;
        else{
          const rise=.09*(v.d-prev.d);
          v.top=Math.max(v.h,prev.top-rise);
          if(v.top>prev.top+rise||v.top-v.h>.2)break;
        }
        const left=ground(v.x-v.w*v.dz,v.z+v.w*v.dx),right=ground(v.x+v.w*v.dz,v.z-v.w*v.dx);
        if(!Number.isFinite(left+right)||(i===end&&v.h-Math.min(left,right)<.75))break;
        if(i===end)outer=left<right?1:-1;
        if(Math.abs(v.top-left)<.2&&Math.abs(v.top-right)<.2&&v.top-v.h<.05){tip=i;break}
      }
    }
    // On the west side of the 427 link the 5 m ground triangles
    // drop into the other carriageway until the bank flattens at 96 m.
    if(fork&&high){
      outer=1;
      for(let j=end+1;j<a.length;j++){
        const v=a[j];
        v.w=halfWidth(v.d);v.h=ground(v.x,v.z);
        // The opposite edge of the bank can stand 45 mm above its centre.
        // Taper the extra clearance at both joints.
        v.top=v.h+.035*Math.min(1,(v.d-a[end].d)/4,(limit-v.d)/4);
        if(!Number.isFinite(v.h)||T.dist(v.x,v.z,1e9,v.w+6)<v.w+5)break;
        tip=j;
      }
    }
    // The centre reaches the ground 15 m before the west lane.
    // Support that lane over the bank, stopping before the cross street.
    if(link&&high){
      const last=a.findIndex(v=>v.d>=19);
      if(last>end){
        const here=a[end],there=a[last],h=ground(there.x,there.z);
        if(Number.isFinite(h)){
          outer=-1;
          for(let j=end+1;j<=last;j++){
            const v=a[j];
            v.w=halfWidth(v.d);v.h=ground(v.x,v.z);
            v.top=Math.max(v.h,here.floor+(h-here.floor)*(v.d-here.d)/(there.d-here.d));
            tip=j;
          }
        }
      }
    }
    a.length=tip+1;
    a.skew=tip>end?outer:0;
    const last=a[end];
    // Back-propagate the grade limit and choose the straightest profile above it.
    for(let j=tip;j>=0;j--){
      const v=a[j],next=a[j+1];
      const line=p.y+(last.h-p.y)*v.d/last.d;
      v.y=j>end?v.top+.025:Math.max(line+.025,v.floor+.025,next?next.y-.09*(next.d-v.d):-Infinity);
      v.base=v.y-.23;
      // At a skew crossing one shoulder may still be over the cut when
      // the road centre reaches grade. Close each edge independently.
      v.foot=[-1,1].map(side=>{
        // The lower 427 lane crosses under the west edge. Keep the
        // parapet but start its retaining wall beyond the underpass.
        if(fork&&side===1&&v.d<10)return null;
        const x=v.x-side*v.w*v.dz,z=v.z+side*v.w*v.dx;
        const h=ground(x,z);
        if(!Number.isFinite(h)||T.dist(x,z,1e9,6)<(a.skew===side?3.5:5.6))return null;
        return Math.min(v.base,Math.max(v.base-(a.skew?7:3),h-.28));
      });
    }
    if(a[0].y-p.y>.06)return;
    // Stop a parapet at a cross street, even if the pavement still
    // covers part of the cutting. Look at both arms of the junction.
    if(a.skew)for(const node of a.slice(end)){
      let span=0;
      for(const r of ends.get(key(node.x,node.z))||[]){
        const x=r.ox+r.q[r.j+r.step]/10-node.x,z=r.oz-r.q[r.j+r.step+1]/10-node.z;
        const sin=Math.abs(node.dx*z-node.dz*x)/Math.hypot(x,z);
        if(sin>.72)span=Math.max(span,r.w/sin);
      }
      if(!span)continue;
      const mouth=node.d-span;
      for(const v of a)if(v.d>mouth){
        // Blend the last panels into the triangulated street surface.
        // Keep the deck over the deep part of the cut.
        const t=Math.min(1,(v.d-mouth)/.8);
        v.join=[];
        for(let j=-5;j<=5;j++){
          const x=v.x-v.dz*v.w*j/5,z=v.z+v.dx*v.w*j/5,h=ground(x,z);
          const shift=Number.isFinite(h)?Math.min(0,Math.max(-.9,h+.018-v.y)):0;
          v.join.push([x,v.y+t*shift,z]);
        }
      }
      break;
    }
    if(a.some(v=>v.over!==undefined&&v.over-v.y<8.15))return;
    // The lower parallel Millwood lane runs under the outer margin.
    // Narrow the outer shoulder before the roads reach grade.
    if(millwood)for(const v of a){
      if(!v.d)continue;
      const lo=-Math.max(4.85,v.w-.48*v.d);
      v.paintLeft=lo;
      v.join=Array.from({length:11},(_,i)=>{
        const l=lo+(v.w-lo)*i/10;
        return [v.x-v.dz*l,v.y,v.z+v.dx*l];
      });
    }
    // Main crosses from a fine to a coarse terrain edge under the road.
    // Ease into the bank's crossfall across the entire approach here.
    if(main||(link&&tip>end)||(!a.skew&&a.some(v=>v.over!==undefined))){
      const last=a[tip];
      const edge=[];
      for(let j=-5;j<=5;j++){
        const h=ground(last.x-last.dz*last.w*j/5,last.z+last.dx*last.w*j/5);
        if(!Number.isFinite(h)||Math.abs(h-last.h)>(main ? .55 : link ? .35 : .12))return;
        edge.push(h-last.h);
      }
      for(const v of a){
        const run=main?last.d:6,blend=(v.d-last.d+run)/run;
        if(blend<=0)continue;
        v.join=edge.map((dy,j)=>[v.x-v.dz*v.w*(j-5)/5,main?p.y+.025+(last.h-p.y+dy)*blend:v.y+dy*blend,v.z+v.dx*v.w*(j-5)/5]);
      }
    }
    if(main||millwood)a.paintJoin=true;
    a.raised=high;
    return a;
  };
}
