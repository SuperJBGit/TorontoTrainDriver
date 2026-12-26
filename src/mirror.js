// GLSL. skyAt: what a surface mirrors in world direction r, bright at the horizon and dark below it. On its own so that tests can read it without a page.
export const MIRROR=`vec3 skyAt(vec3 r,vec3 sky){float l=dot(sky,vec3(.3,.5,.2));return mix(vec3(.30,.28,.25)*l,mix(mix(sky,vec3(l),.4)*1.12,sky*.85,smoothstep(0.,.55,r.y)),smoothstep(-.035,.035,r.y));}
`;
