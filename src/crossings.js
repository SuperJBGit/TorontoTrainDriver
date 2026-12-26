// Level crossings: gates come down about 25 s before a train and lift once its last car is clear
import{LON,LOFF}from'./world.js';
const near=(path,x,z)=>{let b=1e9,s=0;for(let i=0;i<path.n;i+=4){const d=(path.x[i]-x)**2+(path.z[i]-z)**2;if(d<b){b=d;s=path.s[i]}}return[s,Math.sqrt(b)]};
export function crossings(W,trains,dt,time,cam){let ring=0;for(const t of W.tiles.values())if(t.xg)for(const x of t.xg){let on=false;
    for(const T of trains){if(!T.on)continue;const k=(x.at??=new Map()).get(T.path)||x.at.set(T.path,x.twin?near(T.path,x.twin[0],x.twin[1]):near(T.path,x.x,x.z)).get(T.path);if(k[1]>60)continue;const d=k[0]-T.s,pad=x.twin?.[2]??0;if(d>-T.len-12-pad&&d<Math.max(60,T.v*25)+pad)on=true}   // both roadways of a street close and open together
    x.on=on;x.down=Math.max(0,Math.min(1,x.down+(on?1:-1)*dt/7));const a=(1-x.down)*1.45;for(const g of x.arms){g.rotation.set(-a,g.userData.y,0,'YXZ')}
    const f=Math.floor(time*1.8)%2;for(const[l,k]of x.lamps)l.material=on&&(k>0)===(f===0)?LON:LOFF;if(on&&x.lamps.length)ring=Math.max(ring,1-Math.hypot(x.x-cam.x,x.z-cam.z)/260)}return ring}
