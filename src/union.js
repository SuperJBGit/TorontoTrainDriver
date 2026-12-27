import {ttcOutline} from './kipling_hall.js'
// Union Station: train shed, glass atrium and the headhouse on Front Street (see union_shed.js, union_head.js)
import{kiplingGone}from'./kipling_terminal.js';import{innesGone}from'./innes_bridge.js';import{hallGone}from'./union_west.js';import * as THREE from 'three';import{toUV,S,C}from'./union_common.js';import{headhouse}from'./union_head.js';import{trainShed,SHED,ATR}from'./union_shed.js';import{housed}from'./station_house_data.js';
/** the station's OSM outline (way 14744491) in shed coordinates, u along the tracks and v across */
const OUT=[[-62,89],[-63,49],[-97,49],[-97,53],[-123,53],[-124,-58],[118,-58],[118,-45],[232,-45],[232,20],[205,32],[165,32],[165,64],[167,86],[152,86],[152,97],[97,97],[94,90],[15,91],[10,99],[-48,100],[-48,89]];
const within=(u,v)=>{let c=false;for(let i=0,j=OUT.length-1;i<OUT.length;j=i++){const a=OUT[i],b=OUT[j];if((a[1]>v)!==(b[1]>v)&&u<(b[0]-a[0])*(v-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
/** true for baked building shapes that the model here replaces; t = tile, b = its baked building record */
export const skipBuilding=(t,b)=>{const[,h,,q]=b;if(h>400)return false;if(ttcOutline(t,b))return true;let e=0,n=0;for(let i=0;i<q.length;i+=2){e+=q[i];n+=q[i+1]}
  const E=t.i*500+e/(q.length/2)/10,N=t.j*500+n/(q.length/2)/10,[u,v]=toUV(E,N);return within(u,v)||housed(E,N)||kiplingGone(E,N)||innesGone(E,N)||hallGone(E,N)};
/** is this point (three.js x,z) under the shed or atrium roof? */
export const underShed=(x,z)=>{const[u,v]=toUV(x,-z);return u>SHED.u0&&u<SHED.u1&&v>SHED.v0&&v<(u<ATR.u1?SHED.vW:SHED.vE)};
export class Union{
  constructor(root,R,W){Object.assign(this,{root,R,W,done:false,v:0,set:[]});this.g=new THREE.Group();this.g.rotation.y=Math.atan2(S,C);root.add(this.g);this.set.push(headhouse(this.g));this.freeze()}
  freeze(){this.g.traverse(o=>{o.updateMatrix();o.matrixAutoUpdate=false});this.g.updateMatrixWorld(true)}
  /** under the shed or atrium roof: no rain, no snow */
  covers(p){const[u,v]=toUV(p.x,-p.z);return p.y<19&&u>SHED.u0&&u<SHED.u1&&v>SHED.v0&&v<(u<ATR.u1?SHED.vW:SHED.vE)}
  night(v){this.v=v;for(const f of this.set)f(v)}
  /** The shed is laid out around the tracks, so it waits for the four tiles around Union. From far away it is built in slices of a few
      milliseconds between pictures and shown when complete; close by (a start or a jump to Union) all at once. */
  update(cam){
    const p=cam.position;
    this.g.userData.york.visible=!(p.y>3.7&&p.y<9&&underShed(p.x,p.z));
    if(this.done)return;const d=cam.position.length();if(d>1600)return;
    if(!this.job){const need=[...this.W.tiles.values()].filter(t=>t.i>=-1&&t.i<=0&&t.j>=-1&&t.j<=0);if(need.length<4||need.some(t=>t.state<2))return;
      this.part=new THREE.Group();this.part.visible=false;this.g.add(this.part);this.job=trainShed(this.part,this.R,this.W)}
    if(d<700)this.work(1e9);else this.timer??=setInterval(()=>this.root.parent?this.work(4):clearInterval(this.timer),24)}
  work(ms){if(this.done)return;const end=performance.now()+ms;let r;do r=this.job.next();while(!r.done&&performance.now()<end);if(!r.done)return;
    clearInterval(this.timer);this.done=true;this.part.visible=true;this.set.push(r.value);this.night(this.v);this.freeze()}
}
