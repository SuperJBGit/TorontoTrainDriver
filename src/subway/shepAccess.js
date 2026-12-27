// TTC platform directions at https://www.ttc.ca/subway-stations/
// sheppard-yonge-station, bayview-station, bessarion-station,
// leslie-station and don-mills-station. The guides locate access by car.
// Eastward offsets in metres are estimates clear of columns and signs.
import {stops,target} from './service.js'
const bays=[
 {stairs:[41,-37],transfer:[5.5],lift:[34.5,12,-29.5]},
 {stairs:[9.5,-30.5],lift:[35,-37.5]},
 {stairs:[16.5,-35],lift:[-14.5]},
 {stairs:[29,-11.5,-35],lift:[35.5,-28.5]},
 {stairs:[35],lift:[-11.5]}
]
// One owner per item even when the centre falls on a mesh boundary.
const slice=z=>4*Math.floor((z+2)/4)
const layouts=bays.map((bay,i)=>Object.entries(bay).flatMap(([kind,offsets])=>
 offsets.map(d=>({kind,z:stops[i].s+d}))))

// The floor above opens over the upward flights. Keep the slab
// above the transfer down to Line 1. Offsets follow the steps below.
export function stairOpening(i,s){
 const stair=layouts[i].find(({kind,z})=>kind==='stairs'&&z-1.35<s+2&&z+3.5>s-2)
 return stair?[stair.z-1.35,stair.z+3.5]:null
}

export function access(i,s,reverse,box,sign,exit){
 const side=i?-1:1
 const x=side*5.58
 for(const {kind,z} of layouts[i]){
  if(slice(z)!==s)continue
  if(kind==='lift'){
   box(x,3.04,z,1.9,3.96,2.45,0x787f86,0x606a75)
   for(const face of [-1,1]){
    for(const d of [-.38,.38])box(x+d,2.24,z+face*1.23,.73,2.36,.09,0xb3bec5)
    box(x,3.67,z+face*1.24,1.22,.28,.11,0x182933)
    box(x,3.67,z+face*1.31,.12,.12,.02,0x94e3b4)
    box(x+face*.84,2.12,z+face*1.24,.105,.29,.1,0x202329)
   }
   continue
  }
  if(kind==='transfer'){
   // Line 1 is below this platform. Enclose the stair entrance at deck level.
   for(const d of [-.91,.91]){
    box(x+d,1.58,z,.13,1.08,5.4,0x757d80)
    box(x+d,2.15,z,.14,.08,5.4,0x25292d)
   }
   box(x,1.58,z+2.63,1.8,1.08,.14,0x757d80)
   box(x,1.08,z,1.72,.015,5.32,0x23262b)
   for(let j=0;j<9;j++)box(x,1.095,z-2.55+j*.23,1.7,.01,.025,0x929798)
  }else{
   for(let j=0;j<19;j++){
    const step=z-2.4+j*.28
    box(x,1.12+j*.204,step,1.76,.22,.29,0xbbc2c5,0x696d70)
    for(const d of [-.93,.93]){
     const top=Math.min(4.99,2.01+j*.204)
     box(x+d,(1.01+top)/2,step,.12,top-1.01,.3,0x697375,0x596262)
     if(j<15)box(x+d,2.06+j*.204,step,.128,.09,.31,0x25292d)
    }
   }
  }
  box(x,3.74,z-2.8,2.11,.45,.09,0x131d29)
  for(const d of [-1,1]){
   box(x+d*.91,4.51,z-2.8,.04,1.12,.04,0x44494c)
   sign(exit,x,3.75,z-2.8+d*.06,2.06,d===1?Math.PI:0)
  }
 }
 // The 4 m scenery grid chooses the mesh only. The face aligns with
 // the exact same leading-coupler target used for scoring.
 const z=stops[i].s+(reverse?-1:1)*target({s:0})
 if(slice(z)!==s)return
 const m=i===0?1.92:reverse?-11.99:2.55
 if(i===0){
  box(m,1.11,z,.38,.06,.1,0x052026)
  box(m,1.15,z,.27,.025,.07,0x4af3c9)
 }else{
  box(m,1.35,z,.09,3.35,.09,0x141a1a)
  box(m,3.02,z,.38,.55,.1,0x052026)
  box(m,3.02,z,.27,.35,.13,0x4af3c9)
 }
}
