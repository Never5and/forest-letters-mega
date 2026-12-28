// Accumulate jittered full-geometry samples on bandwidth-limited GPUs.
// The previous road and the moving car have separate reprojection matrices.
// Reject newly revealed pixels using depth and clamp history to the local range.
const SUBPIXELS=[[0,-.166667],[-.25,.166667],[.25,-.388889],[-.375,-.055556],[.125,.277778],[-.125,-.277778],[.375,.055556],[.0625,.388889]];
GLSL.resolve=GLSL.finish.replace('uniform sampler2D photo;',`
uniform sampler2D photo,historyColor;
uniform highp sampler2D depthZ;
uniform mat3 rays;
uniform mat4 prevFrame,prevCar,vehicleInv;
uniform vec3 observer;
uniform vec2 range,subpixel;
uniform float usable;
`).replace('edge*.64','edge*.29').replace('frag=vec4(color,1.);',`
 float z=texture(depthZ,vUV).r;
 float dist=range.x*range.y/(range.y-z*(range.y-range.x));
 float key=sqrt(dist*(1./160.));
 if(usable>.0){
  vec3 world=observer+(rays*vec3(vUV*2.-1.,1.))*dist;
  vec3 local=(vehicleInv*vec4(world,1.)).xyz;
  bool vehicle=abs(local.x)<1.13&&abs(local.z)<2.73&&local.y>0.047&&local.y<2.04;
  vec4 clip=vehicle?prevCar*vec4(local,1.):prevFrame*vec4(world,1.);
  vec2 st=clip.xy/max(.1,clip.w)*.5+.5-subpixel;
  vec4 hist=texture(historyColor,st);
  float deviation=abs(hist.w-sqrt(max(0.,clip.w)*(1./160.)));
  vec2 travel=(st-vUV)*res;
  float valid=1.-smoothstep(.0048,.022,deviation);
  valid*=step(.001,min(min(st.x,st.y),min(1.-st.x,1.-st.y)))*step(.1,clip.w);
  float spread=(maxL-minL)/(.171+lum(mid.rgb));
  float sigma=min(.225,.019+spread*.104);
  vec3 detail=clamp(hist.rgb,color-sigma,color+sigma);
  float conf=(1.-.69*smoothstep(.07,.28,abs(lum(hist.rgb-color))))*(1.-.52*smoothstep(2.,19.,length(travel)));
  // Rain sparkles and the passing tram should disappear with the drop or light.
  if(climate==1)conf*=.858;
  color=mix(color,detail,.822*conf*valid);
 }
 frag=vec4(color,key);
`);
GLSL.present=`
uniform sampler2D screenBuffer;
uniform vec2 invRes;
uniform float clarity;
in vec2 vUV;
out vec4 frag;
void main(){
 vec3 c=texture(screenBuffer,vUV).rgb;
 vec2 x=vec2(invRes.x,0.),y=vec2(0.,invRes.y);
 vec3 l=texture(screenBuffer,vUV-x).rgb,r=texture(screenBuffer,vUV+x).rgb,
 u=texture(screenBuffer,vUV+y).rgb,d=texture(screenBuffer,vUV-y).rgb;
 vec3 avg=.25*(l+r+u+d);
 vec3 low=min(min(l,r),min(u,d)),high=max(max(l,r),max(u,d));
 float range=lum(high-low);
 float gain=clarity*(1.-.64*smoothstep(.139,.54,range));
 vec3 limit=vec3(.046+.063*range);
 c+=clamp((c-avg)*gain,-limit,limit);
 frag=vec4(c,1.);
}
`;
Forest.prototype.resetTemporal=function(){
 this.lastShot=null;
 this.release('historyA');this.release('historyB');
 if(!this.temporal)return;
 if(!this.P.resolve){
  this.P.resolve=new Pipeline(this.g,'travel samples',GLSL.screen,GLSL.resolve);
  this.P.present=new Pipeline(this.g,'reconstruction',GLSL.screen,GLSL.present)
 }
 this.target('historyA',this.width,this.height,0,false,true);
 this.target('historyB',this.width,this.height,0,false,true)
};
Forest.prototype.jittered=function(cam){
 const last=this.lastShot;
 let next={...cam,proj:cam.proj.slice(),base:cam};
 let j=SUBPIXELS[this.frame%8],x=j[0]/this.width,y=j[1]/this.height;
 let valid=this.frame>0&&last&&last.light===this.prevSun&&
  len(sub(last.cam.p,cam.p))<2.4&&dot(last.cam.dir,cam.dir)>.936&&
  abs(last.cam.proj[8]-cam.proj[8])<.095&&abs(last.cam.focusZ-cam.focusZ)<2.5&&
  abs(last.cam.exposure-cam.exposure)<.055;
 this.subpixel=[x,y];this.useHistory=!!valid;
 return offsetView(next,cam.proj[8]+2*x,cam.proj[9]+2*y)
};
Forest.prototype.temporalFinish=function(cam,u,d){
 let {g,buffers:B,P,shared:c}=this;
 let A=B.historyA,H=B.historyB,prev=this.lastShot;
 this.output(A);this.bind(6,H.c);
 P.resolve.use().each(c).each(u).each(d).each({photo:5,historyColor:6,grain:.0075,
  usable:this.useHistory?1:0,prevFrame:prev?.cam.m||I,prevCar:prev?.car||I,subpixel:this.subpixel});
 this.screen();
 this.lastShot={cam:cam.base,car:mm(cam.base.m,this.vehicle.body),light:this.prevSun};
 this.output(null);this.bind(6,A.c);
 P.present.use().each({invRes:u.invRes,screenBuffer:6,clarity:.56+.38*(1-(this.scaleFactor||1))});this.screen();
 B.historyA=H;B.historyB=A
};

