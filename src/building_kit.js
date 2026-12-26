// Real shapes over what materials.js paints on the walls: balconies, a canopy over a lobby door, a hood over a house's door, chimneys.
// Only on buildings close to a track. The numbers here are the shader's: change them together
const PLAIN=[0,-9,5,0],SNOWY=[0,0,9,0],REACH=60;
const each=(o,a)=>[a,a,a,a];
/** the walls beside a track. d: the tile's data. Returns a test on a wall from a to c, [x,,z] in the tile: near a track and facing it */
export function trackSide(d){const G=new Map(),key=(x,z)=>Math.floor(x/REACH)*4096+Math.floor(z/REACH);   // track points 6 m apart or more, in squares
  for(const k of d.k){let lx=1e9,lz=0;for(let i=0;i<k[1].length;i+=3){const x=k[1][i]/100,z=-k[1][i+1]/100;if((x-lx)**2+(z-lz)**2<36)continue;lx=x;lz=z;const n=key(x,z);G.get(n)?.push(x,z)??G.set(n,[x,z])}}
  if(!G.size)return null;
  return(a,c)=>{const x=(a[0]+c[0])/2,z=(a[1]+c[1])/2,ox=a[1]-c[1],oz=c[0]-a[0],n=key(x,z);
    for(let i=-1;i<2;i++)for(let k=-1;k<2;k++){const T=G.get(n+i*4096+k);if(T)for(let j=0;j<T.length;j+=2){const u=T[j]-x,v=T[j+1]-z;if(u*u+v*v<REACH*REACH&&u*ox+v*oz>0)return true}}return false}}
/** a shelf on a wall, closed underneath: from x0 to x1 along it, y0 to y1 up, out metres deep. W(x,out,y) is a point */
function shelf(m,W,x0,x1,y0,y1,out,col,top){const f=each(0,PLAIN);
  m.quad(W(x0,out,y0),W(x1,out,y0),W(x1,out,y1),W(x0,out,y1),col,f);
  m.quad(W(x0,0,y0),W(x0,out,y0),W(x0,out,y1),W(x0,0,y1),col,f);m.quad(W(x1,out,y0),W(x1,0,y0),W(x1,0,y1),W(x1,out,y1),col,f);
  m.quad(W(x0,0,y0),W(x1,0,y0),W(x1,out,y0),W(x0,out,y0),col.map(v=>v*.72),f);
  if(top!==null)m.quad(W(x0,out,top),W(x1,out,top),W(x1,0,top),W(x0,0,top),col,top===y1?each(0,SNOWY):f)}
// the shader's h2(), in its 32 bits. The last digits can differ from the graphics card's, so awning() is not called close to a limit
const F=Math.fround,fr=v=>F(v-Math.floor(v)),hash=(x,y)=>{x=fr(F(F(x)*F(.1031)));y=fr(F(F(y)*F(.1030)));const d=F(F(x*F(y+F(33.33)))+F(y*F(x+F(33.33))));x=F(x+d);y=F(y+d);return fr(F(F(F(x+y)*x)*F(7.13)))};
const SHOP=[[.30,.03,.025],[.02,.09,.05],[.02,.05,.16],[.025,.025,.025],[.42,.38,.30],[.40,.20,.03],[.03,.13,.15],[.16,.04,.05]];
/** a sloping awning over a shop window, open to the front, seen from below too */
function awning(m,W,x0,x1,col){const f=each(0,PLAIN),o=1.15,lo=2.42,hi=3.02,un=col.map(v=>v*.6);
  m.quad(W(x0,o,lo),W(x1,o,lo),W(x1,.02,hi),W(x0,.02,hi),col,each(0,SNOWY));m.quad(W(x0,o,lo-.2),W(x1,o,lo-.2),W(x1,o,lo),W(x0,o,lo),col,f);
  m.quad(W(x0,.02,hi-.03),W(x1,.02,hi-.03),W(x1,o,lo-.03),W(x0,o,lo-.03),un,f);
  m.quad(W(x0,.02,lo),W(x0,o,lo),W(x0,.02,hi),W(x0,.02,hi),col,f);m.quad(W(x1,o,lo),W(x1,.02,lo),W(x1,.02,hi),W(x1,.02,hi),col,f)}
/** a brick chimney on the ridge of a pitched roof. W(along,across,y), a: along the ridge, y: the ridge's height */
export function chimney(m,W,a,b,y,base,sd,col){const brick=col[0]>col[2]*1.45?col:[.21,.10,.07],w=.32,d=.42,y0=y-.7,y1=y+.95,z=5+sd,t=[[a-w,b+d],[a+w,b+d],[a+w,b-d],[a-w,b-d]];
  for(let i=0;i<4;i++){const p=t[i],q=t[(i+1)%4],l=i&1?2*d:2*w;m.quad(W(p[0],p[1],y0),W(q[0],q[1],y0),W(q[0],q[1],y1),W(p[0],p[1],y1),brick,[[0,y0-base,z,99],[l,y0-base,z,99],[l,y1-base,z,99],[0,y1-base,z,99]])}
  m.quad(W(a-w,b+d,y1),W(a+w,b+d,y1),W(a+w,b-d,y1),W(a-w,b-d,y1),[.2,.19,.18],each(0,SNOWY))}
/** one wall from a to c, l metres, k bays of `bay` metres. H: wall height over base */
export function wallKit(m,a,c,l,{st,sd,col,H,base,mh,k,bay,front,block}){
  if(!k||l<2)return;const ux=(c[0]-a[0])/l,uz=(c[1]-a[1])/l,s=l/(k*bay),W=(x,o,y)=>[a[0]+ux*x*s-uz*o,base+y,a[1]+uz*x*s+ux*o];
  if(st===4&&sd<.62&&H>24){   // a balcony on every second bay of every floor
    const floors=Math.max(1,Math.floor((H-4.65)/2.95+.5)),fy=(H-4.65)/floors,rail=sd<.3?[.27,.33,.35]:col.map(v=>v*1.12),odd=sd>=.31?1:0;
    for(let b=1-odd;b<k;b+=2)for(let i=0;i<floors;i++){const y=4.2+i*fy;if(y<mh+.5)continue;if(y+1.2>H-3)break;shelf(m,W,b*bay+.08,(b+1)*bay-.08,y-.02,y+1.15,1.35,rail,y<16?y+.17:null)}}
  if(mh)return;   // a tower standing on its base has no door
  if(front&&H>3.8&&(st===1||st===3||st===4)){const shop=st<2?sd<.8:st>3?sd>.55:sd>.7,uw=(st===3?4:2)*bay;
    if(shop)for(let i=0;(i+1)*uw<=k*bay+.01;i++){const q=hash(i+block*7,Math.floor(sd*131)),f=q*7%1;if(f>.02&&f<.38)awning(m,W,i*uw+.2,(i+1)*uw-.2,SHOP[Math.min(7,q*13.7%1*8|0)].map(v=>q*3%1<.5?v*.9:v*.45+.3))}
    else if(k*bay>=uw)shelf(m,W,.2,uw-.2,3,3.4,1.9,[.16,.16,.17],3.4)}
  if(front&&st===0&&H>3.1)shelf(m,W,.7,2.55,2.58,2.76,1.2,[.42,.40,.37],2.76)}
