// The new ground receives displaced wheel impressions in the vertex pass
// and the matching tread relief at sub-vertex frequency in the fragment pass.
GLSL.rutMesh=GLSL.track+GLSL.mesh.replace('wp=position;wn=normal;',`
 wp=position;wn=normal;
 if(abs(uv.x)<7.8&&uv.y>-8.&&uv.y<460.){
  wp.y+=rutDepth*rutHeight(textureLod(trackField,trackUV(uv),0.).r);
 }
`).replace('uniform float tick,flex','uniform float rutDepth;uniform float tick,flex');
GLSL.granular=GLSL.common+GLSL.track+`
uniform sampler2D subsoil,subsoilN;
uniform float rutDepth;
void main(){
 vec3 V=unitv(observer-wp),surfN=unitv(wn);
 vec2 q=wp.xz,field=texture(randTex,q*.033).rg;
 vec2 st=q*.218+field*.049;
 vec2 other=mat2(.672,.742,-.742,.672)*q*.105-field*.034;
 vec3 map=texture(nMap,st).rgb;
 vec3 map2=texture(subsoilN,other).rgb;
 vec3 al=texture(albedo,st).rgb,al2=texture(subsoil,other).rgb;
 float along=abs(tex.x);
 bool snow=climate==3;
 float tide=sin(tick*.62+wp.z*.147)+.42*sin(wp.z*.386+tick*1.12);
 float moisture=(1.-smoothstep(.002,.275,wp.y+.033*(field.x-.5)-tide*.028))*smoothstep(-2.,2.,tex.x);
 float cov=snow?smoothstep(.29,.73,field.x+map.b*.28-.13):smoothstep(.1,.93,.31*surface.r+.44*moisture+.56*field.y+.27*map2.b-.193);
 vec3 a=mix(al,al2,cov);
 vec3 b=mix(map,map2,cov*.754);
 float grains=texture(randTex,q*.798).r;
 float relief=1.-smoothstep(13.,40.,length(observer-wp));
 vec3 N=relit(surfN,q,b,snow?.47:.765);
 vec2 wear=texture(nMap,q*1.21).xy-.5;
 N=unitv(N+vec3(wear.x,0.,wear.y)*(.52*relief));
 float pressure=0.,edge=0.,mark=0.,pattern=0.;
 if(along<7.82&&tex.y>-8.&&tex.y<460.){
  vec2 center=trackUV(tex),px=1./vec2(textureSize(trackField,0));
  float imprint=textureLod(trackField,center,0.).r;
  edge=smoothstep(.003,.209,imprint)*(1.-smoothstep(.213,.427,imprint));
  pressure=smoothstep(.259,.793,imprint);
  mark=rutHeight(imprint);
  float nearEye=1.-smoothstep(7.,21.,length(wp-observer));
  pattern=pressure*(smoothstep(.698,.976,imprint)-.483)*nearEye;
  vec2 e=vec2(px.x,0.),f=vec2(0.,px.y);
  float dx=rutHeight(textureLod(trackField,center+e,0.).r)-rutHeight(textureLod(trackField,center-e,0.).r);
  float dy=rutHeight(textureLod(trackField,center+f,0.).r)-rutHeight(textureLod(trackField,center-f,0.).r);
  float factor=.5*rutDepth/(px.x*96.);
  vec2 slope=vec2(dx,dy)*factor;
  vec2 tu=dFdx(tex),tv=dFdy(tex);
  vec2 xp=dFdx(q),yp=dFdy(q);
  float det=xp.x*yp.y-xp.y*yp.x;
  float x=dot(slope,tu),y=dot(slope,tv);
  vec2 grad=abs(det)>1e-10?vec2(yp.y*x-xp.y*y,xp.x*y-yp.x*x)/det:vec2(slope.x,-slope.y);
  N=unitv(N+vec3(-grad.x,.069*pressure,-grad.y)*.835);
 }
 float oc=footprint(),shadow=visibility(wp,surfN);
 float ao=clamp((.846+.309*b.b)*surface.a,.32,1.)*(1.-.233*pressure+.058*edge);
 vec3 base=srgb(a)*(.885+.201*field.x+.115*(grains-.5)*relief);
 base*=1.+.105*edge+.082*mark-.322*pattern;
 float rough=.84,spec=.027;
 if(snow){
  base*=mix(vec3(1.084,1.067,1.),vec3(.638,.789,.894),pressure);
  base=mix(base,vec3(.739,.811,.95),surface.r*.123);
  spec=.037;rough=.683-pressure*.31+.087*pattern;
 }else{
  base*=mix(vec3(1.044,1.02,.996),vec3(.36,.458,.483),moisture);
  base*=.897-.186*pressure;
  base*=1.+relief*(.14*(grains-.5)+.057*(map.g-.5));
  base*=mix(vec3(1.),vec3(.916,.842,.779),surface.r*.49);
  rough=mix(.809,.144,moisture);spec=mix(.023,.054,moisture);
  N=normalize(mix(N,vec3(0.,1.,0.),moisture*.642*(1.-pressure)));
 }
 vec3 color=fill(N,base,0.,ao)*oc+direct(N,V,base,rough,0.,spec,ao,.02)*shadow;
 color+=localLights(N,base)*(snow?.62:mix(.085,.269,lightingMode));
 if(snow){
  float rim=pow(1.-sat(dot(N,V)),2.4);
  float shimmer=pow(sat(dot(N,unitv(sun+V))),41.);
  float point=smoothstep(.728,.912,grains)*smoothstep(.448,.809,texture(randTex,q*1.441).g);
  color+=base*skyCol*ao*oc*(.148+rim*.207);
  color+=sunGlow*point*(.068+shimmer*4.)*shadow*relief;
 }else{
  float sheen=moisture*(.061+.777*fres(dot(N,V)));
  if(sheen>.002)color=mix(color,planar(V,N,rough)*(.61+.39*oc),sheen);
  color+=base*vec3(.14,.091,.054)*ao;
  float l=wp.y-.018*tide;
  float water=smoothstep(-.075,.018,l)*(1.-smoothstep(.021,.062,l));
  color+=vec3(.26,.348,.391)*water*smoothstep(.426,.591,texture(randTex,q*.34-tick*.012).x);
 }
 color*=.49+.51*oc;
 frag=vec4(max(color,vec3(0.)),1.);
}`;
