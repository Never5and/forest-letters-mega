// Linear daylight coefficients, with independent skydome and key light.
function routeLight(r,t){
 const t3=(a,b)=>vlerp(a,b,t);
 if(MAP===COAST){
  r.sun=unit(t3([.655,.527,-.74],[.574,.105,-.812]));
  r.sunColor=t3([2.634,2.111,1.577],[2.936,1.243,.436]);
  r.skyColor=t3([.387,.556,.753],[.313,.387,.558]);
  r.sunGlow=t3([1.21,1.047,.814],[1.384,.618,.252]);
  r.skyKey='sunset'
 }else if(MAP===WINTER){
  r.sun=unit(t3([-.683,.486,-.761],[-.357,.362,-.865]));
  r.sunColor=t3([1.67,1.452,1.08],[.207,.266,.39]);
  r.skyColor=t3([.477,.611,.921],[.165,.237,.458]);
  r.sunGlow=t3([.988,.844,.723],[.253,.303,.549]);
  r.skyKey='alpine'
 }else{
  r.sun=unit([-.36,.898,.251]);
  r.sunColor=t3([.198,.234,.372],[.106,.155,.241]);
  r.skyColor=t3([.085,.134,.226],[.062,.087,.147]);
  r.sunGlow=[.041,.055,.078];
  r.skyKey='canopy'
 }
}
GLSL.weatherSky=GLSL.env+`
uniform float skyAlpha;
uniform mat3 rays;
uniform sampler2D randTex;
uniform float tick;
vec3 marineSky(vec3 dir,float cosine,float elev){
 // Preserve the actual sunset sky, while softening the horizon aureole.
 float dusk=lightingMode;
 vec3 w=normalize(vec3(dir.x,max(.021,dir.y),dir.z));
 vec3 hdr=probe(w,1.216);
 vec3 tone=hdr/(.683+.571*hdr);
 float arc=smoothstep(0.,.398,elev);
 float ca=pow(cosine,8.);
 vec3 horizon=mix(vec3(.517,.769,1.018),vec3(.859,.518,.396),dusk);
 vec3 zenith=mix(vec3(.077,.341,.723),vec3(.171,.19,.378),dusk);
 vec3 blue=mix(horizon,zenith,pow(sat(2.77*elev),.592));
 blue=mix(blue,tone*vec3(.8,.896,1.),.136+.364*arc);
 // Project two wind layers on the cloud deck. The optical depth and
 // sunlit edge come from different samples, so the bank has depth.
 vec2 uv=dir.xz/(.167+elev)*vec2(.139,.106);
 uv.x+=tick*.000879;
 vec2 low=textureLod(randTex,uv*.67,1.36).rg;
 vec2 high=textureLod(randTex,uv*2.663+.081*low,1.13).rg;
 float q=textureLod(randTex,uv*6.53+high*.114,.7).r;
 float d=low.x*.784+high.g*.27+q*.129;
 float cover=smoothstep(.571,.881,d);
 float outcrop=textureLod(randTex,uv*.67+.013*sun.xz,1.6).r;
 vec3 cloud=mix(vec3(.802,.897,.96),vec3(.69,.507,.477),dusk)*(.736+.521*(1.-cover)+.853*(low.x-outcrop));
 cloud+=sunGlow*(.269+.69*ca)*smoothstep(.34,.838,1.-cover);
 blue=mix(blue,cloud,cover*.812*smoothstep(.0,.065,elev));
 blue+=sunGlow*(ca*.43+pow(cosine,68.)*.417+pow(cosine,517.)*.681+pow(cosine,2907.)*2.31);
 blue+=sunGlow*13.41*smoothstep(.999856,.999941,cosine);
 vec3 ocean=mix(vec3(.203,.387,.533),vec3(.343,.252,.29),dusk);
 ocean+=sunGlow*(.394*ca+.631*pow(cosine,76.));
 ocean*=.982+.047*textureLod(randTex,dir.xz*3.1+dir.y*vec2(21.,-8.),2.).r;
 return mix(ocean,blue,smoothstep(-.002,.007,dir.y));
}
in vec2 vUV;
out vec4 frag;
void main(){
 vec3 D=normalize(rays*vec3(vUV*2.-1.,1.));
 float l=sat(dot(D,sun)),alt=max(.0,D.y);
 if(climate==2){frag=vec4(marineSky(D,l,alt),skyAlpha);return;}
 if(climate==1){
  vec3 a=mix(vec3(.079,.074,.121),vec3(.009,.016,.046),smoothstep(0.,.578,alt));
  frag=vec4(a+vec3(.138,.027,.044)*pow(sat(1.-abs(D.y)),12.)*sat(D.x+.35),skyAlpha);return;
 }
 vec3 tint=vec3(.76,.88,1.);
 vec3 horizon=skyCol*1.28+tint*(.622+pow(l,4.));
 vec3 upper=skyCol*vec3(.347,.497,.817);
 vec3 a=mix(horizon,upper,pow(sat(alt*1.08),.51));
 vec3 skySample=probe(normalize(vec3(D.x,max(D.y,.01),D.z)),1.28);
 a=mix(a,min(skySample*1.12,vec3(2.62)),smoothstep(.001,.263,alt)*.541);
 if(climate==3){
  float mountain=.052+.019*sin(atan(D.z,D.x)*12.)+.026*sin(atan(D.z,D.x)*21.)+.004*sin(73.*atan(D.z,D.x));
  a=mix(skyCol*.69,a,smoothstep(mountain-.016,mountain+.008,D.y));
 }
 vec3 sunEnergy=sunGlow*(pow(l,11.)*.573+pow(l,93.)*.62+pow(l,520.)*1.31+pow(l,3760.)*3.1);
 sunEnergy+=sunGlow*12.*smoothstep(.99986,.99994,l);
 frag=vec4(a+sunEnergy,skyAlpha);
}
`;
