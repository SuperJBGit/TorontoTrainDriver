// Estimated trackside industrial walls. Source whitelist from OSM-derived
// footprints, seated levels and packed terrain. No surveyed door locations.
import{ sheds }from'./shed_data.js';
export function shedProfile(t,b,h,q){
  return sheds[t.i+','+t.j+','+h+','+b+','+q.join(',')];
}
export function shedFace(m,a,c,l,col,base,foot,top,sd,profile,quality,front,u,e){
  const ux=(c[0]-a[0])/l,uz=(c[1]-a[1])/l,tag=42+profile[0]+(front?8:0)+sd;
  const P=(x,y,d=0)=>[a[0]+ux*x-uz*d,y,a[1]+uz*x+ux*d];
  // Keep the original 7 m bays, street flag, random seed and vertical window phase.
  // w stores both original wall height in decimetres and metres below the eave.
  const H=Math.round((top-base)*10),pitch=l*7/(e-u);
  const T=(x,y,g)=>[u+x*(e-u)/l,y-g,tag,H*64+top-y];
  // The return and the concrete cap share the tile material. Retreat into
  // the wall at distance. No extra batches, textures or transparent draws.
  const slab=[.159,.148,.129],steel=[.074,.081,.084];
  const aux=(type,d)=>[-uz,ux,type,d];
  function ledge(x,y,b,d,lo,hi,depth,type,color){
    const A=P(x,b+lo,depth),B=P(y,d+lo,depth),C=P(y,d+hi,depth),D=P(x,b+hi,depth);
    const q=aux(type,depth),z=aux(type,0);
    const toe=type===47?color.map(v=>v*.71):color;
    const first=m.c.length;
    m.quad(A,B,C,D,color,[q,q,q,q]);
    if(type===47)for(let j=0;j<6;j++)m.c[first+j]=toe[j%3];
    m.quad(D,C,P(y,d+hi),P(x,b+hi),color.map(v=>v*1.16),[q,q,z,z]);
    if(type===48||x===0||x>p+.001)m.quad(P(x,b+lo),A,D,P(x,b+hi),color,[z,q,q,z]);
    if(type===48||y===l||y<end-.001)m.quad(B,P(y,d+lo),P(y,d+hi),C,color,[q,z,z,q]);
  }
  // Preserve clear bays for legacy shutters and the new service-door groups.
  const gaps=[];
  if(profile[0])for(let j=0;j<Math.round(l/pitch);j++){
    if(j%3===0||(j%3===1&&front)||(j%6===1&&profile[0]===2&&sd>.46)||j%6===2)
      gaps.push([(j+.17)*pitch,(j+.83)*pitch]);
  }
  let end=0,p=0,b=base+profile[2]*.01;
  for(let i=3;i<profile.length;i+=2){
    const q=i===profile.length-2?l:profile[i]*.1,d=base+profile[i+1]*.01;
    const grade=x=>b+(d-b)*(x-p)/(q-p);
    // Existing seated walls extend to the lowest corner. A grade valley
    // in the middle of an edge can be lower still.
    const lowA=Math.min(foot,b-.26),lowB=Math.min(foot,d-.26);
    m.quad(P(p,lowA),P(q,lowB),P(q,top),P(p,top),col,[T(p,lowA,b),T(q,lowB,d),T(q,top,d),T(p,top,b)]);
    if(quality){
      let x=p;end=q;
      for(const [a,c] of gaps){
        if(c<=x)continue;if(a>=q)break;
        if(a>x+.01)ledge(x,a,grade(x),grade(a),-.18,.95,.068,47,slab);
        x=c;
      }
      if(q>x+.01)ledge(x,q,grade(x),d,-.18,.95,.068,47,slab);
      if(quality===2)for(let s=2*pitch;s<l-.3;s+=4*pitch)if(s>=p&&s<q){
        const g=grade(s);
        ledge(s-.103,s+.103,g,g,.18,top-g-.14,.175,48,steel)
      }
    }
    p=q;b=d;
  }
}
