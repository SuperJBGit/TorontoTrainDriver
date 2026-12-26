// Line 6: how the street of street.js, the riders and the signals of lights.js fit together. No drawing library, for the tests.
const aspect={red:'stop',amber:'caution',green:'go'}
/** what street.set() takes, from a junction of lights.js. There j.road is the traffic that crosses the line;
 *  in street.js `road` is the avenue beside it, which goes when the tram goes, and `cross` the other. */
export const shown=j=>({road:j.tram,cross:j.road,tram:aspect[j.tram]})
// Where riders of Line 6 may stand: on the flat of a platform that street.js draws, clear of its shelter.
export const stands=(W,routes)=>(west,s,x)=>{
 const p=routes[Number(west)].pos(x,0,s),l=W.locate(p[0],p[2],20),f=l&&W.platformAt(l.s,l.x,-.25)
 if(!f||f.top(l.s)<.34)return false
 const [u,v]=f.span(l.s),back=f.island?(u+v)/2:v-f.sg*.3
 // Line 5: clear of columns, stairs, benches
 if(f.blocks?.some(([s0,s1,half])=>l.s>s0-.3&&l.s<s1+.3&&Math.abs(l.x-(u+v)/2)<half+.3))return false
 // a shelter's end walls stand 1 m out from its back; along the back between them are the fare post and the bin
 return Math.abs(l.x-back)>(f.shelters?.some(([a,b])=>l.s>a-.4&&l.s<b+.4)?1.2:.55)
}
