class Pipeline{
 constructor(gl,label,vsrc,fsrc,flags=''){
  this.g=gl;this.p=gl.createProgram();this.loc={};this.label=label;
  this.cache={};
  for(let [type,code] of [[gl.VERTEX_SHADER,vsrc],[gl.FRAGMENT_SHADER,fsrc]]){
   let s=gl.createShader(type),source=GLSL.head+flags+code;
   gl.shaderSource(s,source);gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){
    let info=gl.getShaderInfoLog(s);
    let line=+(info.match(/ERROR: 0:(\d+)/)||[])[1];
    throw new Error(label+'  '+info+'\n'+source.split('\n').slice(max(0,line-5),line+6).join('\n'))
   }
   gl.attachShader(this.p,s);gl.deleteShader(s)
  }
  gl.linkProgram(this.p);if(!gl.getProgramParameter(this.p,gl.LINK_STATUS))throw new Error(label+'  '+gl.getProgramInfoLog(this.p));
  const count=gl.getProgramParameter(this.p,gl.ACTIVE_UNIFORMS);
  for(let i=0;i<count;i++){
   let q=gl.getActiveUniform(this.p,i),key=q.name.replace('[0]','');
   this.loc[key]=[gl.getUniformLocation(this.p,q.name),q.type]
  }
 }
 use(){this.g.useProgram(this.p);return this}
 set(k,v){
  let l=this.loc[k];if(!l)return this;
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
class Geometry{
 constructor(g,data,instances=null){
  this.g=g;this.vao=g.createVertexArray();
  g.bindVertexArray(this.vao);this.count=data.i.length;
  this.type=data.i.BYTES_PER_ELEMENT===4?g.UNSIGNED_INT:g.UNSIGNED_SHORT;
  this.v=g.createBuffer();this.e=g.createBuffer();
  g.bindBuffer(g.ARRAY_BUFFER,this.v);g.bufferData(g.ARRAY_BUFFER,data.a,g.STATIC_DRAW);
  for(let [a,n,off] of [[0,3,0],[1,3,12],[2,2,24],[3,4,32]]){
   g.enableVertexAttribArray(a);g.vertexAttribPointer(a,n,g.FLOAT,false,48,off)
  }
  g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,this.e);g.bufferData(g.ELEMENT_ARRAY_BUFFER,data.i,g.STATIC_DRAW);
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
  g.bindVertexArray(this.vao);
  if(this.inst)g.drawElementsInstanced(g.TRIANGLES,this.count,this.type,0,n);
  else g.drawElements(g.TRIANGLES,this.count,this.type,0)
 }
 drop(){
  const g=this.g;
  g.deleteBuffer(this.v);g.deleteBuffer(this.e);if(this.inst)g.deleteBuffer(this.inst);
  g.deleteVertexArray(this.vao)
 }
}
class Forest{
 constructor(canvas,gl,quality){
  this.canvas=canvas;this.g=gl;
  this.hdr=!!gl.getExtension('EXT_color_buffer_float');
  this.aniso=gl.getExtension('EXT_texture_filter_anisotropic');
  this.T={};this.P={};this.buffers={};this.width=this.height=0;this.quality=min(quality,2);this.original=quality===3;
  this.stats={};this.land=new Map();this.probeTime=-1;this.probeCentre=[1e5,0,0];this.farCentre=[1e5,0,0];this.phase=0;
  this.frame=0;
  this.draws=0;this.tris=0;
 }
 async fineCar(){
  if(this.fullCar)return this.fullCar;
  if(this.fullPending)return this.fullPending;
  this.fullPending=(async()=>{
   const {map}=await decodeFile(this.more);
   let high={};
   for(let id in map)high[id]=new Geometry(this.g,map[id]);
   this.fullCar=high;return high
  })().catch(e=>{this.fullPending=null;throw e});
  return this.fullPending
 }
 async prepare(list,progress){
  const g=this.g;
  const texture=async(key,b64)=>{
   let pic=await createImageBitmap(new Blob([getBytes(b64)],{type:'image/webp'}),{premultiplyAlpha:'none',colorSpaceConversion:'none'});
   let t=this.T[key.split('.')[0]]=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);
   g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,g.RGBA,g.UNSIGNED_BYTE,pic);
   g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
   g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);
   if(this.aniso)g.texParameterf(g.TEXTURE_2D,this.aniso.TEXTURE_MAX_ANISOTROPY_EXT,this.quality===2?4:2);
   g.generateMipmap(g.TEXTURE_2D);pic.close()
  };
  let names=Object.keys(list).filter(k=>k.endsWith('.webp'));
  let loaded=0;
  let texPromises=names.map(key=>texture(key,list[key]).then(()=>{progress(.07+.305*(++loaded/names.length))}));
  let {map:bank}=await decodeFile(list['bank.gz']),{map:car,desc}=await decodeFile(list['home.gz']);
  this.car={};for(let name in car)this.car[name]=new Geometry(g,car[name]);
  this.wheels=desc.wheels;this.palette(desc.colors);
  this.more=list['full.gz'];
  if(this.original)try{await this.fineCar()}catch{this.original=false}
  await Promise.all(texPromises);
  progress(.41);await nextFrame();
  for(let id of ['ground','car','plants','river','cast','castCar','castLand']){
   let flags=id==='ground'||id==='castLand'?'#define GROUND\n':id==='car'||id==='castCar'?'#define CAR\n':'';
   this.P[id]=new Pipeline(g,id,GLSL.mesh,id.startsWith('cast')?GLSL.cast:id==='ground'?GLSL.soil:id==='car'?GLSL.auto:GLSL[id],flags)
  }
  for(let id of ['sky','haze','pre','finish'])this.P[id]=new Pipeline(g,id,GLSL.screen,GLSL[id]);
  progress(.53);await nextFrame();
  let world=new Grove(bank);this.objects=[];
  for(let [name,o] of Object.entries(world.items)){
   const geo=new Geometry(g,o.mesh,o.instances);
   let kind={prop:0,scan:1,stone:2,crown:3,bark:4}[o.kind];
   this.objects.push({geo,kind,name,atlas:o.surface||'boards',dist:o.dist,r:o.radius,cast:o.shadow,tree:name.startsWith('tree'),bridge:name==='bridge'});
  }
  this.objects.sort((a,b)=>[3,4,1,5,0][a.kind]-[3,4,1,5,0][b.kind]||a.atlas.localeCompare(b.atlas));
  this.water=new Geometry(g,world.water);
  progress(.68);await nextFrame();
  this.effects=new Motes(this);this.topography();
  this.newLight();
  this.fit();
  this.fetchTerrain(0,true);
  progress(.87);await nextFrame()
 }
 topography(){
  const g=this.g,W=288,H=1136,field=mat(W*H);
  for(let j=0;j<H;j++){
   let s=j*.5-68,x=centre(s);
   for(let i=0;i<W;i++)field[j*W+i]=ground(s,i*.5-72-x)
  }
  let t=this.T.heights=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);
  g.texImage2D(g.TEXTURE_2D,0,g.R32F,W,H,0,g.RED,g.FLOAT,field);
  let filter=g.getExtension('OES_texture_float_linear')?g.LINEAR:g.NEAREST;
  for(let k of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,k,filter);
  for(let k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE)
 }
 palette(colors){
  const g=this.g,t=this.T.palette=g.createTexture(),bytes=new Uint8Array(4*colors.length);
  colors.forEach((x,i)=>{let c=parseInt(x,16);bytes.set([(c>>16)&255,(c>>8)&255,c&255,255],4*i)});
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
  const g=this.g,old=this.ms;
  if(old){g.deleteFramebuffer(old.f);g.deleteRenderbuffer(old.c);g.deleteRenderbuffer(old.z)}
  this.ms=null;if(this.quality!==2||w*h>3900000)return;
  let format=this.hdr?g.RGBA16F:g.RGBA8;
  let samples=g.getInternalformatParameter(g.RENDERBUFFER,format,g.SAMPLES);
  if(!samples.includes(4))return;
  let f=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,f);
  function attach(id,k){
   let r=g.createRenderbuffer();g.bindRenderbuffer(g.RENDERBUFFER,r);
   g.renderbufferStorageMultisample(g.RENDERBUFFER,4,k,w,h);
   g.framebufferRenderbuffer(g.FRAMEBUFFER,id,g.RENDERBUFFER,r);return r
  }
  let c=attach(g.COLOR_ATTACHMENT0,format),z=attach(g.DEPTH_ATTACHMENT,g.DEPTH_COMPONENT24);
  if(g.checkFramebufferStatus(g.FRAMEBUFFER)===g.FRAMEBUFFER_COMPLETE)this.ms={f,c,z,w,h};
  g.bindFramebuffer(g.FRAMEBUFFER,null)
 }
 newLight(){
  const g=this.g,level=this.quality,N=[1024,1536,2048][level],M=[1024,1536,2048][level];
  this.target('near',N,N,2);this.target('far',M,M,2);
  this.texels=[1.33/N,1.02/M];
  let size=[80,128,192][level];let cube=this.target('cube',size,size,1);
  g.deleteTexture(cube.c);cube.c=g.createTexture();
  g.bindTexture(g.TEXTURE_CUBE_MAP,cube.c);
  g.texStorage2D(g.TEXTURE_CUBE_MAP,1+floor(Math.log2(size)),this.hdr?g.RGBA16F:g.RGBA8,size,size);
  g.texParameteri(g.TEXTURE_CUBE_MAP,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);
  g.texParameteri(g.TEXTURE_CUBE_MAP,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
  g.texParameteri(g.TEXTURE_CUBE_MAP,g.TEXTURE_MAG_FILTER,g.LINEAR);
  g.texParameteri(g.TEXTURE_CUBE_MAP,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
  this.farCentre=[1e6,0,0];this.probeCentre=[1e6,0,0];this.prevSun=0;this.frame=0;
 }
 fit(fixedW=0,fixedH=0){
  let w=fixedW||innerWidth,h=fixedH||innerHeight,q=this.quality;
  let scale=fixedW?1:min([1,1.25,1.75][q],devicePixelRatio,sqrt([930000,1850000,3456000][q]/(w*h)));
  scale*=fixedW?1:this.scaleFactor||1;
  w=max(4,round(w*scale/2)*2);h=max(4,round(h*scale/2)*2);
  if(w===this.width&&h===this.height)return;
  this.canvas.width=this.width=w;this.canvas.height=this.height=h;
  this.target('frame',w,h,1);
  this.multisample(w,h);
  let k=[.29,.4,.5][q];
  this.target('haze',floor(w*k),floor(h*k),0,false,true);
  this.target('photo',w,h,0,true);
  this.target('mirror',max(12,round(w*k)),max(12,round(h*k)),1);
  this.mirrorCam=null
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
    this.land.set(key,{j,far,geo:new Geometry(this.g,makeGround(j*CHUNK,far))});added++
   }
  };
  for(let i=0;i<=10;i++){
   for(let j of (i?[idx+i,idx-i]:[idx])){
    if(i<5)register(j,false);
    if(i>=4&&i<=10)register(j,true);
   }
  }
  for(let [key,o] of this.land)if(abs(o.j-idx)>(o.far?12:6)){o.geo.drop();this.land.delete(key)}
 }
 solid(geo,n=1){
  geo.draw(n);this.draws++;this.tris+=geo.count/3*n
 }
 screen(){
  const g=this.g;g.bindVertexArray(null);g.drawArrays(g.TRIANGLES,0,3);this.draws++
 }
 depths(cam){
  return {range:[cam.near,cam.far],res:[this.width,this.height],invRes:[1/this.width,1/this.height],rays:mat([...mul(cam.right,1/cam.proj[0]),...mul(cam.up,1/cam.proj[5]),...cam.dir])}
 }
 lighting(game){
  let t=game.light||0;
  this.sun=unit(vlerp([.414,.745,-.883],[-.645,.59,-.756],t));
  this.sunColor=vlerp([4.15,3.467,2.212],[2.41,1.44,.762],t);
  this.skyColor=vlerp([.526,.59,.676],[.488,.602,.833],t);
  this.sunGlow=vlerp([1.17,.951,.647],[1.22,.699,.376],t);
 }
 anchor(p,size,map){
  const sun=this.sun,bz=sun,bx=unit(cross(up,bz)),by=cross(bz,bx);
  let snap=size*2/map.w;
  let t=add(mul(bx,round(dot(bx,p)/snap)*snap),mul(by,round(dot(by,p)/snap)*snap));
  t=mad(t,bz,round(dot(bz,p)/snap)*snap);
  let view=cameraView(mad(t,sun,99),t);
  return mm(ortho(size,size,3,193),view)
 }

 // A pass keeps its own camera, visibility mask and texture bindings. All plants of a species share one draw.
 drawForest(cam,pass,VP){
  const B=this.buffers,g=this.g,cast=pass>=3,low=pass>0,far=pass===4,near=pass===3,ref=pass===2;
  const C=cam.p,center=this.focus,quality=this.quality;
  let P=cast?this.P.cast:this.P.plants;
  const masked=pass===0&&!!this.ms;
  if(masked)g.enable(g.SAMPLE_ALPHA_TO_COVERAGE);
  this.bind(13,this.T.heights);P.use().each(this.shared).each({maskEdges:masked?1:0,elevation:13,VP,observer:C,pass,albedo:5,nMap:6,moss:7,mossN:8});
  if(!cast){this.bind(7,this.T.velvet);this.bind(8,this.T.velvetn)}
  let prev='',kind=-1;
  let aspectYaw=1/sqrt(1+sqnum(1/cam.proj[0])),aspectPitch=1/sqrt(1+sqnum(1/cam.proj[5]));
  let guide=far?this.farCentre:near?this.nearCentre:C;
  for(let o of this.objects){
   if(cast&&!o.cast)continue;
   let mesh=o.geo,k=o.kind,name=o.name,rad=o.r;
   if(ref&&(o.dist<40||k===1||k===2))continue;
   if(far&&o.dist<45)continue;
   if(pass===1&&(o.dist<25||o.atlas==='shrub'||o.atlas==='root'))continue;
   if(near&&quality===0&&(o.dist<27||o.atlas==='shrub'))continue;
   let dist=o.dist*([.72,.88,1][quality]);
   if(near)dist=min(dist, k===3||k===4?47:29);
   if(ref)dist=min(dist, k===3||k===4?45:22);
   if(pass===1)dist=min(dist,k===3||k===4?68:30);
   let n=0,list=mesh.list,r=mesh.buf,len=list.length,lim=dist+(o.tree?13:20),start=0,last=len;
   while(start<last){let m=(start+last)>>1;if(list[m][2]>guide[2]+lim)start=m+1;else last=m}
   if(o.bridge||o.name==='fence')start=0;
   if(name==='letter'&&(this.note<.001||this.note>=1.))continue;
   for(let j=start;j<len;j++){
    let a=list[j],x=a[0]-guide[0],y=a[1]-guide[1],z=a[2]-guide[2];
    if(z< -lim&&!o.bridge)break;
    if(name==='fence'){
     if(this.s<171)continue;
     x=0;z=0;y=0
    }
    if(o.bridge){x=centre(BR)-guide[0];z=-BR-guide[2];y=-guide[1]}
    let radius=rad*max(a[4],a[5],a[6]);
    let d2=x*x+z*z,cut=0;
    if(d2>(dist+radius)*(dist+radius))continue;
    if(cast){
     if(near&&k!==4&&k!==3&&d2>(22+radius)*(22+radius))continue;
    }else{
     if(pass===0&&!o.bridge&&name!=='fence'&&name!=='house'&&name!=='inbox'&&name!=='letter'&&name!=='drift'&&d2<320){
      const h=this.focus[1]+.88,dv0=this.focus[0]-C[0],dv1=h-C[1],dv2=this.focus[2]-C[2];
      let s=(x*dv0+z*dv2)/max(.1,dv0*dv0+dv2*dv2);
      if(s>-.81&&s<1.075){
       let lateral=hypot(x-dv0*s,z-dv2*s);
       let margin=o.tree?a[4]*1.32+min(3,1.16+.134*sqrt(d2)):1.+.86*radius;
       if(lateral<margin+.88){
        let shield=smooth(-.81,-.42,s)*smooth(1.075,.876,s);
        let vertical=o.tree?1:smooth(-.43,.08,a[1]+radius*.77-C[1]-dv1*clamp(s)+.95)*smooth(3.5,2.44,a[1]-radius-C[1]);
        cut=shield*vertical*smooth(margin+.88,margin-.067,lateral);
        if(cut>.998)continue
       }
      }
     }
     if(o.tree){y+=a[5]*10.9;radius+=a[5]*10.1}
     let rx=cam.right,uy=cam.up,d=cam.dir,t=x*d[0]+y*d[1]+z*d[2];
     if(t< -radius)continue;
     if((abs(rx[0]*x+rx[1]*y+rx[2]*z)-t/cam.proj[0])*aspectYaw>radius)continue;
     if((abs(uy[0]*x+uy[1]*y+uy[2]*z)-t/cam.proj[5])*aspectPitch>radius)continue;
     if(k===1&&d2<radius*radius*.33&&a[1]+a[5]*.4>guide[1]-.42)continue;
    }
    if((k===1||k===2||k===0)&&!o.bridge&&o.dist<70&&d2>sqnum((low?22:40)*min(1.36,radius+.31)))continue;
    if(quality===0&&k===1&&d2>200&&j%3===0)continue;
    if(name==='letter'){
     let t=this.note,early=smooth(.0,.24,t),u=smooth(.018,.931,t),end=smooth(.72,1,t),e=sin(PI*t),s=early*mix(1.24,.413,end);
     let dist=1.34-smooth(.774,1,t)*1.18;
     let dest=[centre(END)+3.63-sin(.72)*dist,2.547,-END-1.9+cos(.72)*dist];
     let pos=vlerp(add(this.focus,[.7,1.47,.11]),dest,u);
     pos[1]+=2.38*e*e;pos[0]+=.32*sin(t*6.28);
     r.set([...pos,-.72+.41*e+.61*sin(TAU*t),s,s,s,99,1,1,1,1],n*12);
    }else r.set(a,n*12);
    if(cut>0)r[n*12+11]+=cut*.5;
    n++;
   }
   if(!n)continue;
   if(o.atlas!==prev){
    this.bind(5,this.T[o.atlas]);
    if(!cast)this.bind(6,this.T[o.atlas+'n']||this.T.barkn);
    prev=o.atlas
   }
   if(kind!==k){P.set('kind',k);kind=k}
   mesh.setInstances(r,n);this.solid(mesh,n)
  }
  if(masked)g.disable(g.SAMPLE_ALPHA_TO_COVERAGE)
 }
 drawLand(cam,pass,VP){
  const g=this.g,cast=pass>=3;
  let P=cast?this.P.castLand:this.P.ground;
  if(!cast){
   let names=['loam','loamn','debris','debrisn','litter','littern','velvet','velvetn'];
   names.forEach((key,i)=>this.bind(i+5,this.T[key]))
  }
  P.use().each(this.shared).each({VP,observer:cam.p,pass,albedo:5,nMap:6,humus:7,humusN:8,litter:9,litterN:10,moss:11,mossN:12});
  let j0=floor(this.s/CHUNK);
  for(let [key,o] of this.land){
   let d=abs(o.j-j0);
   if(d>10||o.far!==(d>=4))continue;
   let z=-CHUNK*(o.j+.5)-cam.p[2];
   if(pass===3&&d>2||pass===2&&d>3||pass===1&&d>4)continue;
   if(!cast&&abs(cam.dir[2])>.59&&abs(z)>22&&z*cam.dir[2]<0)continue;
   this.solid(o.geo)
  }
 }
 drawCar(cam,pass,VP){
  const g=this.g,cast=pass>=3,small=pass!==0||this.quality===0;
  const full=this.original&&this.fullCar&&pass===0?this.fullCar:null;
  let P=cast?this.P.castCar:this.P.car;
  P.use().each(this.shared).each({VP,observer:cam.p,pass,albedo:5,palette:6});
  if(!cast){this.bind(5,this.T.plate);this.bind(6,this.T.palette)}
  P.set('model',this.vehicle.body).set('flex',0);
  this.solid(pass!==0?this.car.compact:this.car.enamel);
  if(pass===0)this.solid(full?full.salon:this.car.trim);
  P.set('flex',1);
  for(let j=0;j<4;j++){
   P.set('model',this.vehicle.axles[j]);
   this.solid(full?full['completeWheel'+j]:this.car[(small?'ring':'rim')+(j%2)])
  }
  if(!cast){g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);g.depthMask(false)}
  P.set('model',this.vehicle.body).set('flex',0);if(full)this.solid(full.privacy);this.solid(this.car.glazing);
  if(!cast){g.disable(g.BLEND);g.depthMask(true)}
 }
 drawShadows(cam,tick,force){
  const g=this.g,B=this.buffers;
  g.colorMask(false,false,false,false);g.enable(g.DEPTH_TEST);
  g.enable(g.POLYGON_OFFSET_FILL);g.polygonOffset(1.38,2.18);
  if(len(sub(this.focus,this.farCentre))>11||force){
   this.farCentre=[...this.focus];
   this.lm2=this.anchor(this.farCentre,70,B.far);
   this.output(B.far);g.clear(g.DEPTH_BUFFER_BIT);
   this.drawLand(cam,4,this.lm2);this.drawForest(cam,4,this.lm2)
  }
  this.nearCentre=mad(this.focus,[cam.dir[0],0,cam.dir[2]],5.1);
  this.lm1=this.anchor(this.nearCentre,18.7,B.near);
  this.output(B.near);g.clear(g.DEPTH_BUFFER_BIT);
  this.drawLand(cam,3,this.lm1);this.drawForest(cam,3,this.lm1);this.drawCar(cam,3,this.lm1);
  g.disable(g.POLYGON_OFFSET_FILL);g.colorMask(true,true,true,true);
  this.shared.lm1=this.lm1;this.shared.lm2=this.lm2
 }
 world(cam,pass,buffer){
  let g=this.g,B=this.buffers,T=this.T;
  this.output(buffer);
  g.clear(g.DEPTH_BUFFER_BIT);g.disable(g.DEPTH_TEST);
  this.bind(0,this.prevSun?T.canopy:T.sky);this.bind(1,B.near.z);this.bind(2,B.far.z);this.bind(3,T.noise);
  this.bind(4,pass===1?T.noise:B.mirror.c);
  this.bind(14,pass===2?null:B.cube.c,true);
  this.P.sky.use().each(this.shared).each(this.depths(cam));this.screen();
  g.enable(g.DEPTH_TEST);
  if(pass!==1)this.drawLand(cam,pass,cam.m);
  this.drawForest(cam,pass,cam.m);
  if(pass===0&&abs(BR-this.s)<110){
   this.bind(5,this.T.debris);this.bind(13,this.T.heights);
   this.P.river.use().each(this.shared).each({VP:cam.m,observer:cam.p,pass,kind:8,elevation:13,albedo:5});
   g.vertexAttrib4f(4,0,0,0,0);g.vertexAttrib4f(5,1,1,1,0);g.vertexAttrib4f(6,1,1,1,0);
   this.solid(this.water)
  }
  if(pass!==2)this.drawCar(cam,pass,cam.m);
  if(pass===0)this.effects.draw(cam,this.vehicle,this.shared)
 }
 cubeProbe(force){
  const g=this.g,B=this.buffers;
  let reset=len(sub(this.focus,this.probeCentre))>14||force;
  if(!reset&&(this.quality===0||this.frame%2!==0||len(sub(this.focus,this.probeCentre))<.4))return;
  const dirs=[right,[-1,0,0],up,[0,-1,0],[0,0,1],forward];
  let p=add(this.focus,[0,1.48,0]),t=0;
  for(let j=0;j<(reset?6:1);j++){
   let id=reset?j:this.phase++%6;
   this.output(B.cube);
   g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_CUBE_MAP_POSITIVE_X+id,B.cube.c,0);
   let cam=viewScene(p,add(p,dirs[id]),PI/2,1,70,id===2?[0,0,1]:id===3?forward:[0,-1,0]);
   this.world(cam,2,B.cube);
   if(id===5)this.probeCentre=[...this.focus]
  }
  this.bind(14,B.cube.c,true);g.generateMipmap(g.TEXTURE_CUBE_MAP)
 }
 post(cam){
  const g=this.g,P=this.P,B=this.buffers,c=this.shared;
  g.disable(g.DEPTH_TEST);g.disable(g.BLEND);
  this.bind(7,B.frame.z);
  let u={...this.depths(cam),depthZ:7,quality:this.quality};
  this.output(B.haze);P.haze.use().each(c).each(u);this.screen();
  this.output(B.photo);this.bind(8,B.haze.c);this.bind(9,B.frame.c);
  let d={focusZ:cam.focusZ,aperture:cam.aperture,tilt:cam.tilt,exposure:cam.exposure||1};
  P.pre.use().each(c).each(u).each(d).each({veil:8,sceneColor:9});this.screen();
  this.output(null);this.bind(5,B.photo.c);g.generateMipmap(g.TEXTURE_2D);
  P.finish.use().each(c).each(u).each(d).each({photo:5,grain:.0113});this.screen()
 }
 render(cam,vehicle,time,config={},force=false){
  let g=this.g,B=this.buffers;
  this.tris=0;this.draws=0;
  this.s=vehicle.s;this.vehicle=vehicle;this.note=smooth(.22,3.11,config.finishTime||0);this.focus=vehicle.p;
  if(!this.frame||config.light!==this.prevSun)force=true;
  this.prevSun=config.light;this.lighting(config);this.fetchTerrain(this.s);
  let bridge=smooth(27,11,abs(this.s-BR));
  const planeY=mix(this.focus[1]-.036,STREAM,bridge);
  this.effects.step(time,vehicle);
  this.shared={waves:this.effects.waves,tick:time,note:this.note,focus:this.focus,vehicleInv:vehicle.inv,wheelPos:vehicle.wheelXYZ,head:config.head===false?0:1,braking:vehicle.brake||0,endLight:config.glow||.048,paintHue:config.paint||0,
    lightCol:this.sunColor,skyCol:this.skyColor,sunGlow:this.sunGlow,sun:this.sun,env:0,shadow1:1,shadow2:2,randTex:3,mirror:4,reflection:14,mirrorOn:this.quality>0?1:0,localProbe:1,planeY,texels:this.texels};
  g.depthMask(true);g.disable(g.BLEND);g.disable(g.CULL_FACE);
  this.drawShadows(cam,time,force);this.cubeProbe(force);
  if(this.quality>0&&(this.quality===2||this.frame%2===0||!this.mirrorCam||force)){
   let flip=p=>[p[0],2*planeY-p[1],p[2]];
   this.mirrorCam=viewScene(flip(cam.p),flip(cam.look),cam.angle*1.13,cam.aspect,91);
   this.world(this.mirrorCam,1,B.mirror)
  }
  this.shared.reflectVP=this.mirrorCam?.m||I;
  this.world(cam,0,this.ms||B.frame);
  if(this.ms){
    g.bindFramebuffer(g.READ_FRAMEBUFFER,this.ms.f);g.bindFramebuffer(g.DRAW_FRAMEBUFFER,B.frame.f);
    g.blitFramebuffer(0,0,this.width,this.height,0,0,this.width,this.height,g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT,g.NEAREST)
  }
  this.post(cam);
  this.frame++;
  this.stats={draws:this.draws,tris:this.tris,frame:this.frame,width:this.width,height:this.height,quality:this.quality,model:this.fullCar&&this.original?2513879:this.quality===0?530664:806156}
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
  this.path=[];
  let R=rnd(61032);
  for(let i=0;i<3600;i++){
   let s=R(-46,482),d=R(-16,16),y=R(.31,10.41);
   this.path.push([centre(s)+d,rise(s)+y,-s,R(0,124),R(.006,.026)])
  }
  this.P=new Pipeline(g,'wind',GLSL.wind,GLSL.spore);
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
  if(speed>1&&dt>.0001&&abs(car.s-BR)>SPAN){
   let waveDue=abs(car.s-this.lastWave)>.375;
   if(waveDue)this.lastWave=car.s;
   for(let j=0;j<4;j++){
    let x=car.wheelXYZ[4*j],y=car.wheelXYZ[4*j+1]-.323,z=car.wheelXYZ[4*j+2];
    let wetness=smooth(.37,.79,wet(-z,x-centre(-z))),side=(j%2)*2-1;
    if(waveDue&&wetness>.064&&j>=2){
     this.waves.set([x,z,t,wetness*min(1.33,speed*.21)],this.nextWave*4);this.nextWave=(this.nextWave+1)%12
    }
    let n=(.42+wetness*23.24)*speed*dt*(j<2?1:.73);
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
  for(let a of this.path){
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
   set(a.x,a.y,a.z,a.size*(k===3?(2.-q):1),k,k===1?2.64:.368,k===1?2.43:.244,k===1?1.94:.158,q*(k===3?.112:k===1?.63:.84))
  }
  if(car.s>390){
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
