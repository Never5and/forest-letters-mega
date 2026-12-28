// Distinct world-space, depth-tested precipitation. Coordinates wrap in a
// volume with a soft border; a stopped vehicle still sees individual flakes.
GLSL.flurry=`
layout(location=0) in vec4 seed;
uniform mat4 VP,lm1;
uniform vec3 focus,observer,cameraRight;
uniform float tick,pixelScale,lightingMode;
uniform int climate;
out vec4 tint;
out vec2 uv;
out vec3 shadowCoord;
void main(){
 float h=seed.w;
 float k=seed.x*73.16+seed.z*56.;
 vec3 extent=vec3(47.,18.,47.);
 vec3 p=seed.xyz*extent;
 bool snow=climate==3;
 float flow=snow?.183:1.071;
 vec3 vel=snow?vec3(.196+.563*h,-.525-.968*h,.267):vec3(-1.977,-9.78-4.14*h,.86);
 p+=tick*vel;
 if(snow){
  p.x+=sin(tick*.73+k)*.467+.153*sin(tick*1.65+h*28.);
  p.z+=cos(tick*.41+k)*.38;
 }
 vec3 middle=focus+vec3(0.,4.81,0.);
 vec3 clip=(fract((p-middle)/extent+.5)-.5);
 p=clip*extent+middle;
 float fade=1.-smoothstep(.342,.499,max(max(abs(clip.x),abs(clip.z)),abs(clip.y)));
 float d=length(p-observer);
 fade*=smoothstep(1.8,5.31,d)*(1.-smoothstep(24.,35.,d));
 if(snow){
  float z=dot(p-observer,p-observer);
  float size=.005+pow(h,2.39)*.028;
  float diameter=pixelScale*size/max(1.,d);
  float opacity=(.232+.49*h)*sat(diameter)*(.52+lightingMode*.49);
  tint=vec4(mix(vec3(.795,.902,1.12),vec3(1.12,1.18,1.331),h),opacity*fade);
  gl_PointSize=clamp(diameter,1.,19.);
  uv=vec2(0.);
 }else{
  float v=float(gl_VertexID>>1);
  float u=float((gl_VertexID&1)*2-1);
  float width=min(.017,.0035+.72*d/pixelScale);
  p+=cameraRight*width*u+vel*(.012+.025*h)*v;
  uv=vec2(u,v);
  float streak=(.18+.44*h)*(.57+.32*lightingMode)*smoothstep(.046,.256,p.y);
  tint=vec4(mix(vec3(.362,.602,.867),vec3(.822,.566,.397),.5+.5*sin(k))*1.19,streak*fade);
  gl_PointSize=1.;
 }
 gl_Position=VP*vec4(p,1.);
 shadowCoord=(lm1*vec4(p,1.)).xyz*.5+.5;
}
`;
GLSL.speck=`
in vec4 tint;
in vec2 uv;
in vec3 shadowCoord;
uniform sampler2DShadow shadow1;
uniform int climate;
out vec4 frag;
void main(){
 if(climate==3){
  vec2 coord=gl_PointCoord*2.-1.;float d=dot(coord,coord);
  float alpha=1.-smoothstep(.008,.993,d);
  float vis=texture(shadow1,shadowCoord);
  frag=vec4(tint.rgb*(.719+vis*.458),tint.a*alpha);
 }else{
  float softness=(1.-abs(uv.x))*(.261+.739*uv.y);
  frag=vec4(tint.rgb,tint.a*softness);
 }
}
`;
class Weather{
 constructor(r){
  const g=this.g=r.g;
  this.vao=g.createVertexArray();this.vbo=g.createBuffer();this.r=r;
  this.P=r.P.precip||(r.P.precip=new Pipeline(g,'precipitation',GLSL.flurry,GLSL.speck));
  const R=rnd(6770+MAP),seeds=mat(4*18000);
  for(let i=0;i<seeds.length;i++)seeds[i]=R();
  g.bindVertexArray(this.vao);g.bindBuffer(g.ARRAY_BUFFER,this.vbo);
  g.bufferData(g.ARRAY_BUFFER,seeds,g.STATIC_DRAW);
  g.enableVertexAttribArray(0);g.vertexAttribPointer(0,4,g.FLOAT,false,16,0);
  if(MAP===NIGHT)g.vertexAttribDivisor(0,1);
  g.bindVertexArray(null)
 }
 draw(cam,car,l){
  const g=this.g,r=this.r;
  g.bindVertexArray(this.vao);
  this.P.use().each(l).each({VP:cam.m,observer:cam.p,cameraRight:cam.right,pixelScale:r.height*cam.proj[5]});
  g.enable(g.BLEND);g.depthMask(false);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);
  if(MAP===WINTER)g.drawArrays(g.POINTS,0,l.lightingMode?12900:3900);
  if(MAP===NIGHT)g.drawArraysInstanced(g.TRIANGLE_STRIP,0,4,l.lightingMode?17500:9600);
  g.depthMask(true);g.disable(g.BLEND);g.bindVertexArray(null)
 }
 drop(){this.g.deleteVertexArray(this.vao);this.g.deleteBuffer(this.vbo)}
}
