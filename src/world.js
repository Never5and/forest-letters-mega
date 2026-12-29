// Only one route is resident at a time, also on touch displays.
Forest.prototype.prepare=async function(files,progress,route=0,id=0){
 this.files=files;this.objects=[];this.models=[];this.shop=new Workshop();
 this.pantry=new Map();this.textureBytes=new Map();
 progress(.047);await nextFrame();
 await Promise.all([this.rebuild(route,id,progress),this.compile()]);
};
Forest.prototype.compile=async function(){
 const g=this.g,ext=g.getExtension('KHR_parallel_shader_compile');
 for(let id of ['ground','car','plants','river','cast','castCar','castLand']){
  let flags=id==='ground'||id==='castLand'?'#define GROUND\n':id==='car'||id==='castCar'?'#define CAR\n':'';
  this.P[id]=new Pipeline(g,id,GLSL.mesh,id.startsWith('cast')?GLSL.cast:id==='ground'?GLSL.soil:id==='car'?GLSL.auto:GLSL[id],flags)
 }
 for(let id of ['sky','haze','pre','finish'])this.P[id]=new Pipeline(g,id,GLSL.screen,GLSL[id]);
 // Compile each shared programme once, including all other biomes.
 // Scene changes need no new shader compilation or location queries.
 const ground='#define GROUND\n';
 for(const [key,vs,fs,flags] of [
  ['wind','wind','spore'],['weatherSky','screen','weatherSky'],
  ['precip','flurry','speck'],['street','mesh','street',ground],
  ['arcade','mesh','town'],['neon','streetRay','streetRadiance'],
  ['contact','trackVertex','trackInk'],['granular','rutMesh','granular',ground],
  ['ocean','seaVS','sea'],['resolve','screen','resolve'],['present','screen','present']
 ])this.P[key]=new Pipeline(g,key,GLSL[vs],GLSL[fs],flags);
 this.pals=new RoadPals(this);g.flush();
 const tasks=[...Object.values(this.P),this.pals.costume,this.pals.cast,this.pals.decal];
 for(let p of tasks){
  if(ext)while(p.stages&&!g.isContextLost()&&!g.getProgramParameter(p.p,ext.COMPLETION_STATUS_KHR))await nextFrame();
  p.finish()
 }
};
Forest.prototype.disposeScene=function(){
 const g=this.g;
 for(let o of this.objects)o.geo.drop();
 this.objects.length=0;
 for(let t of this.land.values())t.geo.drop();
 this.land.clear();
 this.water?.drop();this.water=null;
 if(this.T.heights){g.deleteTexture(this.T.heights);delete this.T.heights}
 this.terrainTask=(this.terrainTask||0)+1;
 this.tilePrep=null;this.supply?.clear();this.groundWorker?.terminate();this.groundWorker=null;
 this.extras?.drop();this.extras=null;
 if(this.T.needles){g.deleteTexture(this.T.needles);delete this.T.needles}
 this.traces?.drop();this.traces=null;
 this.weather?.drop();this.weather=null
};
// Select freely while immutable meshes and the compressed textures arrive.
// Only the most recent choice may enter the serial upload stage.
Forest.prototype.rebuild=async function(route,id,progress=()=>{},wanted=()=>true){
 const g=this.g,tex=['noise',...ROUTES[route].textures.split(' ')];
 const change=this.route!==route||this.installing;
 let count=0;
 const bytes=change?concurrent(tex,5,async k=>{
  if(!wanted())return;
  if(!this.T[k]&&this.files[k+'.webp'].startsWith('./'))await assetBytes(this.files[k+'.webp']);
  progress(.062+.368*(++count/tex.length))
 }):null;
 const road=change?this.shop.road(route,this.files['bank.gz'],g.getParameter(g.MAX_TEXTURE_SIZE)):null;
 const high=this.original&&id===0?this.originalReady().catch(()=>null):null;
 const [world,model,full]=await Promise.all([road,this.modelReady(id),high,bytes]);
 if(!wanted())return false;
 const apply=async()=>{
  if(!wanted())return false;
  if(this.route!==route){
   this.installing=true;
   try{
    await this.installRoad(route,world,tex,progress)
   }finally{this.installing=false}
  }
  if(!wanted())return false;
  this.useModel(model,full);
  if(id===0&&this.original&&!this.fullCar){
   try{await this.fineCar()}catch{this.original=false;this.modelWarning=true}
  }
  this.frame=0;progress(.94);
  return true
 };
 // A newer choice may already be preparing while the previous one uploads.
 const install=this.installed=Promise.resolve(this.installed).catch(()=>{}).then(apply);
 return install
};
// Keep inactive textures outside T so a fallback sampler never borrows
// a material from a different biome. Reuse maps within the memory limit
// of the device; never downsample or evict a texture in the current scene.
Forest.prototype.trimTextures=function(target){
 let used=0;
 for(const k of this.pantry.keys())used+=this.textureBytes.get(k);
 for(const [k,t] of this.pantry){
  if(used<=target)break;
  this.g.deleteTexture(t);this.pantry.delete(k);used-=this.textureBytes.get(k)
 }
};
Forest.prototype.installRoad=async function(route,world,tex,progress){
 const g=this.g;
 if(!world)throw Error('缺少场景数据');
 this.disposeScene();this.route=-1;
 for(let k of this.routeTextures||[])if(!tex.includes(k)&&this.T[k]){
  this.pantry.set(k,this.T[k]);delete this.T[k]
 }
 for(let k of tex)if(this.pantry.has(k)){
  this.T[k]=this.pantry.get(k);this.pantry.delete(k)
 }
 this.routeTextures=tex;
 // Include the complete mip hierarchy in the reservation.
 const charge=[252,110,136,112][route]*1048576;
 this.trimTextures(max(0,this.textureBudget-charge));
 let complete=0;
 const tasks=await Promise.allSettled(Array.from({length:4},async(_,i)=>{
  for(let j=i;j<tex.length;j+=4){
   await this.useTexture(tex[j]);
   progress(.443+.238*(++complete/tex.length))
  }
 }));
 this.trimTextures(max(0,this.textureBudget-tex.reduce((n,k)=>n+(this.textureBytes.get(k)||0),0)));
 const bad=tasks.find(t=>t.status==='rejected');
 if(bad)throw bad.reason;
 MAP=route;setMetres();
 progress(.697);await nextFrame();
 if(MAP)this.routeCompile();
 if(MAP===NIGHT||MAP===WINTER)this.weather=new Weather(this);
 if(MAP===NIGHT){
  const {field,items,strips}=world.district;
  bakeDistrictLights(this,field);this.extras=new StreetSet(this,items,strips)
 }
 if(MAP===COAST)this.extras=new Surf(this);
 if(MAP===WINTER)spruceTexture(this);
 this.worldSpec=world.spec;
 let mark=performance.now();
 for(let [name,o] of Object.entries(world.items)){
  if(!o.instances.length)continue;
  const geo=new Geometry(g,o.mesh,o.instances);
  const obj={geo,name,...o.bound,closeLayer:o.closeLayer,atlas:o.surface||'boards',dist:o.dist,r:o.radius,cast:o.shadow,tree:name.startsWith('tree'),bridge:name==='bridge'};
  this.objects.push(obj);
  if(performance.now()-mark>5){await nextFrame();mark=performance.now()}
 }
 this.objects.sort((a,b)=>[3,4,1,5,0,2][a.kind]-[3,4,1,5,0,2][b.kind]||a.atlas.localeCompare(b.atlas));
 if(world.water)this.water=new Geometry(g,world.water);
 progress(.815);await nextFrame();
 if(!this.effects)this.effects=new Motes(this);else this.effects.makePath();
 this.effects.puffs=[];this.effects.waves.fill(0);this.effects.stamp=1e6;
 if(world.relief)this.topography(world.relief);
 if(!this.buffers.near)this.newLight();
 this.supply=new Map(world.tiles);
 this.fit();this.fetchTerrain(0,true);
 this.preloadLand?.();this.route=route
};
