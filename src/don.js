import * as THREE from 'three'

// The 125 m backdrop interpolates across railway cuts. Its hills can
// project through the detailed track even after the normal 9 m drop.
// Cap only dry vertices of offending cells on Lakeshore West, Kitchener, UP and Richmond Hill.
// Heights are rendering estimates 2 m below the lowest nearby rail sample.
const cuts=new Map([
 [-47625*100000-500,221.6],
 [-47625*100000-375,221.6],
 [-47500*100000-500,221.2],
 [-47500*100000-375,221.2],
 [-6625*100000+2625,35.1],
 [-6500*100000+2500,36.0],
 [-6500*100000+2625,35.1],
 [-6500*100000+2750,35.1],
 [-6375*100000+2375,35.8],
 [-6375*100000+2500,35.8],
 [-6375*100000+2625,35.3],
 [-6375*100000+2750,35.3],
 [-6250*100000+2375,35.8],
 [-6250*100000+2500,35.8],
 [-6250*100000+2625,35.9],
 [1625*100000+5250,6.3],
 [2875*100000+6125,10.2],
 [3000*100000+6125,10.6],
 [-41125*100000-41125,9.0],
 [-41000*100000-41750,7.2],
 [-41000*100000-41625,7.2],
 [-41000*100000-41375,7.3],
 [-41000*100000-41250,7.5],
 [-41000*100000-40875,9.2],
 [-40875*100000-41250,9.1],
 [-40875*100000-41125,9.1],
 [-40750*100000-41375,5.6],
 [-40250*100000-43125,17.0],
 [-40125*100000-43250,17.4],
 [-40125*100000-43125,17.4],
 [-40000*100000-43375,19.1],
 [-40000*100000-43250,18.3],
 [-40000*100000-43125,18.3],
 [-39875*100000-43375,19.3],
 [-39875*100000-43250,19.3],
 [-39750*100000-43375,20.3],
 [-39375*100000-42000,0.3],
 [-39250*100000-42000,0.3],
 [-39250*100000-41875,0.3],
 [-39125*100000-41875,0.6],
])
// Lower Don through the railway crossing. The map has a deep channel, but
// the water polygons on the terrain texture extend up the embankments.
// The level is a rendering estimate below the lowest adjacent ramp edge.
// The coarse distant mesh otherwise crosses the river and leaves dry patches.
export function bed(x,y,z){
 if(x>=-47625&&x<=3000&&y>=-43375&&y<=6125)
  z=Math.min(z,cuts.get(x*100000+y)??z)
 return Math.abs(x-2450)<540&&Math.abs(y-1060)<720?Math.min(z,-11):z
}
const level=-5.85,soil='#817965',water=new THREE.MeshLambertMaterial({color:0x3f6070})
export function lowerDon(group,i,j){
 if(!(i===4&&(j===2||j===3)||i===5&&(j===1||j===2)))return null
 const surface=new THREE.Mesh(new THREE.PlaneGeometry(500,500),water)
 surface.name='Lower Don'
 surface.rotation.x=-Math.PI/2
 surface.position.set(250,level,-250)
 surface.receiveShadow=true
 group.add(surface)
 // Retain the original water paint for the Keating Channel, small ponds
 // and the river beyond the excavated section. Fade back at each end.
 return (ctx,size,blue)=>{
  if(j===2&&i===5)return ()=>soil
  if(j===2)return q=>q.some((v,k)=>v>(k%2?2400:3200))?soil:blue
  const blend=ctx.createLinearGradient(0,size,0,0)
  if(j===1){blend.addColorStop(.36,blue);blend.addColorStop(.47,soil)}
  else{blend.addColorStop(.08,soil);blend.addColorStop(.17,blue)}
  return ()=>blend
 }
}

// The southbound road borders the channel. Interpolate its outer slope
// between control points sampled along the edge of the road in the grid.
// Only raise the cut face. Keep the railway, lane centres and bridge ends.
const verge=[[1010,2563.4,-2.9],[1025,2554,-3.3],[1040,2544,-3],[1100,2501.4,1.1],[1145,2467.5,2.2]]
// Park Lawn Road under the two Gardiner spans. The 5 m grid blended
// the upper embankments into the lower lanes. Match the adjoining road
// grades in decimetres. Coordinates are world x,z, including the shared edge at x = -8500.
const parkLawn=[[-8500,2030,94],[-8505,2030,96],[-8505,2025,98],[-8515,2015,103],[-8520,2010,105],
                [-8550,2015,118],[-8545,2020,116],[-8530,2035,107],[-8525,2030,107]]
export function bank(d,i,j){
 if((i===-18||i===-17)&&j===-5&&d.n===101){
  const h=d.h.slice()
  for(const [x,z,y] of parkLawn){
   const col=(x-i*500)/5
   if(col>=0&&col<=100)h[(2500-z)/5*101+col]=y
  }
  // End the ground markings where the extended decks take over,
  // including the duplicate motorway segment in the next tile.
  const r=d.r.map(rec=>{
   const [type,w,q]=rec
   if(type!=='M'||w!==154)return rec
   const p=q.slice(),off=(i+18)*5000
   for(const k of [0,q.length-2]){
    const x=q[k]+off,z=q[k+1]
    const end=x===4674&&z===4627?[4608,4605]:x===4979&&z===4726?[5046,4748]:
              x===4824&&z===4905?[4890,4929]:x===4537&&z===4799?[4452,4766]:null
    if(end){p[k]=end[0]-off;p[k+1]=end[1]}
   }
   return [type,w,p]
  })
  if(i===-17)return {...d,h,r}
  // Continue the pavement over the newly cut banks. One approach
  // sample per end, following each deck tangent into the motorway.
  const decks=d.d.map(rec=>{
   const [width,p,flags]=rec
   if(width!==154||p.length!==18)return rec
   const ends=p[0]===4674&&p[1]===4627?[[4608,4605,176],[5046,4748,171]]:
              p[0]===4824&&p[1]===4905?[[4890,4929,181],[4452,4766,182]]:null
   return ends?[width,[...ends[0],...p,...ends[1]],flags.map(f=>[0,...f,0])]:rec
  })
  return {...d,h,r,d:decks}
 }
 if(j!==2||(i!==4&&i!==5)||d.n!==101)return d
 const h=d.h.slice()
 for(let r=3;r<29;r++){
  const y=1000+r*5,k=verge.findIndex(p=>p[0]>=y)
  const [a,b,c]=verge[k-1],[e,f,g]=verge[k],u=(y-a)/(e-a)
  const x=b+u*(f-b)-i*500,height=c+u*(g-c)
  for(let l=Math.max(0,Math.ceil((x-28)/5));l<=Math.min(100,Math.floor((x-6)/5));l++){
   const drop=Math.max(0,x-l*5-11)*.57
   const m=r*101+l
   h[m]=Math.max(h[m],Math.round(10*(height-drop)))
  }
 }
 return {...d,h}
}
