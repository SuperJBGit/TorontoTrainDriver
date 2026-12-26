import * as T from 'three'
import {MB} from '../util.js'

// https://transittoronto.ca/subway/5505.shtml (dimensions, photo 13).
// Door centres, lighting and cab details are visual estimates.
export const pitch=22.787
export const bogiePivot=8.2295,halfWheelbase=1.067
export const doors=[-8.04,-2.68,2.68,8.04]
const rgb=n=>new T.Color(n).toArray()
const silver=rgb(0xc4c5c4),bright=rgb(0xe0dfdc),steel=rgb(0x989b9e)
const rubber=rgb(0x202329),glass=rgb(0x34444c),dark=rgb(0x41454a)
const red=rgb(0xbd2632),white=rgb(0xfff4ce),black=rgb(0x111416)
function panel(m,x,y,z,w,h,r,c){
 const point=(i,j)=>{
  const a=(i+j/5)*Math.PI/2
  return [x+(i===0||i===3?1:-1)*(w/2-r)+Math.cos(a)*r,
   y+(i<2?1:-1)*(h/2-r)+Math.sin(a)*r,z]
 }
 for(let i=0;i<4;i++){
  for(let j=0;j<5;j++)m.quad(point(i,j),point(i,j+1),[x,y,z],[x,y,z],c)   // the middle last: the first, second and last corner set the normal
  m.quad(point(i,5),point((i+1)%4,0),[x,y,z],[x,y,z],c)
 }
}
export function body(cab,material,tail=false){
 const m=new MB(),box=(...a)=>m.box(...a)
 box(0,.956,0,3.1,.298,22.32,steel)
 box(0,.643,0,2.55,.38,13.7,dark)
 box(0,3.215,0,3.13,.31,22.28,silver)
 for(const side of [-1,1]){
  // Curved shoulders above vertical aluminium sides.
  const roof=i=>[side*1.565*Math.sin(i*Math.PI/24),3.35+.308*Math.cos(i*Math.PI/24)]
  for(let i=0;i<12;i++){
   const a=roof(i),b=roof(i+1)
   m.quad([...a,-11.14],[...b,-11.14],[...b,11.14],[...a,11.14],i<7?silver:steel)
   for(const z of [-11.14,11.14])m.quad([...a,z],[...b,z],[b[0],3.34,z],[a[0],3.34,z],silver)
  }
  for(let j=0;j<=4;j++){
   const a=j?doors[j-1]+.762:-11.14,b=j<4?doors[j]-.762:11.14
   const z=(a+b)/2,len=b-a
   box(side*1.505,2.09,z,.122,2.02,len,silver)
   const span=len-.44
   box(side*1.568,2.427,z,.015,1.015,span,rubber)
   box(side*1.579,2.427,z,.01,.92,span-.108,glass)
   box(side*1.587,2.72,z,.008,.075,span-.108,rgb(0x586878))
   for(let n=0;n<6;n++)box(side*1.569,1.19+n*.099,z,.016,.033,len,steel)
   box(side*1.565,1.79,z,.022,.077,len,red)
   box(side*1.25,1.46,z,.45,.14,len-.2,red)
   box(side*1.39,1.72,z,.12,.42,len-.2,red)
  }
  box(side*1.564,3.126,0,.02,.034,22.26,bright)
  for(const z of doors)box(side*1.566,3.19,z,.035,.07,.15,white)
 }
 for(const d of [-1,1]){
  const front=cab&&d===1,z=11.14*d
  box(0,2.15,z,3.126,2.36,.064,silver)
  box(0,2.137,11.19*d,.812,2.08,.054,steel)
  box(0,2.137,11.224*d,.735,2.01,.026,bright)
  if(!front)continue
  panel(m,0,2.485,11.24,.461,.905,.094,rubber)
  panel(m,0,2.485,11.246,.397,.84,.075,glass)
  box(-.295,2.033,11.255,.047,.26,.036,dark)
  box(.464,1.93,11.237,.066,1.11,.073,rubber)
  box(0,3.319,11.188,1.023,.311,.055,dark)
  for(const x of [-1,1]){
   panel(m,x*1.003,2.431,11.195,.805,1.012,.123,rubber)
   panel(m,x*1.003,2.431,11.201,.724,.927,.089,glass)
   box(x*.942,2.063,11.224,.485,.024,.02,black)
   box(x*1.131,2.23,11.229,.025,.36,.021,black)
   box(x*1.09,1.568,11.2,.676,.444,.061,steel)
   for(let i=0;i<6;i++)box(x*1.09,1.41+i*.06,11.237,.59,.019,.014,bright)
   for(const [a,c] of [[.799,tail?steel:white],[.996,tail?red:rgb(0x6c2027)],[1.305,tail?steel:white]]){
    const h=a>1?1.153:3.316,r=a>1?.099:.069
    panel(m,x*a,h,11.235,2*r+.046,2*r+.046,r+.023,dark)
    panel(m,x*a,h,11.244,2*r,2*r,r,c)
   }
  }
  for(let j=0;j<4;j++)box(0,.879+j*.052,11.258,1.7,.031,.18,rubber)
  box(0,.571,11.235,.491,.344,.29,dark)
  box(0,.571,11.39,.28,.204,.01,black)
 }
 return new T.Mesh(m.geo(),material)
}
export function panels(x,d,mat,positions=doors){
 const m=new MB()
 for(const z of positions){
  const u=z+d*.381
  m.box(x*1.51,2.081,u,.093,1.95,.756,silver)
  m.box(x*1.562,2.454,u,.018,.916,.536,rubber)
  m.box(x*1.576,2.454,u,.014,.845,.46,glass)
  m.box(x*1.565,2.07,u-d*.357,.022,1.93,.039,rubber)
  m.box(x*1.566,1.79,u,.022,.077,.716,red)
 }
 return new T.Mesh(m.geo(),mat)
}
