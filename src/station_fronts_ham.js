// Separate from house(): these station footprints cross the active line.
// railY is top of rail at the building centreline, not terrain or platform height.
export function hamiltonStation(B,stop,railY,ox,oz,Frame){
 const west=stop==='West Harbour'
 if(!west&&stop!=='Hamilton GO')return false
 const [x,n,ax,az]=west?[-39132.534,-41992.502,-.3041,.95264]:[-39370.245,-43479.313,.951676,.307104]
 const F=new Frame(ax,az,x-ox,-n-oz)
 const box=(u,v,z,w,d,t,c,M=B.m)=>{
  // Keep the north street facade fixed and inset the rear from the third track.
  if(!west && z+t/2>-.5){
   const edge=b=>b-.18*Math.max(0,b+18.8)
   const lo=edge(v-d/2),hi=edge(v+d/2)
   v=(lo+hi)/2; d=hi-lo
  }
  F.box(M,u,v,railY+z,w,t,d,c)
 }
 const sand=[.53,.424,.316],cream=[.69,.593,.46],grey=[.29,.28,.25],ink=[.035,.043,.047],glass=[.067,.105,.125],frame=[.34,.37,.36],light=[.72,.72,.68]
 if(west){
  // Transverse bridge. Keep the whole crossing span open below the deck.
  box(0,1,7.88,55.8,6.22,.86,grey)
  box(0,1,13.21,56.34,6.84,.46,ink)
  box(0,1,12.88,55.92,6.41,.23,frame)
  box(0,1,10.52,54,5.98,4.47,ink)
  for(const sign of [-1,1]){
   const v=1+sign*3.02
   for(let j=0;j<8;j++)box(0,v,8.75+.51*j,53.99,.08,.059,frame,B.d)
   for(let j=-25;j<=25;j+=5){
    box(j,v,11.61,2.48,.12,.71,glass)
    box(j,v+sign*.085,11.61,.063,.07,.72,frame,B.d)
   }
   box(sign*22.81,1,3.4,sign<0?3.58:5.9,6,8.62,grey)
  }
  // Fascia and reveal at the platform stair enclosure
  for(let i=0;i<7;i++){
   const u=-1.5+4*i
   box(u,8.05,8.17,3.81,.12,7.43,glass)
   box(u,8.13,8.17,.11,.09,7.44,frame,B.d)
   for(let j=0;j<4;j++)box(u,8.13,5.29+1.9*j,3.83,.09,.08,frame,B.d)
  }
  for(const a of [-16,-12,-8]){
   box(a,1,7.42,.32,6.14,.06,ink)
   box(a,1,7.36,.18,4.98,.075,light,B.d)
  }
  box(10.76,5.94,6.15,28.2,4.17,13.63,grey)
  box(10.76,5.94,13.11,28.74,4.63,.38,ink)
  box(-22.85,-4.66,6.15,3.34,5.46,13.63,grey)
  box(-22.6,-4.66,13.11,4.06,5.83,.38,ink)
  box(27.03,1,10.48,.15,5.88,4.48,glass)
  box(27.13,1,11.89,.17,2.24,1.64,[.24,.095,.049])
  for(const v of [-1.91,-.14,1,2.14,3.91])box(27.18,v,10.47,.15,.089,4.49,light)
  box(27.25,1,11.08,.12,5.91,.11,light)
  for(const v of [-1.99,3.99]){
   const pt=(x,y,b)=>F.P(x,v+b,railY+y)
   for(const s of [-1,1]){
    const p=[pt(27,8.25,s*.12),pt(27.28,8.25,s*.12),pt(28.18,13.1,s*.12),pt(27.9,13.1,s*.12)]
    B.m.quad(...(s>0?p:p.reverse()),frame)
   }
   B.m.quad(pt(27.28,8.25,-.12),pt(28.18,13.1,-.12),pt(28.18,13.1,.12),pt(27.28,8.25,.12),frame)
  }
 }else{
  // Hunter Street is below the tracks. Only the low concourse runs under them.
  box(0,9,-3.38,68.52,26.4,5.25,grey)
  box(0,9,-.69,68.61,26.5,.27,sand)
  box(-.5,-4.1,-1.25,56,10.93,9.5,sand)
  box(-.5,-4.1,3.52,56.6,11.49,.23,cream)
  box(-.5,-10.34,6.35,34.12,16.8,24.7,sand)
  box(-.5,-10.34,18.74,34.32,17,.19,cream)
  box(-.5,-10.28,7.92,7.12,21.04,27.85,sand)
  box(-.5,-10.28,21.9,7.36,21.28,.21,cream)
  for(const side of [-1,1]){
   const v=side>0?-1.87:-18.81
   for(let i=0;i<6;i++){
    const y=-3.44+i*3.93
    for(const u of [-15.36,-10.4,-5.45,4.45,9.4,14.36]){
     box(u,v,y,3.46,.17,1.94,glass)
     for(const h of [-.93,0,.93])box(u,v+side*.097,y+h,3.5,.08,.068,cream,B.d)
     for(const a of [-.57,.57])box(u+a,v+side*.097,y,.061,.08,1.92,frame,B.d)
    }
    for(const a of [-16, -10.35,-4.7])box(-.5+side*17.1,a,y,.17,3.45,1.94,glass)
   }
   for(const t of [-1,0,1])box(-.5+t*.92,-10.28+side*10.57,8,.72,.15,20.9,ink)
   for(let i=0;i<6;i++)box(-.5,-10.28+side*10.65,-2.03+i*3.93,2.82,.16,.2,cream)
   for(const a of [-23,22])for(let j=0;j<2;j++)box(a,-4.1+side*5.49,-3.48+3.78*j,6.8,.17,1.79,glass)
  }
  for(const s of [-1,1]){
   for(let j=0;j<3;j++){
    const u=-.5+s*(2.25+.35*j)
    box(u,-20.91+.03*j,9,.17,.33,25-j*.7,cream)
   }
   box(-.5+s*17.12,-10.2,3.29,.22,17.32,.27,cream)
   box(-.5+s*28.04,-4.1,-1.32,.12,6.45,7.1,glass)
   for(const y of [-3.48,-1.34,.8])box(-.5+s*28.11,-4.1,y,.15,6.54,.17,cream)
  }
  box(-.5,-20.98,-4.24,5,.37,3.37,glass)
  box(-.5,-21.78,-2.28,8.87,3.57,.39,grey)
  for(const a of [-2.64,-1.5,-.5,.5,1.64])box(a,-21.19,-4.24,.09,.12,3.37,cream)
 }
 return true
}
