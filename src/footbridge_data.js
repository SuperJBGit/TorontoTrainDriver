// Foot and cycle bridges over the GO and UP lines. Middle lines, ends and the wider ones' widths are OpenStreetMap's (way numbers below);
// looks from photos on Wikimedia Commons where there are any, else (plain:true) a plain steel bridge. Heights are estimates: 6.5 m free over
// every rail. The ground is flatter in the game than in the city, so that most ends need stairs where the real ones meet a street.
// path: metres east, north. deck: [metres along the path, height]. piers: metres along, or [metres along, where its legs stand across]. ends: how each end gets down, seen from the deck:
//   d the way the first flight goes, side the next flight's side (1 left of d), foot the ground, n flights of run metres; none: it meets the ground itself
export const FOOT=[
 // by Union, seen from the CN Tower in "CN Tower Roundhouse Park Toronto.jpg" (Commons)
 {name:'SkyWalk',way:32023075,look:'vault',w:5.2,path:[[-272.2,-45.9],[-258.6,-93.8],[-295.5,-135.9],[-380,-160.9]],deck:[[0,12.7],[193.9,12.7]],over:[0,193.9],inside:true,piers:[8,[34,[2.2,-2.2]],[49,[2.2,-2.2]],[63.5,[0]],89,106,128,150,172,190]},
 // Estimated 1.5 m extension into the SkyWalk. Keep the piers in place.
 {name:'Convention Centre bridge',way:32023076,look:'hall',w:3.1,path:[[-335.372,-142.438],[-353.2,-82.6]],deck:[[0,12.6],[62.437,12.6]],over:[0,62.437],inside:true,grey:true,piers:[4.5,25.7,[41,[1,-1]]]},
 {name:'Rod Robbie Bridge',way:22689361,look:'wide',w:6.5,path:[[-590.7,-147.5],[-575.3,-197.7]],deck:[[0,14.3],[52.5,14.3]],piers:[3,49.5],
  ends:[{d:[-.29,.957],side:-1,foot:6.3,n:2,run:7,r:2.6},{d:[.29,-.957],side:1,foot:6.7,n:2,run:7,r:2.6}]},
 {name:'bridge beside it',way:34773419,look:'hall',plain:true,w:1.8,path:[[-573.5,-145],[-560,-191.7]],deck:[[0,13.4],[48.6,13.4]],over:[0,48.6],grey:true,towers:[[-1.5,5.6,4.6],[50.5,6,4.6]]},
 {name:'Puente de Luz',way:285096743,look:'ribs',w:2.7,path:[[-1439.8,-355.0],[-1376.4,-331.8],[-1346.2,-430.8],[-1409.6,-454.7]],deck:[[0,7.0],[66,15.3],[174,15.3],[238.8,8.75]],
  over:[65,175],piers:[22,44,66,125.8,174,196,218]},
 // Allow for the service road below the south end of the north span.
 {name:'Garrison Crossing, north',way:658946529,look:'arch',w:2.5,path:[[-2212.5,-412.5],[-2214.6,-457.5],[-2217.1,-510.5],[-2207,-531]],deck:[[0,6.75],[45,11.8],[98.1,11.8],[121,8.85]],over:[46,97],lean:1,piers:[22,46,97]},
 {name:'Garrison Crossing, south',way:664532812,look:'arch',w:2.5,path:[[-2193.4,-533.5],[-2172.8,-585],[-2153.5,-633.5],[-2178,-647],[-2204,-666]],deck:[[0,8.5],[55.5,14.6],[107.7,14.6],[167.9,7.8]],over:[56,106.5],lean:-1,piers:[28,56,106.5,136]},
 // Estimated end overlaps of 0.22 m into the original stair towers.
 {name:'King Liberty Bridge',way:690839656,look:'hall',w:2.7,path:[[-2850.213,-482.566],[-2865.884,-427.299]],deck:[[0,14.3],[57.446,14.3]],over:[0,57.446],towers:[[-2.58,10.9,5.6],[60.42,8.2,6.4]]},
 {name:'Wallace Avenue footbridge',way:940818514,look:'old',w:1.5,path:[[-5866.8,1769.4],[-5806,1785.2]],deck:[[0,45],[62.8,45]],spans:[[1.5,19.7],[19.7,45],[45,61]],piers:[1.5,19.7,45,61],
  ends:[{d:[.57,-.82],side:1,foot:36.9,n:2,run:6.6},{d:[.25,-.97],side:1,foot:37.6,n:2,run:6.6}]},
 {name:'Dowling Avenue Bridge',way:482124460,look:'plain',w:1.2,path:[[-4576,-1108.4],[-4584.4,-1078.1]],deck:[[0,18.9],[31.4,18.9]],piers:[1,30.4],
  ends:[{d:[.27,-.96],side:1,foot:11,n:2,run:7},{d:[.96,.27],side:-1,foot:10.8,n:2,run:7}]},
 {name:'Roncesvalles footbridge',way:33656396,look:'girder',w:1.9,path:[[-5348.8,-805.5],[-5303.5,-674.2]],deck:[[0,15.6],[90,19.4],[138.9,19.4]],piers:[1.5,24,52,91,124,138],
  ends:[{d:[-.94,.33],side:1,foot:3.7,n:4,run:5.6},{d:[.94,-.33],side:-1,foot:12,n:2,run:6.6}]},
 // AECOM, Pape Avenue Pedestrian Bridge, figs 1-6 (2016). Distances along
 // each approach to the first turn, second turn and foot. Heights estimated.
 {name:'Pape Avenue pedestrian bridge',way:1421080710,look:'pape',w:1.7,path:[[3246.7,2726.9],[3235.9,2763.5]],deck:[[0,20.8],[38.2,20.8]],piers:[1,37.2],
  ends:[{d:[.283,-.959],side:1,foot:12.7,turns:[19,4,17.2],walk:[[21,12.69],[28.8,12.65]]},
        {d:[-.283,.959],side:-1,foot:15.96,turns:[22.3,5,23.6],manor:11.09,walk:[[33,16.25],[47,16.63],[55,16.8],[65.2,17.05]]}]},
 {name:'Scarborough Junction, west',way:24487529,look:'plain',plain:true,w:1.3,path:[[9523.3,6782.4],[9562.7,6761.7]],deck:[[0,90.7],[44.5,90.7]],piers:[1,13,37.5,43.5],
  ends:[{d:[-.89,.46],side:1,foot:83.2,n:2,run:6.6},{d:[.89,-.46],side:1,foot:83.7,n:2,run:6.6}]},
 // TTC / AECOM, 2024, photos 4-6 and 8, Tara Avenue. Heights, colours and framing estimated.
 // https://www.ttc.ca/-/media/Files/EPR201/Appendix-A-5---Cultural-Heritage-Report.pdf#page=33
 {name:'Mooregate Bridge',way:36781798,look:'tara',w:1.5,path:[[9237.8,10836.1],[9206.2,10827.2],[9183.7,10817.2],[9164,10808.4]],deck:[[0,97.9],[20,97.9],[79,95.2]],piers:[1,18.5,33,57],
  ends:[{d:[.96,.27],side:1,foot:88.4,n:3,run:21,ramp:true}]},
 // The mapped footway is the public tunnel north of Lawrence East.
 // TTC 2024 Transportation Assessment, pp. 14 and 31. Entrance sizes estimated.
 {name:'Lawrence East pedestrian underpass',way:940879452,look:'plain',w:1.65,
  path:[[8926,11807.5],[8956.3,11816.3]],
  underpass:[{level:83.81,run:23.65,curb:84.03},{level:83.61,run:17.2,curb:83.78}]},
 {"name":"Pickering GO pedestrian bridge","way":112550470,"look":"vault","w":3.1,"path":[[23923.028,20683.917],[23921.568,20689.128],[23919.821,20694.827],[23920.257,20698.988],[23921.918,20703.438],[23926.471,20707.816],[23953.062,20724.348],[23956.497,20726.537],[23959.255,20730.459],[23961.175,20734.703],[23961.481,20740.003],[23961.36,20744.503],[23956.449,20756.302],[23930.762,20795.545],[23919.899,20812.399],[23844.435,20930.794],[23843.193,20932.76]],"deck":[[0.0,20.8],[160.615,20.8],[303.73,15.791]],"over":[0,303.73],"piers":[[18.819,[0]],[55.042,[0]],[94.055,[0]],[175.615,[0]],[205.615,[0]],[225.015,[0]],[244.415,[0]],[277.115,[0]],[301.415,[0]]],"inside":true,"pickering":{"stairs":[{"way":162295617,"s":94.051,"path":[[23930.31,20739.158],[23956.449,20756.302]],"foot":9.715,"top":20.8},{"way":162295616,"s":140.953,"path":[[23895.389,20772.979],[23930.762,20795.545]],"foot":10.995,"top":20.8},{"way":162295615,"s":161.005,"path":[[23884.284,20789.912],[23919.899,20812.399]],"foot":10.697,"top":20.786},{"way":162295614,"s":303.73,"path":[[23862.395,20943.638],[23843.193,20932.76]],"foot":9.369,"top":15.791}],"lifts":[{"way":762735469,"s":94.051,"path":[[23956.449,20756.302],[23958.731,20757.713]],"foot":9.81,"top":20.8},{"way":1374323248,"s":140.953,"path":[[23930.762,20795.545],[23934.327,20797.845],[23939.262,20801.033]],"foot":11.327,"top":20.8},{"way":1374323247,"s":161.005,"path":[[23919.899,20812.399],[23928.681,20818.077]],"foot":11.288,"top":20.786},{"way":865013802,"s":303.73,"path":[[23843.193,20932.76],[23841.854,20934.916]],"foot":9.322,"top":15.791}],"office":{"way":162295618,"path":[[23798.328,20931.649],[23832.079,20924.405],[23844.435,20930.794]],"s":301.404,"top":15.872},"openings":[[122.615,12],[152.165,16],[191.615,10],[225.615,11],[261.615,12]]}},
];
