import {culverts,overlap} from './culvert_data.js'

// Share the same surface geometry for water, damp margins and reeds.
// Keep the region cache, minimap, road keys and original heights intact.
export function surfaceWater(d,i,j,map){
  if(map!=='toronto')return d
  const sites=culverts[i+','+j]
  if(!sites)return d
  const hidden=new Set(),edits=new Map()
  for(const [way,width,pipe,start,end] of sites){
    const hits=d.r.filter(([kind,w,q])=>kind==='v'&&w===width&&q.length===pipe.length&&q.every((v,k)=>v===pipe[k]))
    // Keep original paint for an ambiguous signature after a future rebake.
    if(hits.length!==1)continue
    const buried=hits[0],pending=[]
    for(const [index,trim] of [[0,start],[pipe.length-2,end]]){
      if(!trim)continue
      const [firstX,firstY,u,v,openWidth=width,...rest]=trim
      if(rest.length%2||trim.length<4)return d
      const prefix=[pipe[index],pipe[index+1],firstX,firstY,...rest]
      const [a,b,x,y]=prefix.slice(-4),dx=x-a,dy=y-b
      const f=((u-a)*dx+(v-b)*dy)/(dx*dx+dy*dy)
      // Project along the last confirmed chord to keep the remaining bearing.
      if(!(f>0&&f<1))return d
      const ends=[]
      for(const row of d.r){
        const [kind,w,q]=row
        if(row===buried||kind!=='v'||w!==openWidth||q.length<prefix.length)continue
        if(prefix.every((p,k)=>p===q[k]))ends.push([row,0])
        let reverse=true
        for(let k=0,j=q.length-2;k<prefix.length;k+=2,j-=2){
          if(prefix[k]!==q[j]||prefix[k+1]!==q[j+1]){reverse=false;break}
        }
        if(reverse)ends.push([row,1])
      }
      if(ends.length!==1){pending.length=0;break}
      pending.push([...ends[0],{drop:rest.length,f,x:a+f*dx,y:b+f*dy}])
    }
    if(pending.length!==Number(!!start)+Number(!!end))continue
    if(way===overlap.pipe){
      // Only shorten the duplicate when both source rows still match.
      const match=path=>d.r.filter(([kind,w,q])=>kind==='v'&&w===width&&q.length===path.length&&q.every((v,k)=>v===path[k]))
      const copies=match(overlap.full)
      if(copies.length===1&&match(overlap.inlet).length===1){
        const [x,y]=overlap.outlet
        pending.push([copies[0],0,{drop:0,x,y}])
      }
    }
    hidden.add(buried)
    for(const [row,side,edit] of pending){
      const pair=edits.get(row)??[]
      if(pair[side])return d
      pair[side]=edit
      edits.set(row,pair)
    }
  }
  if(!hidden.size)return d
  const r=[]
  for(const row of d.r){
    if(hidden.has(row))continue
    if(!edits.has(row)){r.push(row);continue}
    const [a,b]=edits.get(row),p=row[2]
    const lo=a?.drop??0,hi=p.length-(b?.drop??0)
    if(hi-lo<4)return d
    const q=p.slice(lo,hi)
    // Two neighbouring pipes can share the same short open reach.
    if(a&&b&&q.length===4&&a.f+b.f>=1-1e-12)return d
    if(a)q.splice(0,2,a.x,a.y)
    if(b)q.splice(-2,2,b.x,b.y)
    const copy=row.slice()
    copy[2]=q
    r.push(copy)
  }
  return {...d,r}
}
