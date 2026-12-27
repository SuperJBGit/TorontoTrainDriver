// Museum island supports. References: TTC Station Spotlight, October 2026,
// and the July 2026 aisle photograph. The four adjacent designs in the
// centre and the pairs facing the two tracks are visible in the references.
// Positions beside the stairs and the end bays are estimates.
export const MUSEUM_PANEL=0x907168
const bays=[
 [-66,'red'],[-54,'bear'],[-42,'egypt'],[-33,'toltec'],
 [-15,'egypt'],[-5,'bear'],[5,'doric'],[15,'toltec'],
 [33,'egypt'],[42,'bear'],[54,'red'],[66,'doric']
]
export function museumPosts(ds,reverse,x,s,top,quality,box,quad){
 for(const [station,kind] of bays){
  const dz=(reverse?-station:station)-ds
  if(dz< -2||dz>=2)continue
  for(const face of [-1,1])support(kind,x+face*1.28,s+dz,top,face,quality,box,quad)
 }
}
function support(kind,x,z,top,face,tier,box,quad){
 const scale=(top-1.05)/3,detail=tier>0
 const solid=(f,h,r,d,b,w,c,side=c)=>box(x+face*f,1.05+h*scale,z+r,d,b*scale,w,c,side)
 const band=(y,h,w,d,c,side)=>solid(0,y+h/2,0,d,h,w,c,side)
 function drum(offset,a,b,r1,r2,tint,flute=false){
  const count=flute?[16,24,32][tier]:[8,12,16][tier]
  const point=(i,y,r)=>{
   const t=2*Math.PI*i/count,rad=flute&&i%2?r*.895:r
   return [x+rad*Math.cos(t),1.05+scale*y,z+offset+rad*Math.sin(t)]
  }
  for(let i=0;i<count;i++){
   const t=2*Math.PI*(i+.5)/count
   const k=.82+.12*Math.cos(t)+.03*Math.sin(t)+(flute&&i%2?.07:0)
   const c=[16,8,0].reduce((v,j)=>v+(Math.round((tint>>j&255)*k)<<j),0)
   quad(point(i,a,r1),point(i,b,r2),point(i+1,b,r2),point(i+1,a,r1),c)
  }
 }
 const double=kind==='doric',w=double?1.31:.92
 band(0,.105,w,.89,0x756f65,0x514d49)
 band(.105,.25,w-.055,.84,0xc3b7a1,0x938b7d)
 band(.355,.05,w,.89,0xe1d6bd,0xaea28b)
 if(double){
  for(const v of [-.316,.316]){
   drum(v,.405,.55,.305,.248,0xcac0a6)
   drum(v,.55,2.69,.245,.209,0xf5ebd1,true)
   drum(v,2.69,2.79,.21,.23,0xc8bda6)
   drum(v,2.79,2.92,.23,.312,0xf9ecd2)
  }
  band(2.92,.08,w,.68,0xffefd6,0xd9cbae)
  return
 }
 if(kind==='red'){
  drum(0,.405,.62,.385,.302,0xc3ad91)
  drum(0,.62,2.53,.296,.283,0xb63e25)
  for(const h of [.63,2.43])drum(0,h,h+.064,.313,.313,0xd9ac5a)
  band(2.5,.14,.68,.68,0x336360,0x244c51)
  band(2.64,.18,.78,.73,0x943927,0x73261d)
  band(2.82,.18,.94,.86,0x336660,0x264c51)
  for(const d of [-1,1])solid(.39,2.72,d*.26,.13,.24,.13,0xc19a44)
  if(detail)for(let i=-1;i<=1;i++)solid(.446,2.9,i*.27,.04,.08,.13,0xd4ae61)
  return
 }
 // The sculpted supports are modelled in shallow relief on a central pier.
 const bear=kind==='bear',egypt=kind==='egypt'
 const stone=bear?0x58483f:egypt?0x503428:0x49423d
 const shade=bear?0x312721:egypt?0x38251b:0x302925
 const rim=bear?0x796457:egypt?0x78513b:0x696055
 band(.405,2.515,.59,.49,stone,shade)
 band(2.92,.08,.79,.69,rim,shade)
 const relief=(h,w,b,d,c,t=0)=>{
  const a=x+face*(.245+d),l=z+t-face*w/2,r=z+t+face*w/2
  const lo=1.05+(h-b/2)*scale,hi=lo+b*scale
  quad([a,lo,l],[a,hi,l],[a,hi,r],[a,lo,r],c)
  if(b<.09||w<.07)return
  const back=x+face*.244
  quad([back,lo,l],[back,hi,l],[a,hi,l],[a,lo,l],shade)
  quad([a,lo,r],[a,hi,r],[back,hi,r],[back,lo,r],shade)
  if(detail&&b>.22)quad([back,hi,l],[back,hi,r],[a,hi,r],[a,hi,l],rim)
 }
 if(bear){
  relief(2.31,.74,.84,.104,stone)
  relief(2.10,.46,.29,.246,rim)
  relief(2.16,.25,.11,.266,0x30251e)
  relief(1.91,.42,.088,.198,shade)
  relief(1.37,.59,.68,.1,rim)
  for(const d of [-1,1]){
   relief(2.74,.19,.27,.08,stone,d*.245)
   relief(1.35,.173,.56,.175,stone,d*.24)
   relief(.75,.238,.59,.115,rim,d*.17)
  }
 }else{
  relief(2.29,.45,.49,.135,stone)
  relief(2.245,.089,.136,.195,rim)
  relief(2.136,.17,.036,.155,shade)
  relief(1.743,.56,.505,.128,stone)
  relief(1.31,.53,.326,.14,rim)
  for(const d of [-1,1]){
   relief(1.704,.136,.57,.13,rim,d*.307)
   relief(.83,.195,.69,.09,stone,d*.115)
   relief(.482,.207,.14,.18,rim,d*.115)
  }
  if(egypt){
   // Shallow incised marks on each flat side, suggested rather than transcribed.
   if(detail)for(const side of [-1,1])for(let i=0;i<9;i++){
    const y=.63+.24*i
    function cut(a,b,c,d){
     const pt=(f,h)=>[x+face*f,1.05+(y+h)*scale,z+side*.298]
     quad(pt(a,b),pt(c,d),pt(c,d+.023),pt(a,b+.023),0x291c18)
    }
    cut(-.15,0,.15,0)
    cut(-.11,.07,0,i%2?.15:.04)
    cut(0,i%2?.15:.04,.11,.07)
   }
   relief(2.63,.60,.234,.11,rim)
   relief(2.061,.083,.177,.173,shade)
   for(const d of [-1,1])relief(2.254,.10,.63,.135,rim,d*.266)
   if(detail)for(let i=0;i<9;i++)relief(1.193+i*.032,.526,.008,.149,shade)
  }else{
   relief(2.698,.73,.44,.122,stone)
   relief(2.49,.75,.069,.152,rim)
   relief(1.532,.625,.073,.167,shade)
   if(detail)for(let i=-3;i<=3;i++)relief(2.705,.052,.35,.14,rim,i*.094)
  }
 }
 for(const d of [-1,1]){
  const h=bear?2.412:2.348,r=d*(bear?.193:.111)
  relief(h,bear?.20:.136,.066,.155,shade,r)
  if(detail)relief(h,.04,.026,.166,rim,r)
 }
}
