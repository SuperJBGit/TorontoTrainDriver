// Same local axes as union_common.js: along the tracks towards Bay,
// across towards Front Street. Margins outside the deck survey are estimates.
const C=.95575,S=.29417
// Along, south edge of paved apron, north edge. Follow the platform
// ends rather than filling the surrounding block or the Bremner lawns.
const sections=[
 [-235,23,39],[-210,-8,41],[-170,-71,50],[-125,-78,53],
 [-68,-80,53],[124,-80,53],[195,-74,51],[245,-59,25],[280,-51,2]
]
export function unionTile(i,j){return (i===0||i===-1)&&(j===0||j===-1)}
export function onUnionFloor(e,n){
 const u=e*C+n*S,v=n*C-e*S
 if(u<sections[0][0]||u>280||v< -80||v>53)return false
 for(let k=1;k<sections.length;k++){
   const [x,l,h]=sections[k]
   if(u>x)continue
   const [p,a,b]=sections[k-1],t=(u-p)/(x-p)
   return v>=a+(l-a)*t&&v<=b+(h-b)*t
 }
 return false
}
// Paint on the existing terrain atlas. Road markings and actual ballast
// strokes still win. Use station coordinates through the four tile seams.
export function paintUnion(g,size,i,j){
 const k=size/500
 function point(u,v){g.lineTo((u*C-v*S-500*i)*k,size-(u*S+v*C-500*j)*k)}
 function apron(inset,color){
   g.beginPath()
   for(const [u,l] of sections)point(u,l+inset)
   for(let n=sections.length-1;n>=0;n--)point(sections[n][0],sections[n][2]-inset)
   g.closePath();g.fillStyle=color;g.fill()
 }
 apron(0,'#8d8e8c')
 apron(12,'#78736a')
}
