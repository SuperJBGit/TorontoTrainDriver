import{toUV}from'./union_common.js';
import{SHED,ATR}from'./union_shed.js';
// Ease into the low chase view outside the two shed rectangles. Keep
// the full height restriction wherever the camera or its target is inside.
function shedDistance(p){
  const [u,v]=toUV(p.x,-p.z);
  const gap=(a,b,h)=>Math.hypot(Math.max(0,a-u,u-b),Math.max(0,SHED.v0-v,v-h));
  return Math.min(gap(SHED.u0,ATR.u1,SHED.vW),gap(ATR.u1,SHED.u1,SHED.vE));
}
let boom=1;const eye={x:0,y:0,z:0},side={x:0,y:0,z:0};
// Shorten the boom before the camera passes through a building or a landmark. cut: a new view, so no easing.
export function clearView(c,p,R,W,dt,cut){
  const t=Math.min(1,Math.min(shedDistance(p),shedDistance(c))/36);
  const roof=1-t*t*(3-2*t);
  c.y-=roof*Math.max(0,c.y-p.y-3.9);
  const dx=c.x-p.x,dz=c.z-p.z,d=Math.hypot(dx,dz);
  if(d<1)return;
  let scale=1;
  for(const [site,r,top] of [[R.cn,37,340],[R.dome,106,80]]){
    if(!site)continue;
    const x=site[0]-p.x,z=-site[1]-p.z;
    const along=(x*dx+z*dz)/d,off=Math.abs(x*dz-z*dx)/d;
    if(along<=0||off>=r+12||along>d+r+12)continue;
    const near=Math.max(4,along-Math.sqrt(Math.max(0,(r+6)**2-off**2)));
    const fade=Math.min(1,(r+12-off)/12,Math.max(0,(site[2]+top+10-p.y-(c.y-p.y)*near/d)/10));
    scale=Math.min(scale,1-fade*Math.max(0,1-near/d));
  }
  eye.x=p.x;eye.y=p.y+2.2;eye.z=p.z;
  let wall=1;
  if(W?.clearTo)for(const k of [0,-6,6]){ // and room to either side of the camera
    side.x=c.x-dz/d*k;side.y=c.y;side.z=c.z+dx/d*k;wall=Math.min(wall,W.clearTo(eye,side));
  }
  if(roof)scale=Math.min(scale,1-roof*Math.max(0,1-12/d)); // the next track's train is not far
  if(wall<1)scale=Math.min(scale,Math.max(Math.min(1,7/d),wall-2.5/d));
  boom=cut?scale:boom+(scale-boom)*(1-Math.exp(-dt*(scale<boom?14:1.6)));
  scale=boom;
  c.x=p.x+dx*scale;c.z=p.z+dz*scale;c.y=p.y+2.2+(c.y-p.y-2.2)*scale;
}
