// Linear daylight coefficients, with independent skydome and key light.
function routeLight(r,t){
 const t3=(a,b)=>vlerp(a,b,t);
 if(MAP===COAST){
  r.sun=unit(t3([.655,.527,-.74],[.574,.105,-.812]));
  r.sunColor=t3([3.35,2.192,1.091],[3.01,1.39,.5]);
  r.skyColor=t3([.497,.698,.844],[.382,.424,.607]);
  r.sunGlow=t3([1.35,1.04,.597],[1.49,.615,.233]);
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
uniform mat3 rays;
in vec2 vUV;
out vec4 frag;
void main(){
 vec3 D=normalize(rays*vec3(vUV*2.-1.,1.));
 float l=sat(dot(D,sun)),alt=max(.0,D.y);
 if(climate==1){
  vec3 a=mix(vec3(.079,.074,.121),vec3(.009,.016,.046),smoothstep(0.,.578,alt));
  frag=vec4(a+vec3(.138,.027,.044)*pow(sat(1.-abs(D.y)),12.)*sat(D.x+.35),1.);return;
 }
 vec3 tint=climate==2?mix(vec3(1.15,.901,.665),vec3(.883,.59,.506),lightingMode):vec3(.76,.88,1.);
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
 frag=vec4(a+sunEnergy,1.);
}
`;
