// The one description of a 500 m tile that the scenery modules read: where it is, what the baked integers mean and
// which spans are its own. No imports and only plain data: World sends it to the track worker as it is.
export const TS=500;
/** baked east / north / up, in units of 1/s metres, to world x, z (= -north) and y; ox, oz = where they are counted from */
export const east=(e,s,ox=0)=>e/s+ox,south=(n,s,oz=0)=>-n/s+oz;
export const point=(q,i,s,ox=0,oz=0)=>[east(q[i],s,ox),q[i+2]/s,south(q[i+1],s,oz)];
/** read only. d = the tile's baked record; its decks and walls are in no other tile, so their ids are these */
export function tileContext(line,i,j,n,h,runs,d){const key=i+','+j,ids={decks:d.d.map((_,k)=>key+'/d'+k),walls:d.w.map((_,k)=>key+'/w'+k)};
  return Object.freeze({line,key,i,j,ox:i*TS,oz:-j*TS,n,h,runs,ids})}
/** Span k of a run is q[k-1]..q[k]. A run cut at a tile edge (r.a, r.b) carries one span beyond it, for the direction of
 *  the track there: the neighbour owns that one, and builds what stands on it. k = 0 and q.length ask about the ends */
export const ownsSpan=(r,k)=>!(r.a&&k<=1||r.b&&k>=r.q.length-1);
