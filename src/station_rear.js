// Surveyed back runs >=40 m, including short adjoining pieces of the same
// verge. Key by the first baked outline vertex (cm), not route-local deck
// number. This keeps the three shared services consistent. Unrecognised
// shapes retain their old treatment until their edges can be checked.
// The second list marks fenced lengths. A depot, forecourt, garage,
// accessible path or tower at the back needs an open edge instead.
const runs=new Map([
  [-1664511,[-986572,[12,15,18,19],[12,15,18,19]]],              // Port Credit 3, not island 1/2
  [-3467164,[-3381430,[4,5],[4,5]]],               // Burlington 1, clear of A and B
  [-3921938,[-4195416,[10,11,12],[10,12]]],              // West Harbour 1, Niagara
  [-3921982,[-4195402,[12,13,14],[12,14]]],              // West Harbour 1, terminating service
  [-3041961,[-4479729,[1],[1]]],                 // Confederation
  [2554132,[-5950518,[12]]],                     // Niagara depot
  [2542057,[-5950469,[8,9],[9]]],                // Niagara western extension
  [992644,[-5517282,[2],[2]]],                       // St. Catharines depot
  [-3091913,[470978,[7,8,29,30]]],               // Brampton north
  [-3074303,[474575,[4,12,14,16,19]]],           // Brampton south
  [-6965935,[-1095061,[2,3,4,5]]],               // Guelph south
  [-3929717,[-1349877,[2,3]]],                   // Milton
  [636331,[2000762,[3],[3]]],                    // Milliken east. West faces the rail reserve.
  [957637,[2653977,[1,2]]],                      // Markham depot
  [952182,[2639457,[1]]],                        // Markham west
  [727810,[2542127,[17]]],                       // Centennial garage
  [948601,[2818119,[0,26]]],                     // Mount Joy
  [1164180,[3856260,[8]]],                       // Old Elm
  [-1022349,[2408497,[3]]],                      // Maple
  [-787811,[1231613,[2]]],                       // Downsview Park
  [-1976116,[7842516,[2]]],                      // Barrie South
  [-634736,[4614607,[49,50,51,52]]],             // Newmarket
  [-2485602,[8101704,[4,5,6]]],                  // Allandale Waterfront
  [-595701,[4795305,[2,3]]]                      // East Gwillimbury
])
export function rearRuns(pf){
  const q=pf.rec[4],row=runs.get(q[0])
  return row&&row[0]===q[1]?row:null
}
export function rearRailClear(name,pf,u){
  const f=(u-pf.a0)/(pf.a1-pf.a0)
  // Keep the covered access points and their landings open. The
  // Confederation tunnel is near mid-platform between two grass verges.
  if(pf.used.some(([a,,h])=>Math.abs(u-a)<h+4))return false
  if(name==='Port Credit')return f<.12||f>.58&&f<.76
  if(name==='St. Catharines')return f<.17||f>.84
  if(name==='West Harbour')return f>.12&&f<.23||f>.78&&f<.87
  if(name==='Milliken')return f<.11||f>.87
  if(name==='Confederation')return f<.45||f>.60
  if(name==='Burlington')return f<.43||f>.95
  return true
}
