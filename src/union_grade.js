// Shared rail datum along the Union shed, including the UP high platform.
// u is station chainage in metres eastwards in the union_common.js frame.
// Knots [u, rail elevation, longitudinal slope] fit the in-game approach
// medians. tools/union_grade.py also reads this table after route export.
const knots=[[-330,5.05,-.005],[-240,4.57,-.004],[-150,4.27,-.0017],[-60,4.28,.0005],[0,4.32,0],[100,4.21,-.0024],[200,3.78,-.006],[300,3.05,-.007],[410,2.42,-.003],[480,2.31,0]]
export const unionU=(east,north)=>east*.95575+north*.29417
export function unionHeight(u){
  if(u<knots[0][0])return knots[0][1]+knots[0][2]*(u-knots[0][0])
  let i=1
  while(i<knots.length&&u>knots[i][0])i++
  if(i===knots.length)return knots.at(-1)[1]
  const [a,y,g]=knots[i-1],[b,z,h]=knots[i],t=(u-a)/(b-a)
  return y+(z-y)*t*t*(3-2*t)+(b-a)*t*(1-t)*((1-t)*g-t*h)
}
