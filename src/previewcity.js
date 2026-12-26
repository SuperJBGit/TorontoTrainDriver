import{loadPack}from'./packs.js';
// Each region streams one existing 2 km file. Prefer the detailed route sharing
// this corridor. A failed or absent region keeps the generated scenery.
const preferred={lw:'toronto',ha:'toronto',ki:'toronto',br:'toronto',mi:'toronto',rh:'toronto',le:'toronto',st:'toronto'};
export async function cityTowers(id){
  const towers=new Map();
  try{
    const r=await fetch('data/'+preferred[id]+'/skyline.json',{signal:AbortSignal.timeout(4000)});
    if(!r.ok)return towers;
    for(const [a,b,...record] of await r.json()){
      const key=a+','+b;
      if(!towers.has(key))towers.set(key,[]);
      towers.get(key).push(record);
    }
  }catch{/* The preview also runs without the optional city files. */}
  return towers;
}

export async function cityRegion(id,key){
  const lines=coverage[key];
  if(!lines)return null;
  const line=lines.includes(preferred[id])?preferred[id]:lines[0];
  try{
    return await loadPack('data/'+line+'/',...key.split('_').map(Number),{signal:AbortSignal.timeout(4000)});
  }catch{return null}
}

// Horizontal distances here are decimetres. Preview track samples are about
// 10 m apart. Add half a sample to point clearance for the space in between.
function roads(ways,clear){
  const out=[];
  for(const [kind,w,q] of ways){
    if(kind==='v'){out.push([kind,w,q]);continue}
    const radius=w/2+115;
    let line=null;
    for(let j=2;j<q.length;j+=2){
      const x=q[j-2],y=q[j-1],dx=q[j]-x,dy=q[j+1]-y;
      // Test the full segment cheaply first, then split only near the tracks.
      const len=Math.hypot(dx,dy);
      const parts=clear(x+dx/2,y+dy/2,radius+len/2)?1:Math.max(1,Math.ceil(len/55));
      for(let i=0;i<parts;i++){
        const u=(i+.5)/parts;
        if(!clear(x+dx*u,y+dy*u,radius+len/(2*parts))){line=null;continue}
        if(!line){line=[x+dx*i/parts,y+dy*i/parts];out.push([kind,w,line])}
        line.push(x+dx*(i+1)/parts,y+dy*(i+1)/parts);
      }
    }
  }
  return out;
}

// Extra tracks are for scenery only. Split beside the preview pair and
// omit short remnants and elevated spans, which need real grade separation.
function adjacentTracks(tracks,clear){
  const result=[];
  for(const [driven,q,flags,a,b] of tracks){
    if(driven)continue;
    let start=0,metres=0;
    for(let i=0;i<=flags.length;i++){
      const j=i*3;
      if(i<flags.length&&!(flags[i]&3)&&clear(q[j]/10,q[j+1]/10,145)){
        if(i===start)continue;
        const length=Math.hypot(q[j]-q[j-3],q[j+1]-q[j-2])*.01;
        if(length<=12){metres+=length;continue}
      }
      if(metres>32){
        const points=q.slice(start*3,j);
        for(let k=2;k<points.length;k+=3)points[k]=425;
        result.push([0,points,flags.slice(start,i),start===0?a:0,i===flags.length?b:0]);
      }
      start=i+1;metres=0;
    }
  }
  return result;
}

export function mountCity(d,source,clear,towers){
  d.mapped=true;
  // Use detailed textures only on tiles carrying the preview train. Keep
  // terrain level with the preview ballast instead of importing real grades.
  if(d.k.length){d.n=51;d.h=Array(51*51).fill(36)}
  // Do not mutate the route grid. Regions may be evicted and loaded again.
  d.k=d.k.concat(adjacentTracks(source.k,clear));
  d.a=source.a;
  d.r=roads(source.r,clear);
  for(const b of towers?source.b.concat(towers):source.b){
    const q=b[3];
    let x=Infinity,y=Infinity,r=-Infinity,t=-Infinity;
    for(let i=0;i<q.length;i+=2){
      x=Math.min(x,q[i]);r=Math.max(r,q[i]);y=Math.min(y,q[i+1]);t=Math.max(t,q[i+1]);
    }
    if(clear((x+r)/2,(y+t)/2,Math.hypot(r-x,t-y)/2+140)){
      const record=b.slice();record[0]=36;d.b.push(record);
    }
  }
  const trees=source.t;
  const step=3*Math.max(1,Math.ceil(trees.length/540));
  for(let i=0;i<trees.length;i+=step){
    if(clear(trees[i],trees[i+1],150))d.t.push(trees[i],trees[i+1],36);
  }
}

// Generated from public/data by tools/previewcity.mjs --index
const coverage={"-10_1":["toronto"],"-10_2":["toronto"],"-10_3":["toronto"],"-1_-1":["toronto"],"-1_0":["toronto"],"-2_-1":["toronto"],"-2_0":["toronto"],"-3_-1":["toronto"],"-3_0":["toronto"],"-3_1":["toronto"],"-4_-1":["toronto"],"-4_-2":["toronto"],"-4_0":["toronto"],"-4_1":["toronto"],"-4_2":["toronto"],"-5_-1":["toronto"],"-5_-2":["toronto"],"-5_-3":["toronto"],"-5_1":["toronto"],"-5_2":["toronto"],"-5_3":["toronto"],"-6_-2":["toronto"],"-6_-3":["toronto"],"-6_2":["toronto"],"-6_3":["toronto"],"-7_-3":["toronto"],"-7_-4":["toronto"],"-7_3":["toronto"],"-8_-3":["toronto"],"-8_-4":["toronto"],"-8_3":["toronto"],"-9_2":["toronto"],"-9_3":["toronto"],"0_-1":["toronto"],"0_0":["toronto"],"10_6":["toronto"],"10_7":["toronto"],"10_8":["toronto"],"1_-1":["toronto"],"1_0":["toronto"],"1_1":["toronto"],"1_2":["toronto"],"2_1":["toronto"],"2_10":["toronto"],"2_2":["toronto"],"2_9":["toronto"],"3_1":["toronto"],"3_10":["toronto"],"3_2":["toronto"],"3_6":["toronto"],"3_7":["toronto"],"3_8":["toronto"],"3_9":["toronto"],"4_2":["toronto"],"4_3":["toronto"],"4_4":["toronto"],"4_5":["toronto"],"4_6":["toronto"],"4_7":["toronto"],"4_8":["toronto"],"5_3":["toronto"],"5_4":["toronto"],"5_5":["toronto"],"6_4":["toronto"],"6_5":["toronto"],"6_6":["toronto"],"7_5":["toronto"],"7_6":["toronto"],"8_5":["toronto"],"8_6":["toronto"],"9_6":["toronto"],"9_7":["toronto"],"9_8":["toronto"]};
