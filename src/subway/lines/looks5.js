// What makes Line 5's stations differ, one a line, for street.js. Only what a source says is here (src); every size and
// placing is an estimate. Walls, bands, small names, floors and the strips over the edges
// come from Wikimedia Commons photos of 2026, "<Name> Station Platform ..." and "... Platform Name Sign ...". Other sources: W = en.wikipedia.org/wiki/<Name>_station(_(Toronto)),
// UT = urbantoronto.ca/news/2026/02/ranking-eglinton-line-5s-stations.60482,
// CI = canadianinteriors.com/2026/11/16/a-better-way-through-line-5-eglinton/,
// TT = transittoronto.ca/archives/weblog/2018/01/18-six_eglint.shtml, LT = theloopto.com/city/line-5-eglinton-guide/
// vault: crown of an arched roof, metres over the rail (mined, no columns). roof: a flat roof higher than the usual 5.95
// band: the panels along the walls, sub: the street under the name, ink: colour of the letters (see looks6.js for the rest)
const hall={open:true,edges:0x1d2436,tile:0xdedcd6},RED={...hall,band:0xb93a28,ink:'#e6dfd6'},BLACK={...hall,band:0x3b393c,ink:'#d9d4cc'},GREY={...hall,band:0x7f7f88,ink:'#25232c'}
export const LOOKS={
 'Mount Dennis':{cut:{window:1}},                                                   // W: window wall on the south side of the platform level
 'Keelesdale':{...GREY,sub:'KEELE STREET'},
 'Caledonia':{...RED,sub:'CALEDONIA ROAD',roof:10,daylight:0xe4f1ff},                // UT: soaring ceiling; W: daylight from the entrance (its mosaic is not at platform level: photo)
 'Fairbank':{...BLACK,sub:'DUFFERIN STREET'},
 'Oakwood':{...GREY,sub:'OAKWOOD AVENUE',vault:9,ribs:4.5,lining:0xd6d3c9},          // W: mined, cylindrical, sides curve at platform level
 'Cedarvale':{...RED,sub:'ALLEN ROAD',roof:7.4,girders:0xf4f4f0,lining:0x77756f},    // UT: steel carries Line 1's tunnel over this platform (Coupland's Super Signals is in the concourse, not here: W)
 'Forest Hill':{...BLACK,sub:'BATHURST STREET',roof:8,beams:7,lining:0x8f8b80,beam:0xa19c90},  // photo: concrete beams across under the roof
 'Chaplin':{...GREY,sub:'CHAPLIN CRESCENT'},
 'Avenue':{...BLACK,sub:'AVENUE ROAD',vault:10.6,ribs:9,lining:0xc9cacb},            // W: mined, one tube, no columns, the deepest
 'Eglinton':{...RED,sub:'YONGE STREET',glass:[0xb7c4e4,0xd5bfe6,0xa6d8dc,0xeee9f6,0x8796c0,0xf0dcc8]}, // art: LaTourelle and Witthoft, Light from Within, mirror and dichroic glass over the way down (W, TT)
 'Mount Pleasant':{...GREY,sub:'MOUNT PLEASANT ROAD'},
 'Leaside':{...BLACK,sub:'BAYVIEW AVENUE',soffit:4.6},                               // UT: utilities lower the ceiling over part of the platform
 'Laird':{...GREY,sub:'LAIRD DRIVE',vault:9.8,ribs:3,lining:0xbdb9ae,windows:true},  // W, CI: mined arched cavern; UT: angled windows look down from the mezzanine
 'Don Valley':{...RED,sub:'DON MILLS ROAD'},
 'Kennedy':{...RED,sub:'KENNEDY ROAD',roof:8.6,beams:9,lining:0x9c9a93},             // UT: high ceilings; CI: rectilinear (Kosuth's and Genda's works are on the concourse: W)
}
