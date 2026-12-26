// Entrances and canopies in front of the station buildings from Pickering to Oshawa, on top of the plain house station_house.js draws.
// After photos on Wikimedia Commons (by Dillan Payne and others, CC BY-SA); heights above the ground and colours are estimates.
const fronts={
 Pickering:[23846.08,20681.6,33],Ajax:[27380.45,22584.06,18],
 Whitby:[35711.7,24498.98,-13],Oshawa:[40005.68,25190.38,205]
}
const slate=[.12,.15,.17],glass=[.06,.16,.19],alum=[.54,.56,.57],ivory=[.75,.76,.7],
 blue=[.025,.15,.34],sage=[.29,.44,.36],sand=[.45,.25,.105],dark=[.046,.052,.065]
export function eastFront(B,h,ox,oz,Frame){
 const q=fronts[h.stop]
 if(!q||h.part||h.side)return
 const [x,n,angle]=q,a=angle*Math.PI/180
 const F=new Frame(Math.cos(a),-Math.sin(a),x-ox,-n-oz)
 const box=(u,v,y,w,d,t,c,M=B.m)=>F.box(M,u,v,h.y+y,w,t,d,c)
 const sheet=(p,c,M=B.m)=>M.quad(...p.map(([u,v,y])=>F.P(u,v,h.y+y)),c)
 function panes(u,v,base,w,t,count,c){
   box(u,v,base+t/2,w,.15,t,glass)
   for(let i=0;i<=count;i++)box(u-w/2+w*i/count,v+.1,base+t/2,.078,.09,t,c,B.d)
   for(const y of [base,base+t*.64,base+t])box(u,v+.1,y,w+.1,.09,.075,c,B.d)
 }
 // A curved or gabled entrance projecting from the long roof.
 function cap(u,v,w,d,y,r,c,face,steps){
   const rise=i=>steps===2?(i===1?r:0):Math.sin(Math.PI*i/steps)*r
   for(let i=0;i<steps;i++){
     const x0=u-w/2+i*w/steps,x1=x0+w/steps
     const h0=y+rise(i),h1=y+rise(i+1)
     sheet([[x0,v,h0],[x1,v,h1],[x1,v-d,h1],[x0,v-d,h0]],c)
     sheet([[x0,v,y-.22],[x1,v,y-.22],[x1,v,h1],[x0,v,h0]],face)
     sheet([[x0,v+.02,h0-.16],[x1,v+.02,h1-.16],[x1,v+.02,h1+.015],[x0,v+.02,h0+.015]],c)
     if(i&&steps>2)box(x0,v+.03,y+(h0-y)/2-.1,.065,.07,h0-y+.2,c,B.d)
   }
 }
 function doors(u,v,c){
   box(u,v,1.32,2.56,.13,2.64,c)
   for(const sign of [-1,1]){
     box(u+.61*sign,v+.095,1.29,1.12,.09,2.4,glass)
     box(u+.61*sign,v+.17,1.03,1.12,.07,.1,c,B.d)
   }
 }
 if(h.stop==='Pickering'){
   // Across the barrel roof, with a glazed arched clerestory over the bus entrance.
   const u=-6
   box(u,8.08,2.12,12.6,.37,4.24,ivory)
   panes(u,8.31,.38,11.9,3.4,10,ivory)
   cap(u,8.44,12.7,9,4.38,2.64,ivory,glass,14)
   box(u+3.5,9,3.2,5.6,1.8,.2,alum)
   box(u+3.5,8.5,1.3,2.5,.14,2.6,dark)
   doors(u+3.5,8.69,alum)
 }else if(h.stop==='Ajax'){
   box(9.45,8.1,1.8,7,3.8,3.6,sand)
   panes(9.45,10.1,.15,5.7,3.2,5,blue)
   doors(9.45,10.29,blue)
   cap(9.45,11.8,6.2,4.6,3.52,.85,blue,glass,10)
   for(const u of [6.46,12.44])box(u,11.56,1.78,.21,.21,3.56,blue)
   for(const [u,w] of [[-6.1,24.5],[15.5,5.5]]){
     box(u,11.88,3.37,w,.23,.34,blue)
     box(u,10.85,3.49,w,2.1,.12,alum)
     const count=Math.ceil(w/5)
     for(let i=0;i<=count;i++)box(u+(i/count-.5)*(w-.4),11.7,1.6,.15,.15,3.2,blue)
   }
 }else if(h.stop==='Whitby'){
   // Road facade faces north. Use the reverse frame for the canopy.
   const G=new Frame(-F.ax,-F.az,F.ox,F.oz)
   Object.assign(F,G)
   box(0,6.35,2.98,24.65,.23,.61,sage)
   panes(0,6.1,.54,14.2,2.17,10,sage)
   for(const u of [-12,-7.3,-3.1,3.1,7.3,12]){
     box(u,6.35,1.6,.2,.2,3.2,sage)
     box(u,6.35,.25,.43,.45,.5,alum)
   }
   doors(-9.42,6.05,sage)
   cap(0,6.65,6.2,3.8,3.28,1.5,sage,slate,2)
   for(const u of [-6,6])cap(u,3.5,3.2,2.2,4.67,.75,alum,slate,2)
 }else{
   box(0,2.4,9,9.4,17.7,4.6,dark)
   box(0,11.55,5.48,9.45,1,10.96,slate)
   panes(0,12.13,.15,8.74,10.39,5,slate)
   box(0,3,11.42,10.15,18.94,.46,dark)
   for(const dir of [-1,1]){
     box(dir*7,10.82,3.2,4.35,2.5,6.4,sand)
     box(dir*18,11.52,3.45,18.1,2.55,.34,slate)
     panes(dir*18,11.01,3.9,17.65,2.62,9,slate)
   }
   doors(0,12.38,slate)
   box(0,12.38,3.38,9.65,1.12,.58,dark)
 }
}
