// canvas helpers for the livery atlases; everything is drawn in metres
import{canvasTex}from'./util.js';import{AW,AH,SH,VT,FW}from'./train_parts.js';
export const quad=(g,X,Y,z0,z1,y0,y1,c)=>{g.fillStyle=c;const a=X(z0),b=X(z1);g.fillRect(Math.min(a,b),Y(y1),Math.abs(b-a),Y(y0)-Y(y1))};
export const win=(g,X,Y,z0,z1,y0,y1,c,r=7)=>{g.fillStyle=c;const a=X(z0),b=X(z1);g.beginPath();g.roundRect(Math.min(a,b),Y(y1),Math.abs(b-a),Y(y0)-Y(y1),r);g.fill()};
export const poly=(g,X,Y,p,c)=>{g.fillStyle=c;g.beginPath();for(const[z,y]of p)g.lineTo(X(z),Y(y));g.closePath();g.fill()};
export const line=(g,X,Y,z0,y0,z1,y1,c='rgba(0,0,0,.28)',w=1.5)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(X(z0),Y(y0));g.lineTo(X(z1),Y(y1));g.stroke()};
export function word(g,X,Y,t,z,y,px,c){g.fillStyle=c;g.font=`bold ${px}px Arial`;g.textAlign='center';g.fillText(t,X(z),Y(y))}
/** side(g,X,Y,right) is drawn once per side so lettering reads the right way; face(g,X,Y) has x in metres across the end. em draws what glows at night */
export function atlas(len,side,face,em){const k=em?.5:1,t=canvasTex(AW*k,AH*k,g=>{g.scale(k,k);g.fillStyle=em?'#000':'#fff';g.fillRect(0,0,AW,AH);
  for(const r of[0,1]){g.save();g.beginPath();g.rect(0,r*SH,AW,SH);g.clip();side(g,z=>(r?.5*len-z:z+.5*len)*AW/len,y=>(r+1)*SH-y/VT*SH,r);g.restore()}
  g.save();g.beginPath();g.rect(0,2*SH,384,320);g.clip();face(g,x=>(x/FW+.5)*384,y=>2*SH+320*(1-(y-.4)/4.6));g.restore()});t.anisotropy=8;return t}
/** where a sign is on the picture: side signs [z,y0,y1,width] on both sides, and one on the end face. For signPaint */
export const signBoxes=(len,sides,end)=>{const b=[],v=y=>1-y/AH;for(const[z,y0,y1,w]of sides)for(const r of[0,1])b.push([((r?.5*len-z:z+.5*len)-w/2)/len,v((r+1)*SH-y0/VT*SH),w/len,(y1-y0)/VT*SH/AH]);
  if(end){const[y0,y1,w]=end,p=y=>v(2*SH+320*(1-(y-.4)/4.6));b.push([(.5-w/2/FW)*384/AW,p(y0),w/FW*384/AW,p(y1)-p(y0)])}return b};
export const rows=(n,z,step,w,y0,y1,x={})=>Array.from({length:n},(_,i)=>({z0:z+i*step,z1:z+i*step+w,y0,y1,...x}));
