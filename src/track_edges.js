import {ownsSpan} from './corridor_tile.js'

// The same packed chord can appear in adjoining tiles, in either direction.
// Only mounted track counts. A pending worker, a route footprint or a loaded
// terrain tile is no guarantee that its neighbour can take over the sleepers.
function key(t,a,b){
  const end=p=>[50000*t.i+Math.round(100*p.x),50000*t.j-Math.round(100*p.z),Math.round(100*p.y)].join(':')
  const u=end(a),v=end(b)
  return u<v?u+'/'+v:v+'/'+u
}
function priority(a,b){
  return a.copy-b.copy||a.t.i-b.t.i||a.t.j-b.t.j||a.ri-b.ri||a.m-b.m
}

// Hide only the duplicate index ranges. Keep the worker's original vertices,
// cut boundaries and draw order, and the original indices for instant eviction
// fallback. Repack only on ownership changes, never on a camera tick.
function refresh(t){
  for(const [g,k] of [[t.edgeBed,2],[t.edgeRail,4]]){
    const index=g.index,src=g.userData.fullIndices??=index.array.slice()
    let pos=0,next=0
    for(const e of t.trackEdges)if(e.hidden){
      index.array.set(src.subarray(next,e.range[k]),pos)
      pos+=e.range[k]-next
      next=e.range[k+1]
    }
    index.array.set(src.subarray(next),pos)
    g.setDrawRange(0,pos+src.length-next)
    index.needsUpdate=true
  }
}
export function updateTrackEdges(world,t,G){
  const rows=world.trackEnds??=new Map(), touched=new Set(),dirty=new Set()
  for(const e of t.trackEdges||[]){
    rows.get(e.key).delete(e)
    touched.add(e.key)
    e.run.hiddenSpans?.delete(e.m)
  }
  t.trackEdges=[]
  t.edgeBed=G?.bed
  t.edgeRail=G?.rail
  for(const range of G?.bed.userData.trackEdges||[]){
    const [ri,m]=range,run=t.runs[ri],id=key(t,run.q[m-1],run.q[m])
    const e={key:id,ri,m,t,range,run,copy:!ownsSpan(run,m),hidden:false}
    if(!rows.has(id))rows.set(id,new Set())
    rows.get(id).add(e)
    touched.add(id)
    t.trackEdges.push(e)
  }
  for(const id of touched){
    const row=rows.get(id)
    if(!row.size){rows.delete(id);continue}
    let owner
    for(const e of row)if(!owner||priority(e,owner)<0)owner=e
    for(const e of row)if(e.hidden!==(e!==owner)){
      e.hidden=e!==owner
      if(e.hidden)(e.run.hiddenSpans??=new Set()).add(e.m)
      else e.run.hiddenSpans.delete(e.m)
      dirty.add(e.t)
    }
  }
  for(const tile of dirty)refresh(tile)
  if(touched.size)world.tieAt.x=1e9
}
