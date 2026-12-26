import{outlines,deckOutline}from'./station_outline.js';
// Decks are static for a loaded route. Keep the positions in the same
// centimetre coordinates used by the door ray tests.
const measured=new WeakMap();
function boardingDecks(R){
  let decks=measured.get(R);
  if(decks)return decks;
  const platforms=R.platforms||[],own=outlines(platforms);
  decks=[];
  platforms.forEach((p,i)=>{
    if(!own[i]||p[1])return;
    const pf={ox:0,oz:0,P:own[i].q};
    const {P}=deckOutline(pf,R.platformEdges?.[i],own[i].cuts);
    if(P.length<3)return;
    const record=p.slice();
    record[4]=P.flatMap(([x,z])=>[100*x,-100*z]);
    decks.push(record);
  });
  measured.set(R,decks);
  return decks
}
// GO boarding points are 5.1 m either side of each coach centre.
// Measure at both jambs in the actual pose so a curved edge, or a short
// platform, cannot open a doorway over a neighbouring track.
function reachable(q,x,z,rx,rz){
  let gap=Infinity;
  for(let i=0,j=q.length-2;i<q.length;j=i,i+=2){
    const ax=q[j]/100-x,az=-q[j+1]/100-z,bx=q[i]/100-x,bz=-q[i+1]/100-z;
    const a=rx*az-rz*ax,b=rx*bz-rz*bx;
    if((a>0)===(b>0))continue;
    const t=a/(a-b),d=rx*(ax+t*(bx-ax))+rz*(az+t*(bz-az));
    if(d>0&&d<gap)gap=d
  }
  return gap
}
export function boardingPlan(cars,R,name){
  const index=R.line.stations.indexOf(name);
  // The long islands under Union's shed extend into unassigned (-1)
  // deck records. The jamb tests still require a low deck beside this car.
  const union=index===0&&name==='Union Station';
  const decks=boardingDecks(R).filter(p=>index>=0&&(p[0]===index||(union&&p[0]===-1))&&!p[1]&&!['kennedy-west','agincourt-east','works'].includes(p[7]));
  const sides=[-1,1].map(side=>{
    let score=0;
    const masks=cars.map(car=>{
      if(!car.userData.setDoors)return 0;
      const {x,z}=car.position,q=car.quaternion;
      const a=1-2*(q.y*q.y+q.z*q.z),b=2*(q.x*q.z-q.w*q.y),len=Math.hypot(a,b);
      const dx=a/len,dz=b/len,sign=car.userData.flip?-side:side;
      let mask=0;
      for(let i=0;i<2;i++){
        const at=i?5.1:-5.1;
        let best=Infinity;
        for(const p of decks){
          const d=s=>reachable(p[4],x-s*dz,z+s*dx,sign*dx,sign*dz);
          const lo=d(at-.75),hi=d(at+.75);
          if(Math.min(lo,hi)>1.15&&Math.max(lo,hi)<3.1)best=Math.min(best,Math.abs((lo+hi)*.5-1.65))
        }
        if(Number.isFinite(best)){mask|=1<<i;score+=10-best}
      }
      return mask
    });
    return {side,masks,score}
  });
  return sides[1].score>sides[0].score?sides[1]:sides[0]
}
export function moveDoors(train,R,stop,amount){
  let plan=train.boarding;
  if(amount<=0||!stop){
    if(plan)for(const car of train.cars)car.userData.setDoors?.(0,0,0);
    train.boarding=null;return
  }
  if(!plan||plan.stop!==stop||plan.first!==train.cars[0]){
    plan=boardingPlan(train.cars,R,stop.name);
    plan.stop=stop;plan.first=train.cars[0];train.boarding=plan
  }
  if(plan.last===amount)return;
  plan.last=amount;
  train.cars.forEach((car,i)=>car.userData.setDoors?.(amount,car.userData.flip?-plan.side:plan.side,plan.masks[i]))
}
