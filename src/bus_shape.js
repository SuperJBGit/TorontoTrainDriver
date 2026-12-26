// A 12 m low-floor Toronto bus (Nova LFS) in the TTC's colours, after photographs of 8530, 8531 and 8738.
// +X forward, +Z the kerb side with the doors. Heights and pillars are read off the photographs, so good to about 5 cm.
import {MB} from './util.js'
export const RED=[.47,.012,.024],WHITE=[.8,.81,.8],BLACK=[.02,.023,.028],PANE=26.4/255   // colours are kept in 256 steps; a red of 26 marks glass that is lit from inside at night
const tyre=[.014,.015,.018],steel=[.33,.35,.37],hub=[.2,.012,.018],lamp=[1,.97,.74],tail=[.77,.026,.02],amber=[1,.42,.03],rack=[.68,.69,.68]
const low=[PANE,.12,.15],high=[PANE,.2,.25],shade=[.035,.04,.052]
export const HALF=5.9,WIDE=1.2,AXLES=[3.05,-3.05],DOORS=[[4.62,1.12],[-.62,1.2]]     // centre and width of the doors
const FLOOR=.3,SKIRT=.76,BAND=1.2,HEAD=2.6,LINE=2.72,EAVE=2.96,R=.48,ARCH=.58
export function busShape(){
 const m=new MB();let seat=0
 /** a face given counterclockwise as seen from the kerb side; s=-1 puts its mirror image on the other side */
 const side=(s,a,b,c,d,col)=>s>0?m.quad(a,b,c,d,col):m.quad(b,a,d,c,col)
 const flat=(s,x0,x1,y0,y1,z,col)=>side(s,[x0,y0,s*z],[x1,y0,s*z],[x1,y1,s*z],[x0,y1,s*z],col)
 /** the sky in the top edge of the pane just made */
 const sky=()=>{for(let i=m.c.length-6;i<m.c.length;i+=3)for(let k=0;k<3;k++)m.c[i+k]=high[k]}
 function glass(s,x0,x1,y0,y1,z){
  flat(s,x0,x1,y0,y1,z,low)
  sky()
 }
 const nose=[[5.42,WIDE,0],[5.74,1.07,.6],[5.9,.78,1]],      // x, z and how much of the windscreen's slope
  tailX=-HALF
 m.quad([tailX,FLOOR,WIDE-.03],[tailX,FLOOR,-WIDE+.03],[5.5,FLOOR,-WIDE+.03],[5.5,FLOOR,WIDE-.03],BLACK)
 for(const s of [1,-1]){
  // ---- the skirt, cut round the wheels
  let at=[tailX,FLOOR]
  const sill=(x,y)=>{
   const [a,b]=at,p=Math.max(b,SKIRT),q=Math.max(y,SKIRT)
   if(x-a>1e-4){
    if(b<SKIRT||y<SKIRT)side(s,[a,b,s*WIDE],[x,y,s*WIDE],[x,q,s*WIDE],[a,p,s*WIDE],RED)
    side(s,[a,p,s*WIDE],[x,q,s*WIDE],[x,BAND,s*WIDE],[a,BAND,s*WIDE],WHITE)
   }
   at=[x,y]
  }
  for(const x of [...AXLES].reverse()){
   const N=14,ring=(r,i,z)=>[x+Math.cos(i*2*Math.PI/N)*r,R+Math.sin(i*2*Math.PI/N)*r,s*z]
   const foot=Math.sqrt(ARCH**2-(R-FLOOR)**2);sill(x-foot,FLOOR)
   const steps=[];for(let i=7;i>=0;i--)steps.push(ring(ARCH,i,WIDE))
   for(const p of steps)sill(p[0],p[1])
   sill(x+foot,FLOOR)
   for(let i=0;i<7;i++){
    side(-s,ring(ARCH,i+1,WIDE),ring(ARCH,i,WIDE),ring(ARCH,i,WIDE-.34),ring(ARCH,i+1,WIDE-.34),BLACK)   // the lining, seen from below
    side(s,ring(ARCH,i,WIDE+.004),ring(ARCH+.05,i,WIDE+.004),ring(ARCH+.05,i+1,WIDE+.004),ring(ARCH,i+1,WIDE+.004),BLACK)
   }
   flat(s,x-ARCH,x+ARCH,.1,R+ARCH,WIDE-.34,BLACK)
   for(let i=0;i<N;i++){
    side(s,ring(R,i,WIDE-.05),ring(R,i+1,WIDE-.05),ring(.29,i+1,WIDE-.04),ring(.29,i,WIDE-.04),tyre)
    side(s,ring(R,i,WIDE-.05),ring(R,i,WIDE-.33),ring(R,i+1,WIDE-.33),ring(R,i+1,WIDE-.05),tyre)
    const mid=[x,R,s*(WIDE-(x>0?.03:.14))]       // the front hub stands out, the back one is dished
    side(s,ring(.29,i,WIDE-.04),ring(.29,i+1,WIDE-.04),mid,mid,hub)
   }
   flat(s,x-.09,x+.09,R-.09,R+.09,WIDE-(x>0?.02:.12),steel)
  }
  sill(nose[0][0],FLOOR)
  // ---- the window band and what is above it
  flat(s,tailX,nose[0][0],BAND,HEAD,WIDE,BLACK)
  flat(s,tailX,nose[0][0],HEAD,LINE,WIDE,WHITE)
  side(s,[tailX,LINE,s*WIDE],[nose[0][0],LINE,s*WIDE],[nose[0][0],EAVE,s*(WIDE-.07)],[tailX,EAVE,s*(WIDE-.07)],RED)
  const z=WIDE+.008
  // seat backs against the glass, and a rider in some of the windows
  const pane=(a,b,y=1.32)=>{
   glass(s,a,b,y,2.06,z);glass(s,a,b,2.11,2.5,z)
   for(let x=a+.12;x<b-.4;x+=.62)flat(s,x,x+.42,y,y+.2,z+.007,shade)
   if([1,0,1,1,0,1,0][seat++%7]){const x=a+.3;flat(s,x-.13,x+.23,y,y+.3,z+.008,shade);side(s,[x-.03,y+.32,s*(z+.008)],[x+.13,y+.32,s*(z+.008)],[x+.15,y+.52,s*(z+.008)],[x-.05,y+.52,s*(z+.008)],shade)}
  }
  if(s>0)for(const [a,b] of [[-4.95,-3.92],[-3.82,-2.72],[-2.62,-1.35],[.12,1.32],[1.42,2.62],[2.72,3.92]])pane(a,b,a<-3.9?1.5:1.32)
  else for(const [a,b] of [[-4.95,-3.92],[-3.82,-2.6],[-2.5,-1.28],[-1.18,.04],[.14,1.36],[1.46,2.68],[2.78,4.3]])pane(a,b,a<-3.9?1.5:1.32)
  if(s<0)glass(s,4.5,5.2,1.32,2.42,z)
  else for(const [x,w] of DOORS){
   flat(s,x-w/2-.05,x+w/2+.05,FLOOR+.03,2.56,WIDE+.006,BLACK)
   for(const k of [-1,1]){const c=x+k*w/4;glass(s,c-w/4+.055,c+w/4-.055,.52,2.44,WIDE+.012)}
   flat(s,x-w/2,x+w/2,FLOOR+.03,FLOOR+.075,WIDE+.012,[.75,.6,.05])
  }
  // seams, louvres and marker lamps
  for(const x of [-4.6,-1.6,1.75])if(s<0||x!==-1.6)flat(s,x-.008,x+.008,FLOOR+.03,BAND,z,[.14,.05,.055])
  flat(s,-2.3,2.35,SKIRT-.012,SKIRT+.006,z,[.2,.03,.04])
  for(let i=0;i<5;i++)flat(s,-5.7,-5.2,1.62+i*.13,1.68+i*.13,z,[.07,.075,.08])
  for(const x of [-5.6,0,5.2])flat(s,x-.06,x+.06,LINE+.03,LINE+.075,WIDE+.005,[.95,.36,.03])
  // ---- the rounded front corner: bumper, skirt, band, glass, sign and roof edge
  const rake=y=>y<BAND?0:(y-BAND)*.13
  const at3=([x,w,k=1],y)=>[x-rake(y)*k,y,s*(w-Math.max(0,y-LINE)*.07/(EAVE-LINE))]
  const strip=(p,q,y0,y1,col)=>side(s,at3(p,y0),at3(q,y0),at3(q,y1),at3(p,y1),col)
  for(let i=0;i<2;i++){
   const p=nose[i],q=nose[i+1],bump=v=>[v[0]+.05,v[1]+.02,v[2]]
   side(s,at3(bump(p),.28),at3(bump(q),.28),at3(bump(q),.66),at3(bump(p),.66),BLACK)
   side(s,at3(bump(p),.66),at3(bump(q),.66),at3(q,.68),at3(p,.68),BLACK)
   strip(p,q,.66,.82,RED);strip(p,q,.82,BAND,WHITE)
   if(i){strip(p,q,BAND,BAND+.06,BLACK);strip(p,q,2.26,LINE,BLACK)}else strip(p,q,BAND,LINE,BLACK);strip(p,q,LINE,EAVE,RED)
  }
  // windscreen half, up to the middle
  const mid=[HALF,0],w=nose[2],f=(y0,y1,z0,z1,col,out=.004)=>{const X=y=>HALF-rake(y)+out;side(s,[X(y0),y0,s*z1],[X(y0),y0,s*z0],[X(y1),y1,s*z0],[X(y1),y1,s*z1],col)}
  strip(w,mid,.68,.82,RED);strip(w,mid,.82,BAND,WHITE);strip(w,mid,BAND,LINE,BLACK);strip(w,mid,LINE,EAVE,RED)
  side(s,[HALF+.05,.28,s*.8],[HALF+.05,.28,0],[HALF+.05,.66,0],[HALF+.05,.66,s*.8],BLACK)
  side(s,[HALF+.05,.66,s*.8],[HALF+.05,.66,0],[HALF,.68,0],[HALF,.68,s*.78],BLACK)
  f(BAND+.06,2.26,0,.76,low);sky()
  const a=nose[1],b=nose[2]
  side(s,at3(a,BAND+.06),at3(b,BAND+.06),at3(b,2.26),at3(a,2.26),low);sky()
  f(.9,1.06,.56,.74,lamp,.02);f(1.09,1.15,.6,.7,amber,.02)
  m.box(5.72,2.02,s*1.36,.12,.42,.2,BLACK);m.box(5.72,2.26,s*1.24,.05,.05,.3,BLACK)       // mirrors
  // back
  const e=(y0,y1,z0,z1,col,out=0)=>side(s,[tailX-out,y0,s*z0],[tailX-out,y0,s*z1],[tailX-out,y1,s*z1],[tailX-out,y1,s*z0],col)
  e(FLOOR,.62,0,WIDE,BLACK);e(.62,EAVE-.07,0,WIDE,RED);e(EAVE-.07,EAVE,0,WIDE-.07,RED)
  e(.95,1.75,0,.8,BLACK,.01);e(2.05,2.5,0,.75,BLACK,.01)
  e(1.02,1.3,.9,1.08,tail,.02);e(1.36,1.5,.9,1.08,tail,.02);e(1.56,1.7,.9,1.08,amber,.02)
 }
 // the sign, as blocks of light: no real route or place, as the same bus runs on both avenues
 const X=y=>HALF-(y-BAND)*.13+.012,dot=(z,y,w,h)=>m.quad([X(y),y,z+w],[X(y),y,z],[X(y+h),y+h,z],[X(y+h),y+h,z+w],amber)
 for(const z of [.54,.42,.3])dot(z,2.385,.075,.215)
 for(const [y,h,row] of [[2.51,.09,[.17,.09,.01,-.09,-.17,-.25,-.33,-.45,-.53]],[2.38,.075,[.17,.1,.03,-.08,-.15,-.22,-.29,-.36,-.47,-.54]]])for(const z of row)dot(z-.06,y,.05,h)
 // roof, units, bicycle rack
 m.quad([tailX,EAVE,WIDE-.07],[5.42,EAVE,WIDE-.07],[5.42,EAVE,-WIDE+.07],[tailX,EAVE,-WIDE+.07],WHITE)
 m.quad([5.42,EAVE,WIDE-.07],[HALF-.23,EAVE,.7],[HALF-.23,EAVE,-.7],[5.42,EAVE,-WIDE+.07],WHITE)
 m.box(1.1,3.05,0,4.1,.2,1.7,WHITE);m.box(-1.9,3.02,0,1.7,.13,1.5,WHITE)
 m.box(-4.75,3.09,0,2.2,.27,2.1,RED);m.box(-3.1,3.05,0,1.1,.18,1.9,WHITE)
 for(const y of [.8,1.2])m.box(6.05,y,0,.05,.045,1.5,rack)
 for(const z of [-.3,.3])m.box(6.05,1,z,.045,.42,.045,rack)
 return m.geo()
}
/** the same bus far away: the bands, windows and lamps only */
export function busFar(){
 const m=new MB(),box=m.box.bind(m),L=2*HALF,w=2*WIDE
 box(0,(FLOOR+SKIRT)/2,0,L,SKIRT-FLOOR,w,RED,0,true);box(0,(SKIRT+BAND)/2,0,L,BAND-SKIRT,w,WHITE)
 box(0,(BAND+HEAD)/2,0,L,HEAD-BAND,w,BLACK);box(0,(HEAD+LINE)/2,0,L,LINE-HEAD,w,WHITE);box(0,(LINE+EAVE)/2,0,L,EAVE-LINE,w-.08,RED)
 box(1.1,3.05,0,4.1,.2,1.7,WHITE);box(-4.75,3.09,0,2.2,.27,2.1,RED)
 for(const s of [-1,1]){
  for(const x of AXLES)box(x,R,s*(WIDE-.1),2*R,2*R,.24,tyre)
  for(let n=0;n<7;n++)box(-4.3+n*1.3,1.9,s*(WIDE-.01),1.14,1.14,.04,low)
  box(HALF,.98,s*.65,.04,.16,.2,lamp);box(-HALF,1.25,s*.99,.04,.42,.18,tail)
 }
 for(const [x,wd] of DOORS)box(x,1.45,WIDE,wd,2.1,.05,BLACK)
 box(HALF,1.72,0,.03,.98,1.9,low);box(HALF,2.47,.38,.05,.2,.3,amber);box(HALF,2.47,-.22,.05,.2,.7,amber);box(-HALF,.45,0,.02,.3,w-.1,BLACK)
 return m.geo()
}
