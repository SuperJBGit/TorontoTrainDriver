// How each station looks, keyed by `look` in the line file. Plain data: imports nothing.
// wall: the main tile. trim: the band along the top. letters: the name in the band (the large name on the wall is in the band's colour). slats, deck, post: ceiling, slab over the tracks, columns.
// `was:1`: wall and band as the station opened, from transittoronto.ca/subway/5009.shtml and jbb.poslfit.com/Pages/subway-tiles.html,
// which agree. Every other Line 1 station is drawn after photos of 2013 to 2026 on Wikimedia Commons, listed in dispatch/briefs/line1tiles.md.
// painted: the name on the wall. The exact shades are by eye. The table is held by tools/test_tiles.mjs.
// ceiling: metres above the rail, the platform 1.05 of them. From the TTC platform edge door study, pp. 128 and 129 (dispatch/briefs/heights12.md); the tall halls north of Downsview Park are estimates
const S=(wall,trim,letters,post,o={})=>({ceiling:4,wall,trim,letters,slats:'#c9c5b8',deck:'#625d55',post,floor:'#8d8980',...o});
const YEL='#dccf96',GRN='#b9c6ab',GRY='#b9bbb8',WH='#efeee6',was={was:1};
export const styles={
 'vaughan-metropolitan-centre':S('#b9b7ae','#b9b7ae','#1d1c1a','#a9adae',{painted:'#1d1c1a',ceiling:6,deck:'#2b2b2c',floor:'#d9d8d2'}),
 'highway':S('#b5b2a8','#b5b2a8','#1d1c1a','#9b9a95',{painted:'#1d1c1a',ceiling:6.5,deck:'#4a4a49',floor:'#c9c6bd'}),
 'pioneer-village':S('#aeaaa0','#aeaaa0','#1d1c1a','#b2aea4',{painted:'#1d1c1a',ceiling:6,deck:'#2d2421',floor:'#8f8a80'}),
 'york-university':S('#bdbab0','#bdbab0','#1d1c1a','#a7a49b',{painted:'#1d1c1a',ceiling:6.5,deck:'#4b4745',floor:'#aaa79e'}),
 'finch-west':S('#aaa79d','#aaa79d','#1d1c1a','#a5a299',{painted:'#1d1c1a',ceiling:4.93,deck:'#3d3c3a',floor:'#8d8a82'}),
 'downsview-park':S('#a5a196','#a5a196','#1d1c1a','#8e8b82',{painted:'#1d1c1a',ceiling:5.05,slats:'#b27c4a',deck:'#4a3a2c',floor:'#bdb9ae'}),
 'sheppard-west':S('#3a3531','#2b2826',WH,'#8c8476',{ceiling:4.19,painted:'#d8d0bd',slats:'#c08a35',deck:'#4a3a24',floor:'#c3beb0'}),
 'wilson':S('#a78868','#5b4331',WH,'#77716a'),
 'yorkdale':S('#bfc3c4','#3d6f9c',WH,'#8f9698',{ceiling:4.55}),
 'lawrence-west':S('#c58f45','#7a3f26',WH,'#8c8272'),
 'glencairn':S('#a8674c','#c97a55',WH,'#8b7f75',{ceiling:5.75}),
 'cedarvale':S('#9a9084','#6a5f52',WH,'#8c8982',{ceiling:4.07,painted:'#2b2620',deck:'#3a332c',floor:'#85705c'}),
 'st-clair-west':S('#d9cfae','#d9cfae','#1f1f24','#3a3632',{ceiling:4.08,painted:'#1f1f24',stripes:'#23263a',deck:'#2e2a26',floor:'#8a6a4c'}),
 'dupont':S('#b8582f','#b8582f','#1a1715','#6a4028',{painted:'#1d1c1a',ceiling:4.08,slats:'#c9a27a',deck:'#2a2522',floor:'#9a5230'}),
 'spadina':S('#a8956a','#6f6144',WH,'#1f1d1b',{painted:'#2b2620',deck:'#2e2a26',floor:'#b9b3a6'}),
 'st-george':S('#8fa89a','#2f4a3f','#e6ece6','#7f978a',{painted:'#1a211d',deck:'#2e2a26',floor:'#b9b3a6'}),
 'museum':S('#74452f','#4f2d20','#e39a4c','#d2c6a8',{painted:'#e08a34',deck:'#241d19',floor:'#b8b0a0'}),
 'queens-park':S('#d6d3cf','#50899c','#ffffff','#8d9395',{ceiling:4.34,wallSub:'COLLEGE STREET',tubeBand:3.8,painted:'#528ca0',slats:'#151515',ribs:'#3b3b3a',deck:'#2e2a26',floor:'#b9b3a6'}),
 'st-patrick':S('#a0b4a5','#305442','#dcefdc','#7e8d7d',{ceiling:4.34,platformName:'ST PATRICK',painted:'#1d4335',slats:'#151515',ribs:'#3b3b3a',deck:'#2e2a26',floor:'#b9b3a6'}),
 'osgoode':S('#e3e4e0','#3a3c3c',WH,'#8c9c86',{painted:'#1f2020',deck:'#2e2a26',floor:'#b9b3a6'}),
 'st-andrew':S('#dcdcd8','#1f2121','#d8d8d4','#23302b',{painted:'#1c1c1c',deck:'#2e2a26',floor:'#b9b3a6'}),
 'union':S('#dddcd6','#34373d',WH,'#e8e7e2',{platformLid:3.57,painted:'#2b2b2d',slats:'#e6e5df',deck:'#2c2c2e',floor:'#c4c3bd',thick:.7}),
 'king':S('#d8b04a','#b8913a','#2c1c10','#1f1d1b',{painted:'#4a2f1a',mottle:['#d8b04a','#e2c063','#cda03c','#dfb850','#c4943a'],deck:'#2e2a26',floor:'#75645a'}),
 'queen':S('#e8e8e4','#3f6ea5',WH,'#1f1d1b',{painted:'#2b4c86',slats:'#b0552f',deck:'#2e2a26',floor:'#b9b3a6'}),
 'tmu':S('#c3bd2a','#1f1f1d','#e6e34a','#1f1d1b',{painted:'#1f1f1d',deck:'#2e2a26',floor:'#b9b3a6'}),
 'college':S('#bd9a5f','#6f4f28','#f0e4c4','#1f1d1b',{painted:'#3a2614',mottle:['#bd9a5f','#d3b981','#a47e47','#c7a86d','#927040','#dcc795'],deck:'#2e2a26',floor:'#b9b3a6'}),
 'wellesley':S('#e6e9e4','#cfd6cf','#1f3b30','#1f1d1b',{painted:'#1f3b30',deck:'#2e2a26',floor:'#b9b3a6'}),
 'bloor-yonge':S('#ded6bd','#66788a',WH,'#1f1d1b',{painted:'#222222',deck:'#2e2a26',floor:'#b9b3a6'}),
 'rosedale':S('#77765c','#77765c','#d6c78c','#b9b4a8',{ceiling:4.05,painted:'#d6c78c'}),
 'summerhill':S('#ddd6cc','#a3222c','#f4eeea','#1f1d1b',{painted:'#8c1f2b',deck:'#2e2a26',floor:'#b9b3a6'}),
 'st-clair':S(YEL,'#2f6b46',YEL,'#1f1d1b',{...was,painted:'#22221f',deck:'#2e2a26',floor:'#b9b3a6'}),
 'davisville':S('#cdb88f','#cdb88f','#2a2520','#93642d',{ceiling:4,painted:'#2a2520'}),
 'eglinton':S('#dedcd4','#1f1f1f',WH,'#7a1f26',{painted:'#1f1f1f',deck:'#2e2a26',floor:'#b9b3a6'}),
 'lawrence':S('#ddd6c4','#a01c22','#efe6d2','#d6cdb6',{ceiling:4.4,deck:'#2e2a26',floor:'#b9b3a6'}),
 'york-mills':S('#d6d8d6','#c3cbc8','#1f4350','#9cc4ae',{ceiling:4.28,painted:'#1f4350',deck:'#2e2a26',floor:'#b9b3a6'}),
 'sheppard-yonge':S('#dcdad4','#243a66',WH,'#b6b5b0',{slats:'#8a7458',deck:'#2e2a26',floor:'#b9b3a6'}),
 'north-york-centre':S('#eceae6','#3f5a6e',WH,'#e4e2dc',{ceiling:4.3,slats:'#4d7a92',deck:'#2e2a26',floor:'#b9b3a6'}),
 'finch':S('#d2c83e','#3a382a','#e9e27a','#cfcdc6',{ceiling:4.05,slats:'#e4e2da',deck:'#2e2a26',floor:'#b9b3a6'}),
 'kipling':S('#cfcabd','#7a4a30',WH,'#8f8a80',{ceiling:4.05}),
 // Line 2 platform lettering only. Keep the full stop names on maps.
 // Commons: Bay Station Platform, April 27 2026.jpg and Yonge TTC
 // Subway Station, June 12 2025 (01).jpg.
 'bay':S('#ecebe4','#2f6b46','#ecebe4','#8d8f8c',{...was,platformName:'BAY',wallSub:'YORKVILLE'}),
 'bd-st-george':S(GRN,'#2f6b46',GRN,'#898b87',{...was,ceiling:4.26,painted:'#1a211d'}),
 'bd-spadina':S(YEL,'#2b2b2b',WH,'#898b87',was),
 'bathurst':S(GRY,'#2f4f8a',WH,'#898b87',was),
 'christie':S('#d9b79c','#2f6b46',WH,'#898b87',was),
 'ossington':S('#ecebe4','#8f3a2c','#ecebe4','#898b87',was),
 'dufferin':S(GRN,'#2b2b2b',GRN,'#898b87',was),
 'lansdowne':S(YEL,'#2f4f8a',YEL,'#898b87',was),
 'dundas-west':S(GRY,'#2f6b46',GRY,'#898b87',was),
 'keele':S('#d9b79c','#8f3a2c','#d9b79c','#898b87',{...was,ceiling:4.67}),
 'high-park':S('#ecebe4','#2b2b2b','#ecebe4','#898b87',was),
 'runnymede':S(GRN,'#2f4f8a',WH,'#898b87',was),
 'jane':S(YEL,'#2f6b46',YEL,'#898b87',was),
 'old-mill':S(GRY,'#8f3a2c',GRY,'#898b87',{...was,ceiling:4.2}),
 'royal-york':S('#d9b79c','#2b2b2b','#d9b79c','#898b87',was),
 'islington':S('#aab5bb','#2f4f8a',WH,'#898b87',was),
 'bd-bloor-yonge':S(YEL,'#2f4f8a',YEL,'#898b87',{...was,platformName:'YONGE'}),
 'sherbourne':S(GRY,'#2f6b46',WH,'#898b87',was),
 'castle-frank':S('#d9b79c','#8f3a2c','#d9b79c','#898b87',was),
 'broadview':S('#ecebe4','#2b2b2b','#ecebe4','#898b87',was),
 'chester':S(GRN,'#2f4f8a',WH,'#898b87',was),
 'pape':S(YEL,'#2f6b46',YEL,'#898b87',was),
 'donlands':S(GRY,'#8f3a2c',GRY,'#898b87',was),
 'greenwood':S('#d9b79c','#2b2b2b',WH,'#898b87',was),
 'coxwell':S('#ecebe4','#2f4f8a','#ecebe4','#898b87',was),
 'woodbine':S(GRN,'#2f6b46',GRN,'#898b87',was),
 'main-street':S(YEL,'#8f3a2c',YEL,'#898b87',was),
 'victoria-park':S(GRY,'#2b2b2b',GRY,'#898b87',{...was,ceiling:4.2}),
 'warden':S('#d9b79c','#6b4a35',WH,'#898b87',{...was,ceiling:4.2}),
 'kennedy':S('#c9beab','#8c3f2c',WH,'#8c867b',{ceiling:4.35})
};
// Kinds of station, read by stationKit.js. roof: 'slats' (the default), 'strip' (flat, strip lights), 'coffer', 'beams',
// 'vault' or 'glass' (crown: its height above the rail). column: 'square' (the default), 'round' or 'between' (the tracks). open (outdoors): 'canopy' (the default)
// or 'cut' (open sky past the middle of the platform; none now). back: walls behind the platforms, canopies over them, sky over the tracks. Sizes are estimates.
// A station that is not listed keeps the plain look because its kind is not known, not because it is known to be plain.
for(const [kind,looks] of [
 // Queen's Park and St. Patrick are tubular, bored (blogto.com 2016/03, Wikipedia); Yorkdale has a barrel-vaulted
 // glass roof, 183 m long, over the platform (Wikipedia, renewcanada.net); only the 152 m drawn as a station here
 [{roof:'vault',crown:5.518,tubes:true},['st-patrick','queens-park']],
 // painted: the name's colour on the wall; board, line: the hanging boards, black under a yellow line (photos, Wikimedia Commons)
 [{roof:'glass',over:'ribs',skylightLength:182.88,floor:'#b9b7ae',column:'round',post:'#a9aeb0',painted:'#24211c',wall:'#8d877a',board:'#16181a',line:'#d9c51f',bed:0x77604f},['yorkdale']],
 // Museum's columns are replicas of exhibits (ttc.ca, rom.on.ca); drawn as plain round ones
 [{column:'round'},['museum','pioneer-village']],
 [{roof:'vault',islandVault:true,crown:6.6,ribs:'#a8752a'},['sheppard-west']],
 // the 2017 extension: exposed ceilings without the old metal slats (the weakest estimate here)
 [{roof:'strip'},['vaughan-metropolitan-centre','highway','pioneer-village','york-university','finch-west']],
 // photos listed in dispatch/briefs/halls.md. edge: the lamp band, from the study; ceiling: the middle, an estimate
 [{roof:'raised',polish:1,edge:4.32,run:1.3,soffit:'#a3a19a',sides:'#77787a',slats:'#a9a9a6',deck:'#4d4a44',cross:'#6b675e',seams:true},['highway']],
 [{roof:'raised',polish:1,edge:4.65,soffit:'#8d9092',sides:'#a5a9ab',slats:'#1f1f20',beam:'#d5d3cc'},['vaughan-metropolitan-centre']],
 [{roof:'raised',polish:1,edge:5.53,run:.5,ceiling:7,soffit:'#8a877e',sides:'#7d7a72',slats:'#8a867c',deck:'#2f2d2a'},['york-university']],
 [{roof:'raised',polish:1,edge:5.5,ceiling:6.7,soffit:'#8a5a34',sides:'#35211f',slats:'#8d8778',cross:'#33302d'},['pioneer-village']],
 // Line 1's side platforms, with steel columns between the tracks (same photos)
 [{column:'between'},['cedarvale','st-clair-west','dupont','spadina','king','queen','tmu','college','wellesley','bloor-yonge','summerhill','st-clair','north-york-centre']],
 // bed: the floor under the track (Wikimedia Commons, "Rosedale TTC platform edges 345243889", "Davisville TTC 5183167254", "Yorkdale TTC Subway Station, September 30 2024 (01)")
 [{back:true,slats:'#d9d2c0',deck:'#4a4640',fascia:'#3a3733',floor:'#8a7a68',bed:'gravel'},['rosedale']],
 [{back:true,tiledPost:true,thick:.38,slats:'#d8cfba',deck:'#3a342c',fascia:'#2c2723',floor:'#85857f',bed:0x8f8c85},['davisville']],
 // Line 2. Most of its stations have columns between the two tracks and none on the platforms (inferred from
 // Wikipedia on Victoria Park: unlike most Bloor-Danforth stations it has none between the tracks); spacing is an
 // estimate. Victoria Park's roof is a series of beams across the platforms (same page).
 [{column:'between'},['royal-york','jane','runnymede','high-park','dundas-west','lansdowne','dufferin','ossington','christie','bathurst',
  'bd-spadina','sherbourne','castle-frank','broadview','chester','pape','donlands','greenwood','coxwell','woodbine','main-street']],
 // photos of 2022 to 2026: a smooth pale ceiling over the platform, a black slab over the tracks
 [{roof:'smooth',slats:'#dcdad2',deck:'#1d1b19',floor:'#b9b6ad'},['royal-york','jane','runnymede','high-park','dundas-west','lansdowne','dufferin','ossington','christie','bathurst','bay','bd-st-george','bd-spadina','bd-bloor-yonge','sherbourne','castle-frank','broadview','chester','pape','donlands','greenwood','coxwell','woodbine','main-street','islington']],
 [{post:'#1f1d1b'},['royal-york','jane','runnymede','high-park','dundas-west','lansdowne','dufferin','ossington','christie','bathurst','bd-spadina','sherbourne','castle-frank','broadview','chester','pape','donlands','greenwood','coxwell','woodbine','main-street']],
 [{roof:'beams'},['victoria-park']],
 // Line 2 ceramic walls. Estimated mortar shades, retaining the
 // separate station tile, name and band colours. St. George uses black
 // wall letters on both levels (dispatch/briefs/line1tiles.md).
 [{grout:0xad9482},['royal-york','christie','castle-frank','greenwood']],
 [{grout:0xb2a67e},['jane','lansdowne','bd-bloor-yonge','main-street']],
 [{grout:0x95a18f},['runnymede','bd-st-george','chester','woodbine']],
 [{grout:0x999c9b},['dundas-west','bathurst','sherbourne','donlands']],
 [{grout:0xbdbdb7},['high-park','bay','broadview','coxwell']],
 [{mend:'#8f3a2c'},['christie']],
 // Commons, Islington Station Platform 2023.jpg. Upright pairs in
 // the blue-grey tile courses, banded piers and a lower middle ceiling.
 [{grout:0x828f97,tilePair:['#4d6a79','#e9e7d9'],post:'#dfdcd1',collar:'#43658b',centreDrop:.23},['islington']],
 [{art:true},['ossington']],
 // photos of 2023 and 2026, Wikimedia Commons, listed in dispatch/briefs/sheppardblue.md: blue panels among pale ones, white names on the blue
 // photos of 2017 and 2026, listed in dispatch/briefs/pioneerstars.md
 [{stars:5.85,lean:.55,post:'#a39f94',deck:'#1f1c1a'},['pioneer-village']],
 [{panels:'#243a66',plate:'#243a66',painted:'#f4f3ee',thick:.62},['sheppard-yonge']],
 // retiled, or with tiles of two kinds: photos of 2012 to 2026, Wikimedia Commons, listed in dispatch/briefs/line2art.md
 [{wall:'#e4e1d8',trim:'#2c2a27',painted:'#2b2927',clouds:[['#8fae6e','#a9bf86','#6f8f4e','#b9a9c4','#b8b43a','#7a6b8f'],['#3f5f9a','#a3202c','#c98a86','#8f8f8a','#4d7a4a','#7fa3bf'],['#9a1a2c','#b03040','#7f1524','#b8b5ae','#c79a9a']]},['dufferin']],
 // Commons, Pape Station Platform 2022.jpg and Pape TTC Subway
 // Station, June 24 2025 (02).jpg. Retain the existing picture colours.
 [{slats:'#282938',deck:'#1b1c23',joint:'#373849',floor:'#aaa79e',letters:WH,thin:true},['pape']],
 [{wall:'#eceae2',trim:'#2c3c8e',painted:'#1f2b63',pictures:['#c7631b','#17120f','#b5872f','#6c7638','#e08a2a','#2b1c12','#8a8f4a']},['pape']],
 // Out of doors but with walls and a roof over the tracks, as photos on Wikimedia Commons show them (listed in dispatch/briefs/coveredhalls.md):
 // only Rosedale and Davisville are open. glazed: windows along part of the walls, metres east of the middle. Shades and sizes are estimates.
 [{hall:true,ceiling:4.8,wall:'#6b3a2c',trim:'#d8cfa6',letters:'#2a2520',painted:'#2a2520',plate:'#d8cfa6',grid:'#d8cfa6',slats:'#4d493d',deck:'#3a3832',post:'#cfcfc8',floor:'#b3a88f',glazed:{from:4,to:74,slots:true,panel:'#bcab60'}},['wilson']],
 [{hall:true,wall:'#d9d2bf',painted:'#5a3423',slats:'#4a4038',deck:'#332f2b',post:'#46241b',floor:'#8a5f4a',under:'#5a3423',pair:1.75,thick:.62},['kipling']],
 [{hall:true,roof:'coffer',ceiling:4.4,wall:'#c3b7a2',painted:'#5a2f2c',deck:'#c9c7bf',floor:'#a5a49d',upright:['#5b4238','#efece2']},['warden']],
 [{hall:true,roof:'beams',ceiling:4.25,beam:'#2c2d2e',deck:'#77787a',wall:'#c6c8c4',trim:'#8a2f2a',letters:'#efeee6',painted:'#7c2c2a',floor:'#aaa9a3',glazed:{from:6,to:74,panel:'#e6e6e2'}},['old-mill']],
 [{hall:true,roof:'strip',wall:'#dcc4a2',painted:'#33302b',deck:'#4b4a48',floor:'#a7a69f'},['keele']],
 [{hall:true,ceiling:4.8,beam:'#c6c3b8',deck:'#8f8c82',wall:'#d3d3cd',floor:'#a7a69f',glazed:{from:-74,to:10,panel:'#dededa'}},['victoria-park']],
 [{roof:'glass',over:'barrel',crown:5.9,pane:'#e8a23c',band:'#6d3527',wall:'#6d3527',painted:'#e9dccb',floor:'#7d5a48',post:'#8b867c',board:'#16181a',line:'#d9c51f'},['glencairn']],
 [{roof:'long',over:'slope',ceiling:4.1,beam:'#b3a78c',deck:'#8d846f',wall:'#505255',painted:'#d9d6cc',floor:'#9a7a5c',post:'#8b867c',board:'#16181a',line:'#d9c51f'},['lawrence-west']]
])for(const k of looks)Object.assign(styles[k],kind);
