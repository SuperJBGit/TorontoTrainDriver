// The graphics level, 0 Light, 1 Balanced, 2 High: the last one chosen, shared by every line; ?q= goes first.
const KEY='toronto-train-graphics',good=v=>v!==null&&v!==''&&[0,1,2].includes(+v)?+v:null
export function level(){
 let v=good(new URLSearchParams(location.search).get('q'))
 if(v===null)try{v=good(localStorage.getItem(KEY))}catch{}
 return v??1
}
export const keepLevel=v=>{try{localStorage.setItem(KEY,v)}catch{}}
