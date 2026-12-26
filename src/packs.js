// The map comes in packs of 4 x 4 tiles. A page may hold only so many files, so the build joins the outer
// packs four to a file (tools/join_packs.mjs), one pack to a line. Each line is read only when it is wanted.
export const joined=(I,J)=>J<=-10||J>=20
export const blockOf=(I,J)=>Math.floor(I/2)+'_'+Math.floor(J/2)
const built=import.meta.env?.PROD
const blocks=new Map()
const lines=(url,opt)=>{
  let b=blocks.get(url)
  if(!b){
    b=fetch(url,opt).then(r=>{if(!r.ok)throw Error(r.status);return r.text()})
      .then(t=>new Map(t.split('\n').filter(Boolean).map(l=>{const k=l.indexOf(' ');return[l.slice(0,k),l.slice(k+1)]})))
    b.catch(()=>blocks.delete(url))
    blocks.set(url,b)
    if(blocks.size>6)blocks.delete(blocks.keys().next().value)
  }
  return b
}
/** One pack's tiles. `folder` ends in a slash. */
export async function loadPack(folder,I,J,opt,whole=built&&/toronto\/$/.test(folder)&&joined(I,J)){
  if(whole){
    const l=(await lines(folder+'b_'+blockOf(I,J)+'.txt',opt)).get(I+'_'+J)
    if(!l)throw Error('404')
    return JSON.parse(l)
  }
  const r=await fetch(folder+'p_'+I+'_'+J+'.json',opt)
  if(!r.ok)throw Error(r.status)
  return r.json()
}
