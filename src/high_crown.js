import {highTracks} from './high_tracks.js'

// Coordinates in the pack are decimetres east and north of the tile origin.
// Keep the detailed crowns through 250 m, then blend back over 50 m.
export function overheadWeight(origin){
 const seg=origin&&highTracks[origin.join(',')]
 if(!seg)return null
 return (x,n)=>{
  let nearest=90000
  for(let i=0;i<seg.length;i+=4){
   const a=x-seg[i],b=n-seg[i+1],dx=seg[i+2]-seg[i],dy=seg[i+3]-seg[i+1]
   const t=Math.max(0,Math.min(1,(a*dx+b*dy)/(dx*dx+dy*dy||1)))
   nearest=Math.min(nearest,(a-t*dx)**2+(b-t*dy)**2)
   if(nearest<=62500)return 1
  }
  return Math.max(0,(300-Math.sqrt(nearest))/50)
 }
}

const tones=[[.079,.165,.039],[.119,.207,.039],[.064,.139,.048],[.108,.163,.027]]
const tau=2*Math.PI
export function highCrown(buff,x,y,z,rand,w){
 const {pos,color,height,indices,cards}=buff
 const pine=rand()<.15
 const rgb=pine?[.042,.109,.042]:tones[Math.floor(rand()*tones.length)]
 const tone=.75+rand()*.47
 const scale=.60+rand()*.80
 const size=1+(scale-1)*w
 const r=(3.55+rand()*.9)*size
 const top=6.3+w*(2.4+(size-1)*4.5+(pine?2.1:0))+rand()*3.7
 const spin=rand()*tau
 x+=w*(rand()-.5)*2.6
 z+=w*(rand()-.5)*2.6
 function point(dx,dz,h,light){
  const i=height.length
  pos.push(x+dx,y+h,z+dz);height.push(h)
  color.push(rgb[0]*tone*light,rgb[1]*tone*light,rgb[2]*tone*light)
  return i
 }
 // Tilt the planes so branches read from above and from the side.
 function spray(cx,cz,h,radius,a,slope,light){
  const dx=Math.cos(a),dz=Math.sin(a),r=radius
  const start=height.length
  cards.push(start)
  for(const [i,j] of [[-1,-1],[-1,1],[1,-1],[1,1]]){
   const b=j*r*Math.cos(slope)
   point(cx-dz*i*r+dx*b,cz+dx*i*r+dz*b,h+j*r*Math.sin(slope),light*(j>0?1.15:.69))
  }
  indices.push(start,start+1,start+2,start+2,start+1,start+3)
 }
 if(pine){
  // Overlapping whorls, with alternating projecting branch tips.
  for(let k=0;k<4;k++){
   const h=top-k*top*.157,span=r*(.31+.143*k)
   const apex=point(0,0,h,1.25-.13*k)
   const base=point(0,0,h-top*.28,.27)
   for(let j=0;j<10;j++){
    const a=spin+j*tau/10+k*.49,rad=span*(j%2 ? .57 : .93+rand()*.19)
    const u=point(Math.cos(a)*rad,Math.sin(a)*rad,h-top*(.19+rand()*.06+(j%2?0:.034)),.54+rand()*.38)
    const v=apex+2+(j+1)%10
    indices.push(apex,v,u,base,u,v)
   }
  }
  for(let k=0;k<14;k++){
   const a=spin+k*2.4,t=(k+.5)/14,d=r*(.2+.53*t)
   spray(Math.cos(a)*d,Math.sin(a)*d,top*(.89-.59*t),r*(.17+.22*t),a,-.6,.9)
  }
  return
 }
 function lobe(cx,cz,h,span,light){
  const tip=point(cx+(rand()-.5)*span*.5,cz+(rand()-.5)*span*.5,h,light*1.26)
  const base=point(cx,cz,Math.max(.9,h-span*1.95),light*.26)
  const phase=rand()*tau
  for(let j=0;j<7;j++){
   const a=phase+j*tau/7,b=a+.41,rad=span*(.56+rand()*.42),lower=span*(.60+rand()*.45)
   const u=point(cx+rad*Math.cos(a),cz+rad*Math.sin(a),h-span*(.19+rand()*.51),light*(.81+rand()*.32))
   point(cx+lower*Math.cos(b),cz+lower*Math.sin(b),h-span*(.91+rand()*.58),light*(.38+rand()*.42))
   const v=tip+2+2*((j+1)%7)
   indices.push(tip,v,u,u,v,u+1,v,v+1,u+1,base,u+1,v+1)
  }
  for(let j=0;j<18;j++){
   const a=phase+j*2.4,rad=span*(.42+rand()*.49)
   spray(cx+Math.cos(a)*rad,cz+Math.sin(a)*rad,h-span*(.04+rand()*.48),
         span*(.22+rand()*.21),a+rand()-.5,-.05-rand()*1.32,light*(.79+rand()*.46))
  }
 }
 lobe(0,0,top,r*.75,1)
 const n=rand()<.3?2:3
 for(let j=0;j<n;j++){
  const a=spin+j*tau/n+rand()*.52,d=r*(.56+rand()*.31)*w
  lobe(Math.cos(a)*d,Math.sin(a)*d,top-r*(.05+rand()*.57),r*(.39+rand()*.31),.73+rand()*.39)
 }
}
