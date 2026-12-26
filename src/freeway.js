import rows from './freeway_data.js'
// The endpoints identify a baked carriageway even where it crosses other
// levels. Never infer a direction from width alone on a two-way road.
const counts=new Map(rows.map(([x,y,u,v,n])=>[[x,y,u,v].join(),n]))
export const freeway=(x,y,u,v)=>counts.get([x,y,u,v].join())||0
// Match the traffic bake. On a wider road keep the surplus in the shoulders.
export const laneWidth=(width,n)=>Math.min(3.6,(width-1)/Math.abs(n))
