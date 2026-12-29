// Map generation, vehicle decoding and subdivision are CPU work. They
// also run unmodified on WebViews where blob workers are unavailable.
function makeRelief(limit){
 if(MAP===NIGHT)return null;
 if(MAP===COAST)return shoreField(limit);
 const W=288,H=1136,field=mat(W*H);
 for(let j=0;j<H;j++){
  let s=j*.5-68,x=centre(s);
  for(let i=0;i<W;i++)field[j*W+i]=ground(s,i*.5-72-x)
 }
 return field
}
function packBounds(items,city=false){
 for(let [name,o] of Object.entries(items)){
  if(!o.instances.length)continue;
  const kind=city?5:{prop:0,scan:1,stone:2,crown:3,bark:4,building:5}[o.kind];
  const target={kind,name,r:o.radius,geo:{list:o.instances}};
  Forest.prototype.bounds(target,o.mesh);
  const {box,instData,radii,skipBounds}=target;
  o.bound={box,instData,radii,skipBounds,kind}
 }
}
function makeLocation(route,bank,limit){
 const saved=MAP;
 try{
  MAP=route;
  const world=route===0?new Grove(bank):new Expedition(bank,null);
  const {items,spec,water,district}=world;
  packBounds(items);
  if(district){
   packBounds(district.items,true);
   district.strips=reflectionData(district.items)
  }
  const tiles=[];
  for(let j=-10;j<=10;j++)for(let far=0;far<=1;far++){
   if(!far&&abs(j)>=5)continue;
   tiles.push([j*2+far,makeGround(j*CHUNK,!!far)])
  }
  return {items,spec,water,district,tiles,relief:makeRelief(limit)}
 }finally{MAP=saved}
}
async function preparePacket({type,bytes,id,limit}){
 const data=bytes?await decodeFile(bytes,type!=='road'):null;
 if(type==='road')return makeLocation(id,data?.map||{},limit);
 if(type==='full')return data.map;
 return prepareModel(data,id)
}
function packetBuffers(packet){
 const set=new Set();
 function visit(o){
  if(!o||typeof o!=='object')return;
  if(o instanceof ArrayBuffer){set.add(o);return}
  if(ArrayBuffer.isView(o)){set.add(o.buffer);return}
  if(Array.isArray(o)&&typeof o[0]==='number')return;
  for(let key in o)if(key!=='instances')visit(o[key])
 }
 visit(packet);
 return Array.from(set)
}
async function receivePacket(event){
 try{
  const packet=await preparePacket(event.data);
  self.postMessage({packet},packetBuffers(packet))
 }catch(e){self.postMessage({error:e.stack||e.message})}
}
class Workshop{
 constructor(){
  this.useWorkers=typeof Worker!=='undefined';
  this.jobs=new Map();this.roads=new Map();this.used=0;
  const handheld=/Android|Mobile|iPhone|iPad/.test(navigator.userAgent)||(navigator.deviceMemory||8)<=4;
  this.budget=(handheld?52:184)*1048576;
  this.fallback=0
 }
 async build(type,id,input,limit){
  // Inline archives go directly to the worker for base64 decoding.
  const bytes=input?.startsWith('./')?await assetBytes(input):input;
  const task={type,id,bytes,limit};
  if(this.useWorkers){
   let worker,url;
   try{
    if(!this.code)this.code=new Blob([$('landCode').textContent,'\n',$('engineCode').textContent,'\nself.onmessage=receivePacket;'],{type:'text/javascript'});
    url=URL.createObjectURL(this.code);worker=new Worker(url);
    return await new Promise((resolve,reject)=>{
     worker.onmessage=e=>e.data.error?reject(Error(e.data.error)):resolve(e.data.packet);
     worker.onerror=e=>{e.preventDefault();reject(Error(e.message||'Worker unavailable'))};
     worker.onmessageerror=()=>reject(Error('Worker message unavailable'));
     worker.postMessage(task)
    })
   }catch(e){
    this.useWorkers=false;this.fallback++;
    console.warn('改用本地场景构建',e.message)
   }finally{
    worker?.terminate();if(url)URL.revokeObjectURL(url)
   }
  }
  return preparePacket(task)
 }
 road(id,bank,limit){
  if(this.roads.has(id)){
   const slot=this.roads.get(id);
   this.roads.delete(id);this.roads.set(id,slot);
   return Promise.resolve(slot.pack)
  }
  if(this.jobs.has(id))return this.jobs.get(id);
  const job=this.build('road',id,id===NIGHT?null:bank,limit).then(pack=>{
   // Budget only immutable map data. No extra render targets, cubemaps,
   // weather systems or GL textures are kept per inactive map.
   const charge=packetBuffers(pack).reduce((total,b)=>total+b.byteLength,0)+
    Object.values(pack.items).reduce((sum,o)=>sum+o.instances.length*196,0);
   if(charge<=this.budget){
    while(this.used+charge>this.budget&&this.roads.size){
     const key=this.roads.keys().next().value;
     this.used-=this.roads.get(key).charge;this.roads.delete(key)
    }
    this.used+=charge;this.roads.set(id,{pack,charge})
   }
   return pack
  }).finally(()=>this.jobs.delete(id));
  this.jobs.set(id,job);return job
 }
}
