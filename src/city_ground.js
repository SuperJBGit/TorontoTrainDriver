// Background land only. The original area polygons, crops, lots, tracks
// and streets are painted over this layer. Distances and colours are
// estimates, not surveyed property lines. No extra terrain texture.
const N=100,scale=500/N
const large=(area,h)=>area>=500||area>=225&&h>=200
// Retain building outlines that can reach another tile in the same pack.
// Input coordinates are decimetres local to the building's owning tile.
export function cityLots(data){
 const out=new Map()
 for(const key in data){
   const [i,j]=key.split(',').map(Number)
   for(const [,h,,q] of data[key].b){
     let sum=0,x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity
     for(let a=0,b=q.length-2;a<q.length;b=a,a+=2){
       const x=q[a],y=q[a+1]
       sum+=x*q[b+1]-y*q[b]
       if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y
     }
     const area=Math.abs(sum)/200,big=large(area,h)
     if(!big&&(area<=0||h>=150))continue
     const pad=big?275:125
     for(let u=Math.floor((x0-pad)/5000);u<=Math.floor((x1+pad)/5000);u++)
      for(let v=Math.floor((y0-pad)/5000);v<=Math.floor((y1+pad)/5000);v++){
       const id=(i+u)+','+(j+v)
       if(!data[id])continue
       let a=out.get(id)
       if(!a)out.set(id,a=[[],[]])
       const dx=u*5000,dy=v*5000
       if(big)a[0].push(q,dx,dy)
       else a[1].push(x0-dx,y0-dy,x1-dx,y1-dy)
      }
   }
 }
 return out
}
// Five-metre cells follow the long faces of the footprint. Stamp short
// overlapping sections rather than filling a concave building's bounds.
export function cityCells(lots){
 if(!lots||!lots[0].length)return null
 const [big,small]=lots,m=new Uint8Array(N*N)
 function fill(x,y,u,v,k){
   const a=Math.max(0,Math.round(x)),b=Math.min(N,Math.round(u))
   if(b<=a)return
   for(let j=Math.max(0,Math.round(y)),end=Math.min(N,Math.round(v));j<end;j++)m.fill(k,j*N+a,j*N+b)
 }
 for(let a=0;a<big.length;a+=3){
   const q=big[a],dx=big[a+1],dy=big[a+2]
   for(let k=0,b=q.length-2;k<q.length;b=k,k+=2){
     const x=(q[b]-dx)/50,y=(q[b+1]-dy)/50,u=(q[k]-dx)/50,v=(q[k+1]-dy)/50
     const n=Math.max(1,Math.ceil(Math.min(Math.abs(u-x),Math.abs(v-y))/2))
     const sx=(u-x)/n,sy=(v-y)/n
     for(let h=0;h<n;h++){
       const l=x+h*sx,r=y+h*sy
       fill(Math.min(l,l+sx)-4.5,Math.min(r,r+sy)-4.5,Math.max(l,l+sx)+4.5,Math.max(r,r+sy)+4.5,1)
     }
   }
 }
 // Small low buildings are a conservative proxy for homes. Protect their
 // entire footprint and ten metres of yard, even next door to a tower.
 for(let j=0;j<small.length;j+=4)fill(small[j]/50-2,small[j+1]/50-2,small[j+2]/50+2,small[j+3]/50+2,0)
 return m
}
export function paved(m,x,n){
 return m&&x>=0&&n>=0&&x<500&&n<500&&m[Math.floor(n/scale)*N+Math.floor(x/scale)]
}
const colors=['','#92918c','#838282','#777777']
export function paintCity(g,size,m){
 if(!m)return
 // Large patches of concrete and asphalt. Quantise shared boundaries to
 // the same pixel in adjacent rows, avoiding hairline green seams.
 const k=size/N
 for(let y=0;y<N;y++){
   const row=y*N,Y=size-Math.round((y+1)*k),h=size-Math.round(y*k)-Y
   for(let x=0;x<N;){
     if(!m[row+x]){x++;continue}
     const start=x,limit=Math.min(N,x+10-(x+3*Math.floor(y/8))%10)
     while(x<limit&&m[row+x])x++
     const a=Math.floor((start+3*Math.floor(y/8))/10),b=Math.floor(y/8)
     g.fillStyle=colors[1+((a*17+b*31+a*b)%3)]
     g.fillRect(Math.round(start*k),Y,Math.round(x*k)-Math.round(start*k),h)
   }
 }
}
