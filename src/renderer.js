class Pipeline{
 constructor(gl,label,vsrc,fsrc,flags=''){
  this.g=gl;this.p=gl.createProgram();this.loc={};this.label=label;
  this.cache=Object.create(null);
  // Queue both stages and link without synchronously waiting on each
  // individual shader. Locations are resolved once linking has finished.
  this.stages=[];
  for(let [type,code] of [[gl.VERTEX_SHADER,vsrc],[gl.FRAGMENT_SHADER,fsrc]]){
   const shader=gl.createShader(type);
   gl.shaderSource(shader,GLSL.head+flags+code);gl.compileShader(shader);
   gl.attachShader(this.p,shader);this.stages.push(shader)
  }
  gl.linkProgram(this.p)
 }
 finish(){
  if(!this.stages)return;
  const gl=this.g;
  if(!gl.getProgramParameter(this.p,gl.LINK_STATUS)){
   const info=this.stages.map(s=>gl.getShaderInfoLog(s)).join('\n');
   throw new Error(this.label+'  '+info+' '+gl.getProgramInfoLog(this.p))
  }
  for(let shader of this.stages){
   gl.detachShader(this.p,shader);gl.deleteShader(shader)
  }
  this.stages=null;
  const count=gl.getProgramParameter(this.p,gl.ACTIVE_UNIFORMS);
  for(let i=0;i<count;i++){
   let q=gl.getActiveUniform(this.p,i),key=q.name.replace('[0]','');
   this.loc[key]=[gl.getUniformLocation(this.p,q.name),q.type]
  }
 }
 use(){if(this.stages)this.finish();this.g.useProgram(this.p);return this}
 set(k,v){
  let l=this.loc[k];if(!l)return this;
  if(typeof v==='number'){if(this.cache[k]===v)return this;this.cache[k]=v}
  const g=this.g,x=l[0],t=l[1];
  if(t===g.FLOAT)g.uniform1f(x,v);
  else if(t===g.FLOAT_VEC3)g.uniform3fv(x,v);
  else if(t===g.FLOAT_VEC4)g.uniform4fv(x,v);
  else if(t===g.FLOAT_VEC2)g.uniform2fv(x,v);
  else if(t===g.FLOAT_MAT4)g.uniformMatrix4fv(x,false,v);
  else if(t===g.FLOAT_MAT3)g.uniformMatrix3fv(x,false,v);
  else g.uniform1i(x,v);
  return this
 }
 each(o){for(let key in o)this.set(key,o[key]);return this}
}
const surfacePatterns=new WeakMap();
class Geometry{
 constructor(g,data,instances=null){
  this.g=g;this.vao=g.createVertexArray();
  g.bindVertexArray(this.vao);this.count=data.i.length;
  this.type=data.i.BYTES_PER_ELEMENT===4?g.UNSIGNED_INT:g.UNSIGNED_SHORT;
  this.v=g.createBuffer();
  const key=this.pattern=data.pattern;
  let upload=true;
  if(key){
   let entries=surfacePatterns.get(g);
   if(!entries){entries=new Map();surfacePatterns.set(g,entries)}
   let cached=entries.get(key);
   if(cached){
    if(cached.count!==this.count||cached.type!==this.type)throw Error('Surface pattern mismatch');
    this.e=cached.e;cached.refs++;upload=false
   }else{
    this.e=g.createBuffer();entries.set(key,{e:this.e,count:this.count,type:this.type,refs:1})
   }
  }else this.e=g.createBuffer();
  g.bindBuffer(g.ARRAY_BUFFER,this.v);g.bufferData(g.ARRAY_BUFFER,data.a,g.STATIC_DRAW);
  this.attrib=data.attrib;
  if(data.starts)this.patches={starts:data.starts,boxes:data.boxes,counts:new Int32Array(data.starts.length),offsets:new Int32Array(data.starts.length),size:data.i.BYTES_PER_ELEMENT};
  if(this.attrib){
   const groups=this.attrib.groups||[[0,this.count]];
   this.spans=[];let offset=0;
   for(let [base,count] of groups){
    const vao=this.spans.length?g.createVertexArray():this.vao;
    g.bindVertexArray(vao);g.bindBuffer(g.ARRAY_BUFFER,this.v);
    g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,this.e);
    this.spans.push([vao,count,offset]);offset+=count*data.i.BYTES_PER_ELEMENT;
    for(let [a,n,type,norm,off] of [[0,3,g.UNSIGNED_SHORT,true,0],[1,2,g.SHORT,true,6],[2,2,g.UNSIGNED_SHORT,true,10],[3,2,g.UNSIGNED_BYTE,false,14]]){
    g.enableVertexAttribArray(a);g.vertexAttribPointer(a,n,type,norm,16,off+base*16)
    }
   }
  }else if(data.planeXZ){
   g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,8,0)
  }else for(let [a,n,off] of [[0,3,0],[1,3,12],[2,2,24],[3,4,32]]){
   g.enableVertexAttribArray(a);g.vertexAttribPointer(a,n,g.FLOAT,false,48,off)
  }
  g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,this.e);if(upload)g.bufferData(g.ELEMENT_ARRAY_BUFFER,data.i,g.STATIC_DRAW);
  if(instances){
   this.inst=g.createBuffer();this.list=instances;
   this.buf=mat(max(12,instances.length*12));this.live=0;
   g.bindBuffer(g.ARRAY_BUFFER,this.inst);g.bufferData(g.ARRAY_BUFFER,this.buf.byteLength,g.DYNAMIC_DRAW);
   for(let j=0;j<3;j++){
    g.enableVertexAttribArray(j+4);g.vertexAttribPointer(j+4,4,g.FLOAT,false,48,j*16);g.vertexAttribDivisor(j+4,1)
   }
  }
  g.bindVertexArray(null)
 }
 setInstances(b,n){
  let g=this.g;
  if(!n)return;
  g.bindBuffer(g.ARRAY_BUFFER,this.inst);
  g.bufferSubData(g.ARRAY_BUFFER,0,b,0,n*12)
 }
 draw(n=1){
  const g=this.g;
  if(this.spans?.length>1){
   for(let span of this.spans){g.bindVertexArray(span[0]);g.drawElements(g.TRIANGLES,span[1],this.type,span[2])}
   return
  }
  g.bindVertexArray(this.vao);
  if(this.inst)g.drawElementsInstanced(g.TRIANGLES,this.count,this.type,0,n);
  else g.drawElements(g.TRIANGLES,this.count,this.type,0)
 }
 drop(){
  const g=this.g;
  g.deleteBuffer(this.v);
  if(this.pattern){
   let entries=surfacePatterns.get(g);
   if(--entries.get(this.pattern).refs===0){g.deleteBuffer(this.e);entries.delete(this.pattern)}
  }else g.deleteBuffer(this.e);
  if(this.inst)g.deleteBuffer(this.inst);
  if(this.spans)for(let j=1;j<this.spans.length;j++)g.deleteVertexArray(this.spans[j][0]);
  g.deleteVertexArray(this.vao)
 }
}
// Heights, longitudinal centres and half widths in metres from the vehicle
// packs; the fourth component describes the bulb clusters near the ends.
const REAR_LED=[[1.109,2.594,.778,.39],[1.054,2.319,.835,.36],[1.164,2.502,.805,.37]];
const FRONT_LED=[[1.075,-2.228,.776,.92],[1.063,-1.776,.782,1.08],[1.05,-2.232,.856,1.07]];
class Forest{
 constructor(canvas,gl,quality){
  this.canvas=canvas;this.g=gl;
  this.multi=gl.getExtension('WEBGL_multi_draw');
  this.hdr=!!gl.getExtension('EXT_color_buffer_float');
  this.aniso=gl.getExtension('EXT_texture_filter_anisotropic');
  this.T={};this.P={};this.buffers={};this.width=this.height=0;this.quality=min(quality,2);this.original=quality===3;
  this.stats={};this.land=new Map();this.probeTime=-1;this.probeCentre=[1e5,0,0];this.farCentre=[1e5,0,0];this.phase=0;
  this.frame=0;
  this.draws=0;this.tris=0;
 }
 topography(field){
  if(MAP===COAST)return shoreAtlas(this,field);
  const g=this.g,W=288,H=1136;
  let t=this.T.heights=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);
  g.texImage2D(g.TEXTURE_2D,0,g.R32F,W,H,0,g.RED,g.FLOAT,field);
  let filter=g.getExtension('OES_texture_float_linear')?g.LINEAR:g.NEAREST;
  for(let k of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,k,filter);
  for(let k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE)
 }
 palette(colors,finish){
  if(this.T.palette)this.g.deleteTexture(this.T.palette);
  const g=this.g,t=this.T.palette=g.createTexture(),bytes=new Uint8Array(4*colors.length);
  colors.forEach((x,i)=>{let c=parseInt(x,16);bytes.set([(c>>16)&255,(c>>8)&255,c&255,finish?finish[i]:255],4*i)});
  g.bindTexture(g.TEXTURE_2D,t);
  g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,colors.length,1,0,g.RGBA,g.UNSIGNED_BYTE,bytes);
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.NEAREST);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.NEAREST)
 }
 bind(slot,t,cube=false){
  let g=this.g;
  g.activeTexture(g.TEXTURE0+slot);g.bindTexture(cube?g.TEXTURE_CUBE_MAP:g.TEXTURE_2D,t)
 }
 target(name,w,h,depth=0,mip=false,low=false){
  let g=this.g;
  this.release(name);
  let q=this.buffers[name]={f:g.createFramebuffer(),w,h};
  g.bindFramebuffer(g.FRAMEBUFFER,q.f);
  function blank(isZ,shadow,hdr){
   let t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);
   g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);
   g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
   let filter=isZ&&!shadow?g.NEAREST:g.LINEAR;
   g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,filter);
   g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,mip&&!isZ?g.LINEAR_MIPMAP_LINEAR:filter);
   let format=isZ?g.DEPTH_COMPONENT24:hdr?g.RGBA16F:g.RGBA8;
   g.texStorage2D(g.TEXTURE_2D,mip&&!isZ?1+floor(Math.log2(max(w,h))):1,format,w,h);
   if(shadow){
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_COMPARE_MODE,g.COMPARE_REF_TO_TEXTURE);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_COMPARE_FUNC,g.LEQUAL)
   }
   g.framebufferTexture2D(g.FRAMEBUFFER,isZ?g.DEPTH_ATTACHMENT:g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);
   return t
  }
  if(depth!==2)q.c=blank(false,false,this.hdr&&!low);
  if(depth>0)q.z=blank(true,depth===2,false);
  if(depth===2){g.drawBuffers([g.NONE]);g.readBuffer(g.NONE)}
  if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw Error('Framebuffer '+name);
  g.bindFramebuffer(g.FRAMEBUFFER,null);return q
 }
 release(key){
  const g=this.g,q=this.buffers[key];if(!q)return;
  if(q.c)g.deleteTexture(q.c);if(q.z)g.deleteTexture(q.z);
  g.deleteFramebuffer(q.f);delete this.buffers[key]
 }
 multisample(w,h){
  this.dropSamples(this.ms);this.ms=null;
  if(this.photoSampling||this.temporal||this.quality!==2||w*h>3900000&&(!this.nativeCapture||w*h>6100000))return;
  this.ms=this.sampleLayer(w,h)
 }
 dropSamples(old){
  if(!old)return;
  const g=this.g;
  g.deleteFramebuffer(old.f);g.deleteRenderbuffer(old.c);g.deleteRenderbuffer(old.z)
 }
 sampleLayer(w,h){
  const g=this.g;
  let target=null;
  let format=this.hdr?g.RGBA16F:g.RGBA8;
  let samples=g.getInternalformatParameter(g.RENDERBUFFER,format,g.SAMPLES);
  if(!samples.includes(4)||!g.getInternalformatParameter(g.RENDERBUFFER,g.DEPTH_COMPONENT24,g.SAMPLES).includes(4))return null;
  let f=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,f);
  function attach(id,k){
   let r=g.createRenderbuffer();g.bindRenderbuffer(g.RENDERBUFFER,r);
   g.renderbufferStorageMultisample(g.RENDERBUFFER,4,k,w,h);
   g.framebufferRenderbuffer(g.FRAMEBUFFER,id,g.RENDERBUFFER,r);return r
  }
  let c=attach(g.COLOR_ATTACHMENT0,format),z=attach(g.DEPTH_ATTACHMENT,g.DEPTH_COMPONENT24);
  if(g.checkFramebufferStatus(g.FRAMEBUFFER)===g.FRAMEBUFFER_COMPLETE)target={f,c,z,w,h,samples:4};
  else{g.deleteFramebuffer(f);g.deleteRenderbuffer(c);g.deleteRenderbuffer(z)}
  g.bindFramebuffer(g.FRAMEBUFFER,null);return target
 }
 newLight(){
  const g=this.g,level=this.quality,N=[1024,1536,2048][level],M=[1024,1536,2048][level];
  this.target('near',N,N,2);this.target('far',M,M,2);
  const dynamic=[768,1024,1536][level];
  this.target('work',N,N,2);this.target('carDepth',dynamic,dynamic,2);this.baking=null;
  this.texels=[1.33/N,1.02/M];
  this.prepareCube();
  this.farCentre=[1e6,0,0];this.probeCentre=[1e6,0,0];this.prevSun=0;this.frame=0;
 }
 prepareCube(){
  const g=this.g,level=this.quality;
  const size=(MAP===NIGHT?(this.eco?[96,160,224]:[128,192,320]):[96,160,224])[level];
  const city=MAP===NIGHT;
  if(this.buffers.cube?.w===size&&this.cityProbe===city)return;
  this.cityProbe=city;this.probeJob=null;this.readyCube=false;
  this.dropSamples(this.glassMS);this.glassMS=city&&level>0?this.sampleLayer(size,size):null;
  this.release('cubeOld');this.release('cubeNext');
  for(const key of city?['cube']:['cube','cubeOld','cubeNext']){
  let cube=this.target(key,size,size,1);
  g.deleteTexture(cube.c);cube.c=g.createTexture();
  g.bindTexture(g.TEXTURE_CUBE_MAP,cube.c);
  g.texStorage2D(g.TEXTURE_CUBE_MAP,1+floor(Math.log2(size)),this.hdr?g.RGBA16F:g.RGBA8,size,size);
  g.texParameteri(g.TEXTURE_CUBE_MAP,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);
  g.texParameteri(g.TEXTURE_CUBE_MAP,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
  g.texParameteri(g.TEXTURE_CUBE_MAP,g.TEXTURE_MAG_FILTER,g.LINEAR);
  g.texParameteri(g.TEXTURE_CUBE_MAP,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
  }
 }
 fit(fixedW=0,fixedH=0){
  let w=fixedW||innerWidth,h=fixedH||innerHeight,q=this.quality;
  if(this.buffers.near)this.prepareCube();
  let scale=fixedW?1:window.N5Display.best&&q===2?window.N5Display.density():min([1,1.25,1.75][q],window.N5Display.density(undefined,false),sqrt([930000,1850000,3456000][q]/(w*h)));
  scale*=fixedW||window.N5Display.best?1:this.scaleFactor||1;
  w=max(4,round(w*scale/2)*2);h=max(4,round(h*scale/2)*2);
  const temporal=!!(this.eco&&q>0&&!this.nativeCapture);
  const sampling=this.captureSamples>1;
  if(w===this.width&&h===this.height&&temporal===this.temporal&&this.photoSampling===sampling)return;
  this.photoSampling=sampling;
  this.temporal=temporal;
  this.canvas.width=this.width=w;this.canvas.height=this.height=h;
  this.target('frame',w,h,1);
  this.multisample(w,h);
  let k=[.29,.4,.5][q];
  this.target('haze',floor(w*k),floor(h*k),0,false,true);
  this.target('photo',w,h,0,true);
  this.target('mirror',max(12,round(w*k)),max(12,round(h*k)),1,true);
  this.mirrorCam=null;this.resetTemporal()
 }
 output(b){
  const g=this.g;
  g.bindFramebuffer(g.FRAMEBUFFER,b?b.f:null);g.viewport(0,0,b?b.w:this.width,b?b.h:this.height)
 }
 fetchTerrain(s,initial=false){
  let idx=floor(s/CHUNK),added=0;
  const register=(j,far)=>{
   const key=j*2+Number(far);
   if(!this.land.has(key)){
    let data=this.supply?.get(key)||makeGround(j*CHUNK,far);
    this.supply?.delete(key);
    this.land.set(key,{j,far,geo:new Geometry(this.g,data)});added++
   }
  };
  for(let i=0;i<=10;i++){
   for(let j of (i?[idx+i,idx-i]:[idx])){
    if(i<5)register(j,false);
    if(i<=10)register(j,true);
   }
  }
  for(let [key,o] of this.land)if(abs(o.j-idx)>(o.far?12:6)){o.geo.drop();this.land.delete(key)}
  this.lookAhead(idx)
 }
 solid(geo,n=1){
  geo.draw(n);this.draws+=geo.spans?.length||1;this.tris+=geo.count/3*n
 }
 screen(){
  const g=this.g;g.bindVertexArray(null);g.drawArrays(g.TRIANGLES,0,3);this.draws++
 }
 depths(cam){
  return {range:[cam.near,cam.far],res:[this.width,this.height],invRes:[1/this.width,1/this.height],rays:mat([...mul(cam.right,1/cam.proj[0]),...mul(cam.up,1/cam.proj[5]),...mad(mad(cam.dir,cam.right,cam.proj[8]/cam.proj[0]),cam.up,cam.proj[9]/cam.proj[5])])}
 }
 lighting(game){
  let t=game.light||0;
  if(MAP){routeLight(this,t);return}this.skyKey=t?'canopy':'sky';
  this.sun=unit(vlerp([.414,.745,-.883],[-.645,.59,-.756],t));
  this.sunColor=vlerp([4.15,3.467,2.212],[2.41,1.44,.762],t);
  this.skyColor=vlerp([.526,.59,.676],[.488,.602,.833],t);
  this.sunGlow=vlerp([1.17,.951,.647],[1.22,.699,.376],t);
 }
 anchor(p,size,map){
  const sun=this.sun,bz=sun,bx=unit(cross(up,bz)),by=cross(bz,bx);
  let snap=size*2/map.w;
  // Snap only in the two dimensions of the shadow image. The depth
  // transform is independent of the moving tile, including its bias. A
  // 24-bit, 840 m interval covers all four roads at < 0.051 mm per step.
  let tx=round(dot(bx,p)/snap),ty=round(dot(by,p)/snap);
  let z0=-.5*END*sun[2];
  return mat([bx[0]/size,by[0]/size,-bz[0]/420,0,
              bx[1]/size,by[1]/size,-bz[1]/420,0,
              bx[2]/size,by[2]/size,-bz[2]/420,0,
              -2*tx/map.w,-2*ty/map.h,z0/420,1])
 }

 // A pass keeps its own camera, visibility mask and texture bindings. All plants of a species share one draw.
 drawForest(cam,pass,VP){
  const g=this.g,low=pass>0,ref=pass===2;
  const C=cam.p,quality=this.quality,planes=frustum(VP);
  let P=this.P.plants;
  const masked=pass===0&&!!this.ms;
  if(masked)g.enable(g.SAMPLE_ALPHA_TO_COVERAGE);
  this.bind(13,this.T.heights||this.T.noise);P.use().each(this.shared).each({maskEdges:masked?1:!pass&&this.photoSampling?2:0,elevation:13,VP,observer:C,pass,albedo:5,nMap:6,moss:7,mossN:8,crystals:9,flakeN:10});
  this.bind(9,this.T.powder||this.T.noise);this.bind(10,this.T.powdern||this.T.noise);
  this.bind(7,this.T.velvet||this.T.noise);this.bind(8,this.T.needles||this.T.velvetn||this.T.noise);
  let prev='',kind=-1;
  let guide=C;
  for(let o of this.objects){
   let mesh=o.geo,k=o.kind,name=o.name,rad=o.r;
   if(pass===1&&name==='iceLake'||pass&&o.closeLayer)continue;
   if(ref&&(o.dist<40||k===1||k===2))continue;
   if(pass===1&&(o.dist<25||o.atlas==='shrub'||o.atlas==='root'))continue;
   let dist=o.dist*([.72,.88,1][quality]);
   if(ref)dist=min(dist, k===3||k===4?45:22);
   if(pass===1)dist=min(dist,k===3||k===4?68:30);
   let n=0,list=mesh.list,r=mesh.buf,len=list.length,lim=dist+(o.tree?13:20),start=0,last=len;
   const inst=o.instData;
   while(start<last){let m=(start+last)>>1;if(list[m][2]>guide[2]+lim)start=m+1;else last=m}
   if(o.bridge||o.name==='fence'||rad>100)start=0;
   if(name==='letter'&&(this.note<.001||this.note>=1.))continue;
   for(let j=start;j<len;j++){
    const src=j*12;
    let x=inst[src]-guide[0],y=inst[src+1]-guide[1],z=inst[src+2]-guide[2];
    if(z< -lim&&!o.bridge&&rad<100)break;
    if(!o.skipBounds&&outside(planes,o.box,j*6))continue;
    if(name==='fence'){
     if(this.s<171)continue;
     x=0;z=0;y=0
    }
    if(o.bridge){x=centre(BR)-guide[0];z=-BR-guide[2];y=-guide[1]}
    let radius=o.radii[j];
    let d2=x*x+z*z,cut=0;
    if(rad>100){d2=0}
    if(d2>(dist+radius)*(dist+radius))continue;
    {
     if(pass===0&&!o.bridge&&rad<100&&name!=='fence'&&name!=='house'&&name!=='inbox'&&name!=='letter'&&name!=='drift'&&d2<320){
      const h=this.focus[1]+.88,dv0=this.focus[0]-C[0],dv1=h-C[1],dv2=this.focus[2]-C[2];
      let s=(x*dv0+z*dv2)/max(.1,dv0*dv0+dv2*dv2);
      if(s>-.81&&s<1.075){
       let lateral=sqrt((x-dv0*s)**2+(z-dv2*s)**2);
       let margin=o.tree?inst[src+4]*1.32+min(3,1.16+.134*sqrt(d2)):1.+.86*radius;
       if(lateral<margin+.88){
        let shield=smooth(-.81,-.42,s)*smooth(1.075,.876,s);
        let vertical=o.tree?1:smooth(-.43,.08,inst[src+1]+radius*.77-C[1]-dv1*clamp(s)+.95)*smooth(3.5,2.44,inst[src+1]-radius-C[1]);
        cut=shield*vertical*smooth(margin+.88,margin-.067,lateral);
        if(cut>.998)continue
       }
      }
     }
     if(k===1&&d2<radius*radius*.33&&inst[src+1]+inst[src+5]*.4>guide[1]-.42)continue;
    }
    if((k===1||k===2||k===0)&&!o.bridge&&o.dist<70&&d2>sqnum((low?22:40)*min(1.36,radius+.31)))continue;
    if(quality===0&&k===1&&d2>200&&j%3===0)continue;
    if(name==='letter'){
     let t=this.note,early=smooth(.0,.24,t),u=smooth(.018,.931,t),end=smooth(.72,1,t),e=sin(PI*t),s=early*mix(1.24,.413,end);
     let dist=1.34-smooth(.774,1,t)*1.18;
     let dest=MAP?this.worldSpec.mail:[centre(END)+3.63-sin(.72)*dist,2.547,-END-1.9+cos(.72)*dist];
     let pos=vlerp(add(this.focus,[.7,1.47,.11]),dest,u);
     pos[1]+=2.38*e*e;pos[0]+=.32*sin(t*6.28);
     r.set([...pos,-.72+.41*e+.61*sin(TAU*t),s,s,s,99,1,1,1,1],n*12);
    }else{
     let dest=n*12;
     for(let k=0;k<12;k++)r[dest+k]=inst[src+k]
    }
    if(pass===0&&!o.bridge&&rad<100&&name!=='fence'&&name!=='letter'){
     let edge=dist+radius;
     if((k===1||k===2||k===0)&&o.dist<70)edge=min(edge,40*min(1.36,radius+.31));
     let edgeStart=edge-min(edge*.22,7.5);
     if(d2>edgeStart*edgeStart)cut=max(cut,smooth(edgeStart,edge,sqrt(d2)));
    }
    if(cut>0)r[n*12+11]+=min(.499,cut*.5);
    n++;
   }
   if(!n)continue;
   if(o.atlas!==prev){
    this.bind(5,this.T[o.atlas]||this.T.boards||this.T.noise);
    this.bind(6,this.T[o.atlas+'n']||this.T.walln||this.T.barkn||this.T.boardsn||this.T.noise);
    prev=o.atlas
   }
   if(kind!==k){P.set('kind',k);kind=k}
   if(o.closeLayer)this.detailTriangles+=mesh.count/3*n;
   mesh.setInstances(r,n);this.solid(mesh,n)
  }
  if(masked)g.disable(g.SAMPLE_ALPHA_TO_COVERAGE)
 }
 drawLand(cam,pass,VP){
  const g=this.g,cast=pass>=3;
  let P=cast?this.P.castLand:this.P.ground;
  if(!cast&&MAP)this.routeSoil(cam,pass,VP);
  else{
  if(!cast){
   let names=['loam','loamn','debris','debrisn','litter','littern','velvet','velvetn'];
   names.forEach((key,i)=>this.bind(i+5,this.T[key]))
  }
  P.use().each(this.shared).each({VP,observer:cam.p,pass,albedo:5,nMap:6,humus:7,humusN:8,litter:9,litterN:10,moss:11,mossN:12});
  }
  let j0=floor(this.s/CHUNK),planes=frustum(VP);
  for(let [key,o] of this.land){
   let d=abs(o.j-j0);
   if(d>10||o.far!==(d>=4))continue;
   let z=-CHUNK*(o.j+.5)-cam.p[2];
   if(pass===3&&d>2||pass===2&&d>3||pass===1&&d>4)continue;
   if(!cast&&abs(cam.dir[2])>.59&&abs(z)>22&&z*cam.dir[2]<0)continue;
   this.visibleGround(o.geo,planes)
  }
 }
 world(cam,pass,buffer){
  let g=this.g,B=this.buffers,T=this.T;
  this.output(buffer);
  g.clear(g.DEPTH_BUFFER_BIT);g.disable(g.DEPTH_TEST);
  this.bind(0,T[this.skyKey]);this.bind(1,B.near.z);this.bind(2,B.far.z);this.bind(3,T.noise);
  this.bind(4,pass===1?T.noise:B.mirror.c);
  this.bind(14,pass===2?null:B.cube.c,true);
  (MAP?this.P.weatherSky:this.P.sky).use().each(this.shared).each(this.depths(cam)).set('skyAlpha',pass===2?0:1);this.screen();
  g.enable(g.DEPTH_TEST);
  if(pass!==1)this.drawLand(cam,pass,cam.m);
  this.drawForest(cam,pass,cam.m);
  if(this.extras)this.extras.render(cam,pass);
  if(pass===0&&!MAP&&abs(BR-this.s)<110){
   this.bind(5,this.T.debris);this.bind(13,this.T.heights);
   this.P.river.use().each(this.shared).each({VP:cam.m,observer:cam.p,pass,kind:8,elevation:13,albedo:5});
   g.vertexAttrib4f(4,0,0,0,0);g.vertexAttrib4f(5,1,1,1,0);g.vertexAttrib4f(6,1,1,1,0);
   this.solid(this.water)
  }
  if(pass!==2){
   const before=this.tris;
   this.drawCar(cam,pass,cam.m);
   if(!pass)this.carTriangles=this.tris-before;
   this.pals.draw(cam,pass)
  }
  if(pass===0){this.effects.draw(cam,this.vehicle,this.shared);this.weather?.draw(cam,this.vehicle,this.shared)}
 }
 // Previous rigid pose for a surface-space shutter. Never use stale motion
 // after cuts, rewinds, respawn, route changes or a high-resolution photograph.
 reflectionMotion(cam,tick){
  const a=this.lastReflection,body=this.vehicle.body;
  const dt=tick-(a?.tick||0);
  const valid=this.frame>0&&a&&a.map===MAP&&a.light===this.prevSun&&dt>0&&dt<.079&&
   len(sub(a.eye,cam.p))<2.35&&len(sub(this.focus,a.pos))<1.08&&dot(a.dir,cam.dir)>.965;
  const live=valid&&(!this.nativeCapture||this.keepFilm);
  this.frameSeconds=valid?mix(this.frameSeconds||1/60,clamp(dt,.008,.04),.11):1/60;
  this.shared.oldBody=live?mm(a.body,this.vehicle.inv):I;
  this.shared.oldView=live?[...a.eye,clamp(.00663/dt,.11,.402)]:[...cam.p,0];
  this.shared.shutterLimit=4.63/this.buffers.cube.w;
  // Camera jitter is intentionally absent from these matrices.
  this.lastReflection=this.nativeCapture&&!this.keepFilm?null:{tick,body:body.slice(),pos:this.focus.slice(),eye:cam.p.slice(),dir:cam.dir.slice(),map:MAP,light:this.prevSun}
 }
 cubeProbe(force){
  const g=this.g,B=this.buffers;
  if(MAP===NIGHT){this.extras.glass.update(this);return}
  // Daylight is largely static. Always present complete cubemaps: a finished
  // pair to interpolate between, and a third one being built out of sight.
  // Depth, shadows, wheels, the main colour pass and the eye still run live.
  const every=this.quality===0?2:1;
  const delta=len(sub(this.focus,this.probeCentre));
  const reset=force||!this.readyCube||delta>4.5;
  const take=(out,eye,id)=>{
   this.output(out);
   g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_CUBE_MAP_POSITIVE_X+id,out.c,0);
   this.world(cubeEye(eye,id),2,out);
   g.invalidateFramebuffer(g.FRAMEBUFFER,[g.DEPTH_ATTACHMENT])
  };
  const finish=out=>{this.bind(14,out.c,true);g.generateMipmap(g.TEXTURE_CUBE_MAP)};
  if(reset){
   const pos=add(this.focus,[0,1.42,0]);
   for(let i=0;i<6;i++)take(B.cube,pos,i);
   finish(B.cube);
   this.probeCentre=this.focus.slice();
   this.oldOrigin=this.origin=pos;this.readyCube=true;
   this.mixFrame=-99;this.probeJob=null;this.lastCube=this.frame
  }else if(this.frame%every===0){
   if(!this.probeJob&&(delta>.038||this.frame-this.lastCube>16)){
    // Account for the time to complete six faces plus half a blend.
    const lead=clamp(this.vehicle.v*(9*every-.5)*this.frameSeconds,-1.85,1.85);
    const pos=add(this.focus,[-sin(this.vehicle.yaw)*lead,1.42,-cos(this.vehicle.yaw)*lead]);
    this.probeJob={pos,start:this.focus.slice(),time:this.shared.tick,face:0}
   }
   const job=this.probeJob;
   if(job){
    const time=this.shared.tick;
    this.shared.tick=job.time;
    take(B.cubeNext,job.pos,job.face++);
    this.shared.tick=time;
    if(job.face===6){
     finish(B.cubeNext);
     const free=B.cubeOld;B.cubeOld=B.cube;B.cube=B.cubeNext;B.cubeNext=free;
     this.oldOrigin=this.origin;this.origin=job.pos;this.probeCentre=job.start;
     this.lastCube=this.mixFrame=this.frame;this.mixSpan=6*every;
     this.probeJob=null
    }
   }
  }
  this.shared.originA=this.oldOrigin;
  this.shared.originB=this.origin;
  this.shared.envMix=clamp((this.frame-this.mixFrame+1)/(this.mixSpan||6))
 }
 post(cam){
  const g=this.g,P=this.P,B=this.buffers,c=this.shared;
  g.disable(g.DEPTH_TEST);g.disable(g.BLEND);
  this.bind(7,B.frame.z);
  let u={...this.depths(cam),observer:cam.p,depthZ:7,quality:this.quality};
  this.output(B.haze);this.bind(9,B.frame.c);P.haze.use().each(c).each(u).set('litSurface',9);this.screen();
  this.output(B.photo);this.bind(8,B.haze.c);
  let d={focusZ:cam.focusZ,aperture:cam.aperture,tilt:cam.tilt,exposure:cam.exposure||1,closeFocus:cam.closeFocus??(cam.companion?1:0)};
  P.pre.use().each(c).each(u).each(d).each({veil:8,sceneColor:9});this.screen();
  this.output(null);this.bind(5,B.photo.c);g.generateMipmap(g.TEXTURE_2D);
  if(this.photoSampling){this.addSample(c,u,d);return}
  if(this.temporal){this.temporalFinish(cam,u,d);return}
  P.finish.use().each(c).each(u).each(d).each({photo:5,grain:.0113});this.screen()
 }
 eye(cam){
  const {g,buffers:B}=this;
  const prior=this.tris;
  if(this.temporal&&cam.base)this.shared.rasterPhase=[this.subpixel[0]*this.width,this.subpixel[1]*this.height];
  this.world(cam,0,this.ms||B.frame);
  this.mainTriangles=this.tris-prior-this.carTriangles;
  if(this.ms){
    g.bindFramebuffer(g.READ_FRAMEBUFFER,this.ms.f);g.bindFramebuffer(g.DRAW_FRAMEBUFFER,B.frame.f);
    g.blitFramebuffer(0,0,this.width,this.height,0,0,this.width,this.height,g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT,g.NEAREST);
    g.invalidateFramebuffer(g.READ_FRAMEBUFFER,[g.COLOR_ATTACHMENT0,g.DEPTH_ATTACHMENT])
  }
  this.post(cam);
 }
 render(cam,vehicle,time,config={},force=false){
  let g=this.g,B=this.buffers;
  this.tris=0;this.draws=0;this.detailTriangles=0;
  this.s=vehicle.s;this.vehicle=vehicle;this.note=smooth(.22,3.11,config.finishTime||0);this.focus=vehicle.p;
  if(!this.frame||config.light!==this.prevSun)force=true;
  this.prevSun=config.light;this.lighting(config);this.fetchTerrain(this.s);
  let bridge=MAP?0:smooth(27,11,abs(this.s-BR));
  const planeY=MAP===COAST||MAP===NIGHT?0:MAP===WINTER?-3.211:mix(this.focus[1]-.036,STREAM,bridge);
  if(this.traces){this.traces.step(vehicle);this.traces.flush()}
  this.effects.step(time,vehicle);
  this.shared={climate:MAP,rasterPhase:[0,0],shutterPhase:0,beacon:this.worldSpec?.beacon||zero,lightingMode:this.prevSun||0,waves:this.effects.waves,tick:time,note:this.note,focus:this.focus,vehicleInv:vehicle.inv,wheelPos:vehicle.wheelXYZ,head:config.head===false?0:1,braking:vehicle.brake||0,endLight:config.glow||.048,paintHue:config.paint||0,
    lightCol:this.sunColor,skyCol:this.skyColor,sunGlow:this.sunGlow,sun:this.sun,env:0,shadow1:1,shadow2:2,randTex:3,mirror:4,reflection:14,mirrorOn:this.quality>0||MAP===NIGHT?1:0,localProbe:1,planeY,texels:this.texels};
  if(MAP===NIGHT){
   this.extras.update(time);this.shared.tramLights=this.extras.headlights;
   this.shared.tailLine=REAR_LED[this.id];this.shared.frontLine=FRONT_LED[this.id];if(!cam.companion)cam=guardStreet(cam,this)
  }
  if(MAP===WINTER){
   let spots=this.warm||(this.warm=mat(24));spots.fill(0);
   const near=this.worldSpec.lights.filter(v=>abs(v[2]+this.s)<33).sort((a,b)=>abs(a[2]+this.s)-abs(b[2]+this.s));
   let far=min(33,near[6]?abs(near[6][2]+this.s):33);
   for(let i=0;i<min(6,near.length);i++){
    spots.set(near[i],4*i);
    spots[4*i+3]*=smooth(far,far-6.7,abs(near[i][2]+this.s))
   }
   this.shared.warmLights=spots
  }
  g.depthMask(true);g.disable(g.BLEND);g.disable(g.CULL_FACE);
  this.pals.step(cam,vehicle,time,config);this.shared.seats=this.pals.seats;
  this.drawShadows(cam,time,force);
  // Mouse or touch motion changes the eye, not the car's environment.
  this.reflectionMotion(cam,time);
  this.cubeProbe((this.nativeCapture&&!this.keepFilm)||!this.frame||this.captureSun!==config.light);
  this.captureSun=config.light;
  if(this.planarDue(cam,this.quality,force||!this.mirrorCam,planeY)){
   let flip=p=>[p[0],2*planeY-p[1],p[2]];
   this.mirrorCam=viewScene(flip(cam.p),flip(cam.look),cam.angle*1.13,cam.aspect,91);
   offsetView(this.mirrorCam,cam.proj[8]*this.mirrorCam.proj[0]/cam.proj[0],-cam.proj[9]*this.mirrorCam.proj[5]/cam.proj[5]);
   this.world(this.mirrorCam,1,B.mirror);
   this.bind(4,B.mirror.c);g.generateMipmap(g.TEXTURE_2D)
  }
  this.shared.reflectVP=this.mirrorCam?.m||I;
  if(this.photoSampling)this.expose(cam);else this.eye(this.temporal?this.jittered(cam):cam);
  this.frame++;
  this.stats={draws:this.draws,tris:this.tris,frame:this.frame,width:this.width,height:this.height,quality:this.quality,panels:this.quality?this.panelDetail:0,panelOffset:this.quality?this.panelOffset:0,carFaces:this.carTriangles,tyreDetail:this.quality&&this.car.tyres?4*this.car.tyres.count/3:0,model:this.id?this.actual:this.fullCar&&this.original?2513879:this.quality===0?530664:this.actual}
 }
}
function sqnum(x){return x*x}
class Motes{
 constructor(f){
  const g=f.g;
  this.f=f;this.R=rnd(135197);this.waves=mat(48);this.nextWave=0;this.lastWave=-10;this.puffs=[];this.time=0;this.stamp=0;
  this.vertex=mat(9*4900);this.vao=g.createVertexArray();this.buffer=g.createBuffer();
  g.bindVertexArray(this.vao);g.bindBuffer(g.ARRAY_BUFFER,this.buffer);
  g.bufferData(g.ARRAY_BUFFER,this.vertex.byteLength,g.DYNAMIC_DRAW);
  for(let [i,n,j] of [[0,3,0],[1,2,3],[2,4,5]]){
   g.enableVertexAttribArray(i);g.vertexAttribPointer(i,n,g.FLOAT,false,36,j*4)
  }
  g.bindVertexArray(null);
  this.P=f.P.wind;
  this.makePath()
 }
 makePath(){
  this.path=[];if(MAP)return;
  let R=rnd(61032);
  for(let i=0;i<3600;i++){
   let s=R(-46,482),d=R(-16,16),y=R(.31,10.41);
   this.path.push([centre(s)+d,rise(s)+y,-s,R(0,124),R(.006,.026)])
  }
 }
 step(t,car){
  const dt=clamp(t-this.time,0,.064),R=this.R;
  if(abs(car.s-this.stamp)>3||t<this.time){this.puffs=[];this.waves.fill(0);this.lastWave=-10}
  this.stamp=car.s;this.time=t;
  for(let a of this.puffs){
   a.x+=a.u*dt;a.y+=a.v*dt;a.z+=a.w*dt;a.t+=dt;a.v-=dt*(a.type===3?.61:9.8);
  }
  this.puffs=this.puffs.filter(p=>p.t<p.life);
  let speed=abs(car.v);
  if(speed>1&&dt>.0001&&(MAP||abs(car.s-BR)>SPAN)){
   let waveDue=abs(car.s-this.lastWave)>.375;
   if(waveDue)this.lastWave=car.s;
   for(let j=0;j<4;j++){
    let x=car.wheelXYZ[4*j],y=car.wheelXYZ[4*j+1]-car.rad+.06,z=car.wheelXYZ[4*j+2];
    let wetness=smooth(.37,.79,wet(-z,x-centre(-z))),side=(j%2)*2-1;
    if(waveDue&&wetness>.064&&j>=2){
     this.waves.set([x,z,t,wetness*min(1.33,speed*.21)],this.nextWave*4);this.nextWave=(this.nextWave+1)%12
    }
    let n=((MAP===WINTER?8.6:MAP===COAST?4.1:.42)+wetness*23.24)*speed*dt*(j<2?1:.73);
    for(let i=0;i<floor(n+R());i++){
     let out=R(.17,1.61)*side*(.43+speed*.11),sp=R(-.12,.31)*car.v;
     let splash=wetness>.19;
     this.puffs.push({x:x+side*.083,y,z:z+.117,u:out*cos(car.yaw)+sp*sin(car.yaw),w:sp*cos(car.yaw)-out*sin(car.yaw),
      v:R(.42,1.95)*min(1.29,.21+speed*.116),life:R(.26,.415),size:splash?R(.004,.019):R(.014,.039),type:splash?1:2,t:0})
    }
    if(j>=2&&R()<dt*3.11*speed&&wetness<.35)this.puffs.push({x,y:y+.093,z,u:side*R(.24,.88),v:.34,w:.31,life:.63,size:R(.14,.32),type:3,t:0})
   }
  }
 }
 draw(cam,car,light){
  const f=this.f,g=f.g,t=light.tick;
  let n=0,buf=this.vertex;
  const set=(x,y,z,r,type,red,green,blue,alpha)=>{
   let i=n++*9;buf[i]=x;buf[i+1]=y;buf[i+2]=z;buf[i+3]=r;buf[i+4]=type;buf[i+5]=red;buf[i+6]=green;buf[i+7]=blue;buf[i+8]=alpha
  };
  if(!MAP)for(let a of this.path){
   if(abs(a[2]+car.s)>35)continue;
   let h=t*.45+a[3],o=cos(h*1.41),k=sin(h*1.167);
   let x=a[0]+.47*o,y=a[1]+.26*sin(h)+.114*sin(h*3.624),z=a[2]+.55*k;
   let d2=(x-cam.p[0])**2+(y-cam.p[1])**2+(z-cam.p[2])**2;
   if(d2<4.8||d2>995)continue;
   let bright=(.47+.372*sin(2.35*h)+.158*cos(h*1.62))*smooth(3,34,d2)*smooth(995,344,d2);
   set(x,y,z,a[4],0,2.81,2.13,1.22,bright*.75)
  }
  for(let a of this.puffs){
   let q=1-a.t/a.life,k=a.type;
   let col=MAP===WINTER?[.91,1.02,1.24]:k===1?(MAP===NIGHT?[.65,.801,1.172]:[2.64,2.43,1.94]):MAP===COAST?[.675,.498,.294]:[.368,.244,.158];
   set(a.x,a.y,a.z,a.size*(k===3?(2.-q):1),k,...col,q*(k===3?.112:k===1?.63:.84))
  }
  if(MAP===NIGHT){
   for(let p of f.worldSpec.steam){
    if(abs(p[2]+car.s)>38)continue;
    for(let j=0;j<17;j++){
     let a=(t*.568+j/17+.03*p[0]+20)%1;
     set(p[0]+a*.087,p[1]+a*1.52,p[2]+.156*sin(11*a+t),.072+a*.44,3,.733,.682,.662,.11*(1-a)*smooth(0,.23,a))
    }
   }
  }
  if(MAP===WINTER){
   for(let p of f.worldSpec.chimneys){
    let d=abs(p[2]+car.s);
    if(d>79)continue;
    const air=smooth(79,47,d);
    for(let i=0;i<23;i++){
     const a=(t*.156+i/23+p[0]*.133+100)%1,trail=sin(a*10.1+t*.64);
     const k=(1-a)*air*smooth(.0,.11,a);
     set(p[0]+.67*a+trail*.51*a,p[1]+a*5.62,p[2]+.24*a+.36*cos(t*.77+a*11.)*a,.188+2.71*a,3,.724,.774,.864,k*.131)
    }
   }
  }
  if(!MAP&&car.s>390){
   for(let i=0;i<28;i++){
    let a=(t*.194+i/28)%1;
    set(24.6+a*.86+sin(a*6)*.54,10.19+a*6.2,-440.04+a*1.14,.39+a*1.98,3,.68,.647,.548,.13*sqnum(1-a))
   }
  }
  if(!n)return;
  g.bindVertexArray(this.vao);g.bindBuffer(g.ARRAY_BUFFER,this.buffer);
  g.bufferSubData(g.ARRAY_BUFFER,0,buf,0,n*9);
  this.P.use().each({VP:cam.m,focal:f.height*cam.proj[5],lm1:f.lm1,shadow1:1});
  g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);g.depthMask(false);
  g.drawArrays(g.POINTS,0,n);g.depthMask(true);g.disable(g.BLEND)
 }
}
