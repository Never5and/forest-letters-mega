// Only one route is resident at a time, also on touch displays.
Forest.prototype.prepare=async function(files,progress,route=0,id=0){
 const g=this.g;this.files=files;this.objects=[];
 this.compile();
 progress(.047);await nextFrame();
 await this.rebuild(route,id,progress);
};
Forest.prototype.compile=function(){
 const g=this.g;
 for(let id of ['ground','car','plants','river','cast','castCar','castLand']){
  let flags=id==='ground'||id==='castLand'?'#define GROUND\n':id==='car'||id==='castCar'?'#define CAR\n':'';
  this.P[id]=new Pipeline(g,id,GLSL.mesh,id.startsWith('cast')?GLSL.cast:id==='ground'?GLSL.soil:id==='car'?GLSL.auto:GLSL[id],flags)
 }
 for(let id of ['sky','haze','pre','finish'])this.P[id]=new Pipeline(g,id,GLSL.screen,GLSL[id]);
 this.pals=new RoadPals(this);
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
Forest.prototype.rebuild=async function(route,id,progress=()=>{}){
 const g=this.g;
 let change=this.route!==route;
 if(change){
  const wanted=['noise',...ROUTES[route].textures.split(' ')];
  this.disposeScene();
  for(let k of this.routeTextures||[])if(!wanted.includes(k)){g.deleteTexture(this.T[k]);delete this.T[k]}
  let complete=0;
  const textures=concurrent(wanted,5,async k=>{
   await this.useTexture(k);progress(.06+.53*(++complete/wanted.length))
  });
  const bank=route===NIGHT?null:decodeFile(this.files['bank.gz']);
  const [scans]=await Promise.all([bank,textures,this.switchCar(id)]);
  this.routeTextures=wanted;
  this.route=MAP=route;setMetres();
  progress(.66);await nextFrame();
  if(MAP)this.routeCompile();
  if(MAP===NIGHT||MAP===WINTER)this.weather=new Weather(this);
  const world=MAP===0?new Grove(scans.map):new Expedition(scans?.map||{},this);
  this.worldSpec=world.spec;
  for(let [name,o] of Object.entries(world.items)){
   if(!o.instances.length)continue;
   const geo=new Geometry(g,o.mesh,o.instances);
   let kind={prop:0,scan:1,stone:2,crown:3,bark:4,building:5}[o.kind];
   const obj={geo,kind,name,closeLayer:o.closeLayer,atlas:o.surface||'boards',dist:o.dist,r:o.radius,cast:o.shadow,tree:name.startsWith('tree'),bridge:name==='bridge'};
   this.bounds?.(obj,o.mesh);
   this.objects.push(obj)
  }
  this.objects.sort((a,b)=>[3,4,1,5,0,2][a.kind]-[3,4,1,5,0,2][b.kind]||a.atlas.localeCompare(b.atlas));
  if(world.water)this.water=new Geometry(g,world.water);
  progress(.747);await nextFrame();
  if(!this.effects)this.effects=new Motes(this);else this.effects.makePath();
  this.effects.puffs=[];this.effects.waves.fill(0);this.effects.stamp=1e6;
  if(MAP!==NIGHT)this.topography();
  if(!this.buffers.near)this.newLight();
  this.fit();this.fetchTerrain(0,true);
  this.preloadLand?.();
 }else await this.switchCar(id);
 this.frame=0;progress(.9);await nextFrame()
};