// In a saved still a shutter holds a single simulation instant. Integrate
// the coverage, materials, fog, contact shadows and depth-of-field of each
// subpixel separately. The moving world, light maps and mirrors are shared.
const SHUTTER_4=[[-.375,-.125],[.125,-.375],[.375,.125],[-.125,.375]];
const SHUTTER_8=[[-7,3],[-5,-5],[-3,7],[-1,-1],[1,-7],[3,1],[5,5],[7,-3]].map(p=>p.map(x=>x/16));
GLSL.develop=GLSL.finish.slice(0,GLSL.finish.indexOf('void main()'))+`
uniform int hdrPlate;
void main(){
 vec3 color=texture(photo,vUV).rgb;
 if(hdrPlate==1)color=curve(color*.927);
`+GLSL.finish.slice(GLSL.finish.indexOf(' color=pow(color,vec3(.45455));'));
Forest.prototype.addSample=function(c,u,d){
 const {P,g,buffers:B,sampleNo:i}=this;
 this.output(B.negative);
 if(i){
  g.enable(g.BLEND);
  g.blendColor(0,0,0,1/(i+1));g.blendFunc(g.CONSTANT_ALPHA,g.ONE_MINUS_CONSTANT_ALPHA)
 }
 P.expose.use().each(c).each(u).each(d).each({photo:5,bladeAngle:i*2.399963,linearTarget:this.hdr?1:0});
 this.screen();g.disable(g.BLEND)
};
Forest.prototype.expose=function(cam){
 const {P,g,width:w,height:h}=this;
 if(!P.expose){
  P.expose=new Pipeline(g,'open shutter',GLSL.screen,GLSL.finish,'#define CAMERA_SAMPLE\n');
  P.develop=new Pipeline(g,'develop still',GLSL.screen,GLSL.develop)
 }
 const points=this.captureSamples===8?SHUTTER_8:SHUTTER_4;
 try{
  let film=this.buffers.negative;
  if(!film||film.w!==w||film.h!==h)film=this.target('negative',w,h);
  const before=this.detailTriangles;
  for(let i=0;i<points.length;i++){
   const [x,y]=points[i];
   const subview=offsetView({...cam,proj:cam.proj.slice()},cam.proj[8]+2*x/w,cam.proj[9]+2*y/h);
   this.sampleNo=i;this.detailTriangles=before;
   this.shared.shutterPhase=((i*5)%points.length)/points.length;
   g.depthMask(true);g.disable(g.BLEND);g.disable(g.CULL_FACE);
   this.eye(subview)
  }
  this.output(null);this.bind(5,film.c);
  P.develop.use().each(this.shared).each({photo:5,hdrPlate:this.hdr?1:0,grain:.0048});this.screen()
 }finally{
  g.disable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);
  this.shared.shutterPhase=0;
  if(!this.keepFilm)this.release('negative')
 }
};
