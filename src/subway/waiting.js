import {design,platform} from './architecture.js'
// One waiting area in the 16 m column grid of each active Line 4 platform.
// Layout estimates and reference links in SUBWAY.md. Coordinates in metres.
const radius=[.48,.48,.59,.36,.61]
const metal=0x9caaad,dark=0x1d272e,steel=0x52616b

function seats(x,seat,side,box){
 for(const d of [-.95,.95]){
  box(x,1.26,seat+d,.22,.39,.11,steel)
  box(x,1.09,seat+d,.4,.05,.17,dark)
 }
 box(x,1.43,seat,.28,.085,2.85,steel)
 for(let k=-2;k<=2;k++){
  const z=seat+k*.57
  box(x,1.51,z,.495,.081,.548,0xb9c4c6,0x727f86)
  box(x+side*.225,1.75,z,.056,.405,.548,0x758489,0x95a2a9)
 }
 for(const d of [-1.425,-.285,1.425]){
  box(x,1.63,seat+d,.04,.25,.035,steel)
  box(x,1.775,seat+d,.38,.042,.038,metal)
 }
}

function waitingBay(i,ds){
 return Math.abs(ds-(i===0?-12:12))<8
}

export function waitingArea(i,side,s,ds,box,sign,materials){
 if(s%16)return
 const x=side*4.25,r=radius[i]
 const shade=(x,z,w,d)=>sign(materials.contact,x,1.068,z,w,0,d,true)
 shade(x,s,4*r,4*r)
 if(Math.abs(ds)>49){
  // The old bench at Leslie's east end straddled the end wall.
  // Leave a passage to the door at both ends of every platform.
  const z=ds>69?s-5:ds< -69?s+6:s+2
  seats(side*5.7,z,side,box)
  shade(side*5.7,z,1.75,4.4)
 }
 if(!waitingBay(i,ds))return

 // The payphone faces along the platform, with a separate passenger
 // assistance intercom on the track-facing side of the same column.
 const front=s-r
 box(x,2.42,front-.09,.57,1.3,.26,0x204978,0x16375b)
 box(x,2.43,front-.237,.47,.83,.053,metal,steel)
 box(x+.055,2.69,front-.27,.24,.11,.03,dark)
 box(x+.055,2.69,front-.289,.2,.06,.012,0x91aaa2)
 for(let j=0;j<4;j++)for(let k=-1;k<=1;k++)
  box(x+.056+k*.063,2.51-j*.057,front-.276,.04,.033,.023,dark)
 box(x-.158,2.51,front-.3,.045,.36,.054,dark)
 for(const h of [2.32,2.7])box(x-.158,h,front-.31,.092,.081,.083,dark)
 box(x,1.98,front-.24,.48,.053,.23,steel)
 const face=x-side*r
 box(face-side*.034,2.38,s,.11,.6,.32,0xa8adb2,0xe5bd39)
 box(face-side*.095,2.43,s,.02,.3,.245,dark)
 for(let j=0;j<5;j++)box(face-side*.107,2.51-j*.032,s,.006,.011,.178,metal)
 box(face-side*.11,2.25,s,.023,.105,.105,metal)
 box(face-side*.124,2.25,s,.019,.076,.076,0xb92424)

 // Seating faces the track. Keep the backs on the passenger side of
 // the wall panels at Bessarion and Leslie.
 const seat=s+2.45
 shade(x,seat,1.65,4.05)
 seats(x,seat,side,box)

 // Two readable faces and a small camera under the ceiling light.
 const centre=side*3.55
 const h=platform+design[i].ceiling
 // The board stays at reading height. Hang both fixtures off the
 // station finish, allowing for the raised slats at Leslie.
 const top=h+(i===3?.18:.04)
 for(const d of [-.87,.87])box(centre+d,(top+4)/2,seat,.04,top-4,.04,steel)
 box(centre,3.78,seat,2.34,.46,.14,dark)
 for(const dir of [-1,1])sign(materials.waiting,centre,3.78,seat+dir*.077,2.3,dir<0?0:Math.PI,.414)
 for(const d of [-1.36,1.36])box(centre,(top+h-.1)/2,seat+d,.067,top-h+.1,.08,steel)
 box(centre,h-.16,seat,.23,.13,3.64,0xbcbab1)
 box(centre,h-.24,seat,.19,.038,3.52,0xfffdf1)
 box(centre+side*.6,(top+h-.28)/2,seat-.86,.245,top-h+.28,.245,metal)
 box(centre+side*.6,h-.33,seat-.86,.194,.112,.194,dark)
 box(centre+side*.6,h-.41,seat-.86,.128,.05,.128,0x11141a)
}

// Both service doors face the passenger platform. Out points away
// from the station centre, independently of the train's direction.
export function platformEnd(side,z,out,box,bayview=false){
 if(bayview){
  // Junction walls are at +2.78 and -13.02, with tracks 10.24 m apart.
  // Return the concrete over both outer jambs and across the lintel.
  for(const x of [2.65,-12.89])box(x,2.12,z,.8,5.2,.09,0x343a40)
  box(.19,5.04,z,5.72,.64,.09,0x343a40)
  box(-10.9,5.04,z,4.78,.64,.09,0x343a40)
 }
 box(side*5.59,2.61,z,5.84,5.74,.09,bayview?0x343a40:0x656e73)
 box(side*5.59,3.18,z-out*.06,5.84,.85,.08,0x181818)
 box(side*5.5,2.15,z-out*.1,1.24,2.22,.1,0x32393f)
}
