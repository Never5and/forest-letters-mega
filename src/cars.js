// Upload quantized positions, octahedral normals, UV, AO and material ID in their
// native 16-byte representation. Re-expand them in the vertex stage without a
// second quantization or float32 vertex copy on the CPU.
Forest.prototype.useTexture=async function(label){
 if(this.T[label])return;
 const g=this.g,data=await assetBytes(this.files[label+'.webp']);
 const pic=await createImageBitmap(new Blob([data],{type:'image/webp'}),{premultiplyAlpha:'none',colorSpaceConversion:'none'});
 let t=this.T[label]=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);
 const W=pic.width,H=pic.height;
 g.texStorage2D(g.TEXTURE_2D,1+floor(Math.log2(max(W,H))),g.RGBA8,W,H);
 g.texSubImage2D(g.TEXTURE_2D,0,0,0,g.RGBA,g.UNSIGNED_BYTE,pic);
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);
 if(this.aniso)g.texParameterf(g.TEXTURE_2D,this.aniso.TEXTURE_MAX_ANISOTROPY_EXT,4);
 g.generateMipmap(g.TEXTURE_2D);pic.close()
};
Forest.prototype.switchCar=async function(id){
 const spec=FLEET[id],g=this.g;
 if(this.id===id)return;
 // Fetch the original pack in parallel with the main assembly and decode
 // sequentially so that peak CPU memory stays predictable.
 const fullBytes=this.original&&!id?assetBytes(this.files['full.gz']).catch(()=>null):null;
 let [data]=await Promise.all([decodeFile(this.files[spec.mesh+'.gz'],true),this.useTexture(spec.plate)]);
 const {map,desc}=data;
 for(let v of [this.car,this.fullCar])if(v)for(let o of Object.values(v))o.drop();
 this.id=id;this.spec=spec;this.generation=(this.generation||0)+1;
 this.fullPending=null;this.fullCar=null;
 this.car={};for(let name in map)this.car[name]=new Geometry(g,map[name]);
 this.wheels=desc.wheels;this.palette(desc.colors,desc.finish);
 this.more=this.files['full.gz'];
 this.actual=desc.meshes.filter(q=>!['compact','ring0','ring1'].includes(q.name)).reduce((a,q)=>a+q.c/3*(q.name.startsWith('rim')?2:1),0);
 if(this.original)try{await this.fineCar(fullBytes)}catch{this.original=false;this.modelWarning=true}
};
Forest.prototype.fineCar=async function(source=null){
 if(this.id!==0)return this.car;
 if(this.fullCar)return this.fullCar;
 if(this.fullPending)return this.fullPending;
 let ticket=this.generation;
 this.fullPending=(async()=>{
  const {map}=await decodeFile(source?await source:this.more,true);
  if(ticket!==this.generation)return;
  const high={};
  for(let id in map)high[id]=new Geometry(this.g,map[id]);
  this.fullCar=high;return high
 })().catch(e=>{if(ticket===this.generation)this.fullPending=null;throw e});
 return this.fullPending
};
Forest.prototype.drawCar=function(cam,pass,VP){
 const g=this.g,cast=pass>=3,small=pass!==0||this.quality===0;
 const full=this.original&&this.fullCar&&pass===0?this.fullCar:null;
 let P=cast?this.P.castCar:this.P.car;
 P.use().each(this.shared).each({VP,observer:cam.p,pass,albedo:5,palette:6,flexSize:this.spec.rad-.021,carType:this.id,cityIrradiance:11});
 if(!cast){this.bind(5,this.T[this.spec.plate]);this.bind(6,this.T.palette);this.bind(11,this.T.lamps||this.T.noise)}
 const part=geo=>{
  const t=geo.attrib;
  P.set('carMin',t.lo).set('carScale',t.span);
  if(!cast)P.set('carUV',t.uvRect);
  this.solid(geo)
 };
 P.set('model',this.vehicle.body).set('flex',0);
 part(pass!==0&&!this.id?this.car.compact:this.car.enamel);
 if(pass===0)part(full?full.salon:this.car.trim);
 P.set('flex',1);
 for(let j=0;j<4;j++){
  P.set('model',this.vehicle.axles[j]);
  part(this.id?this.car['wheel'+j]:full?full['completeWheel'+j]:this.car[(small?'ring':'rim')+(j%2)])
 }
 if(!cast){g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);g.depthMask(false)}
 P.set('model',this.vehicle.body).set('flex',0);if(full)part(full.privacy);part(this.car.glazing);
 if(!cast){g.disable(g.BLEND);g.depthMask(true)}
};
