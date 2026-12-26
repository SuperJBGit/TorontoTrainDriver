// Line 6's two underground stations, for street.js. What is there comes from photos and articles, sizes and places are estimates:
// Wikimedia Commons "Humber College Station Platform, August 19 2026 (02)", "Finch West station Line 6 platform",
// "Finch West LRT Station Platform, August 19 2026"; en.wikipedia.org/wiki/Humber_College_station and /Finch_West_station
// band: a dark band along bare concrete walls, with the name and the posters on it. open: no columns. stairs: where along the
// platform, 0 to 1. sky: metres before and after the stop where there is no roof. canopies: metres from the stop, [from, to].
// houses: the entrance buildings over the ends of the open part, metres from the stop, [from, to] (photos of 2025 and 2026 listed in
// dispatch/briefs/humberhouses.md; their sizes are estimates).
// well: a pale well up the middle of a grey ceiling, narrowing to the skylights, [from, to] along the platform.
// sub: what the wall says under the name. tile: colour of the floor. edges: a dark strip with the name above each platform edge
export const LOOKS6={
 'Humber College':{band:0x2b2e33,open:true,stairs:[.11,.89],sky:[16,18],canopies:[[-13,-3],[4,14]],houses:[[-34,-16],[18,36]],tile:0xbcb9b0},
 'Finch West':{sub:'KEELE STREET',band:0x2b2e33,open:true,stairs:[.87],well:[[.06,.4],[.44,.76]],tile:0xe4e2dc,edges:0x26282c,ceiling:0x5b5e61},
}
