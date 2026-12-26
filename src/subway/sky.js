// The time of day and the weather chosen for a tram line: 0 midday, 1 evening, 2 night; 0 clear, 1 rain, 2 snow.
const key=id=>'toronto-train-tram-sky-'+id
export const valid=v=>!!v&&[v.tod,v.wx].every(n=>Number.isInteger(n)&&n>=0&&n<3)
export function recall(id){
 let v={tod:0,wx:0}
 try{const d=JSON.parse(localStorage.getItem(key(id)));if(valid(d))v={tod:d.tod,wx:d.wx}}catch{}
 const q=new URLSearchParams(location.search)
 for(const k of ['tod','wx'])if(q.has(k)&&valid({tod:0,wx:0,[k]:Number(q.get(k))}))v[k]=Number(q.get(k))
 return v
}
export function remember(id,v){try{localStorage.setItem(key(id),JSON.stringify(v))}catch{}}
