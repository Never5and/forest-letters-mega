// A permanent 2.5 cm atlas along the full road, in twelve overlapping pages.
// Each rolling wheel sweeps a ribbon from its previous contact point. The
// minimum height is retained at crossings, even in reverse or after turning.
GLSL.trackVertex='layout(location=0) in vec4 imprint; out vec2 path; void main(){gl_Position=vec4(imprint.xy*2.-1.,0.,1.);path=imprint.zw;}';
GLSL.trackInk=`
in vec2 path;
out vec4 frag;
void main(){
 float k=abs(path.x);
 float groove=abs(fract(path.y*6.38+k*.675+step(0.,path.x)*.21)-.5);
 float tread=smoothstep(.041,.181,groove);
 float lateral=smoothstep(.021,.097,abs(k-.338))*smoothstep(.015,.081,abs(k-.119));
 float contact=(.716+.271*tread*lateral-.032*(1.-lateral))*(1.-smoothstep(.477,.639,k));
 float raise=.215*smoothstep(.474,.727,k)*(1.-smoothstep(.75,1.,k));
 frag=vec4(max(contact,raise),0.,0.,1.);
}
`;
GLSL.track=`
uniform highp sampler2D trackField;
vec2 trackUV(vec2 coords){
 float s=coords.y+10.;
 float page=clamp(floor(s*.025),0.,11.);
 return (vec2(mod(page,6.),floor(page/6.))+vec2((coords.x+8.)/16.,(s-40.*page+1.)/42.))/vec2(6.,2.);
}
float rutHeight(float mask){
 float edge=smoothstep(.008,.209,mask)*(1.-smoothstep(.215,.394,mask));
 float pressure=smoothstep(.235,.804,mask);
 return edge*.371-pressure*(.642+.367*mask);
}
`;
class WheelMarks{
 constructor(r){
  const g=this.g=r.g;this.r=r;
  let density=g.getParameter(g.MAX_TEXTURE_SIZE)>=4096?40:20;
  this.w=96*density;this.h=84*density;
  this.buf=mat(96*8);this.n=0;
  this.program=r.P.contact||(r.P.contact=new Pipeline(g,'track contact',GLSL.trackVertex,GLSL.trackInk));
  this.vao=g.createVertexArray();this.vbo=g.createBuffer();
  g.bindVertexArray(this.vao);g.bindBuffer(g.ARRAY_BUFFER,this.vbo);
  g.enableVertexAttribArray(0);g.vertexAttribPointer(0,4,g.FLOAT,false,16,0);
  g.bindVertexArray(null);
  const t=this.tex=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);
  for(let k of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,k,g.LINEAR);
  for(let k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE);
  g.texStorage2D(g.TEXTURE_2D,1,g.R8,this.w,this.h);
  this.f=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,this.f);
  g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,this.tex,0);
  if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw Error('Wheel marks');
  this.reset()
 }
 reset(){
  const g=this.g;
  this.n=0;this.last=[];this.total=0;
  g.bindFramebuffer(g.FRAMEBUFFER,this.f);g.colorMask(true,true,true,true);
  g.clearBufferfv(g.COLOR,0,new Float32Array(4));
  g.bindFramebuffer(g.FRAMEBUFFER,null)
 }
 drop(){
  const g=this.g;g.deleteBuffer(this.vbo);g.deleteVertexArray(this.vao);
  g.deleteTexture(this.tex);g.deleteFramebuffer(this.f)
 }
 step(car){
  for(let i=0;i<4;i++){
   const a=car.axles[i],x=a[12],s=-a[14],u=a[0],v=-a[2],prev=this.last[i];
   const half=car.spec.key==='l9'?.249:car.spec.key==='i6'?.223:.232;
   if(!prev||abs(s-prev.s)+abs(x-prev.x)>2.1){
    const stamp=this.last[i]={x,s,u,v,l:0};
    for(let page=max(0,floor((s+9.35)/40));page<=min(11,floor((s+10.65)/40));page++)this.imprint(stamp,stamp,page,half,1);
    continue
   }
   const ds=s-prev.s,dx=x-prev.x,dist=hypot(ds,dx);
   if(dist<.009)continue;
   let direction=ds*u-dx*v<0?-1:1,l=prev.l+dist*direction;
   const point=this.last[i]={x,s,u,v,l};
   const from=max(0,floor((min(s,prev.s)+9.35)/40)),to=min(11,floor((max(s,prev.s)+10.65)/40));
   for(let page=from;page<=to;page++)this.imprint(prev,point,page,half,direction);
   this.total+=dist
  }
 }
 imprint(a,b,page,half,direction){
  if(this.n+24>this.buf.length){let copy=mat(this.buf.length*2);copy.set(this.buf);this.buf=copy}
  let offset=page%6/6,row=floor(page/6)/2;
  // The contact patch extends both sides of the axle. Preserve the
  // longitudinal tread phase when travelling backwards and at standstill.
  let patch=.283*half*direction;
  let vtx=(p,edge,tip)=>{
   let s=p.s+p.v*half*edge+p.u*tip,x=p.x+p.u*half*edge-p.v*tip;
   this.buf[this.n++]=offset+(clamp(x-centre(s),-7.97,7.97)+8)/96;
   this.buf[this.n++]=row+clamp(s+11-page*40,.008,41.992)/84;
   this.buf[this.n++]=edge;this.buf[this.n++]=p.l+tip
  };
  vtx(a,-1,-patch);vtx(a,1,-patch);vtx(b,1,patch);vtx(a,-1,-patch);vtx(b,1,patch);vtx(b,-1,patch)
 }
 flush(){
  if(!this.n)return;
  const g=this.g;
  this.r.output(this);g.disable(g.DEPTH_TEST);g.disable(g.CULL_FACE);
  g.enable(g.BLEND);g.blendEquation(g.MAX);g.blendFunc(g.ONE,g.ONE);
  g.bindVertexArray(this.vao);g.bindBuffer(g.ARRAY_BUFFER,this.vbo);
  g.bufferData(g.ARRAY_BUFFER,this.buf,g.STREAM_DRAW,0,this.n);
  // The persistent atlas can span 3840 by 3360. Update only the dirty
  // rectangles on a tile GPU, separating adjacent pages at the wrap seam.
  this.program.use();g.enable(g.SCISSOR_TEST);
  for(let i=0;i<this.n;){
   let j=i,x=this.buf[i],y=this.buf[i+1],a=x,b=y;
   do{
    const u=this.buf[j],v=this.buf[j+1];
    if(j>i&&j%24===0&&(abs(u-x)>.089||abs(v-y)>.116))break;
    x=min(x,u);a=max(a,u);y=min(y,v);b=max(b,v);j+=4
   }while(j<this.n);
   let l=floor(this.w*x)-1,t=floor(this.h*y)-1;
   g.scissor(l,t,ceil(this.w*a)+2-l,ceil(this.h*b)+2-t);
   g.drawArrays(g.TRIANGLES,i/4,(j-i)/4);
   i=j
  }
  g.disable(g.SCISSOR_TEST);this.n=0;
  g.bindVertexArray(null);g.disable(g.BLEND);g.blendEquation(g.FUNC_ADD);
  g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA)
 }
}
