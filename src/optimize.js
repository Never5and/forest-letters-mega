// Broad phase uses true transformed mesh bounds. The previous distance-only
// cut included entire groves behind the camera and missed tall shadow casters.
Forest.prototype.bounds=function(o,mesh){
 let a=mesh.a,lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];
 for(let i=0;i<a.length;i+=12)for(let k=0;k<3;k++){
  lo[k]=min(lo[k],a[i+k]);hi[k]=max(hi[k],a[i+k])
 }
 let ctr=mul(add(lo,hi),.5),half=mul(sub(hi,lo),.5),list=o.geo.list;
 let buf=o.box=mat(list.length*6);
 o.instData=mat(list.length*12);o.radii=mat(list.length);
 let wind=o.kind===0||o.kind===3||o.kind===1?.157:.019;
 if(o.name.startsWith('wings'))wind=1.86;
 if(o.name==='drift')wind=9.4;
 if(o.name==='gulls')wind=12.1;
 if(o.name==='sloop')wind=.94;
 o.skipBounds=o.name==='letter'||o.name==='drift';
 for(let j=0;j<list.length;j++){
  const b=list[j],n=j*6,x=ctr[0]*b[4],z=ctr[2]*b[6],u=cos(b[3]),v=sin(b[3]),hx=half[0]*b[4],hz=half[2]*b[6];
  o.instData.set(b,j*12);
  o.radii[j]=o.r*max(b[4],b[5],b[6]);
  buf[n]=b[0]+u*x+v*z;buf[n+1]=b[1]+ctr[1]*b[5];buf[n+2]=b[2]+u*z-v*x;
  buf[n+3]=abs(u)*hx+abs(v)*hz+wind;
  buf[n+4]=half[1]*b[5]+wind+(o.kind===4?3.6:0);
  buf[n+5]=abs(v)*hx+abs(u)*hz+wind
 }
};
function frustum(matrix){
 const t=mat(6*4);
 for(let j=0;j<6;j++){
  const k=j>>1,d=j%2?-1:1;
  for(let i=0;i<4;i++)t[4*j+i]=matrix[4*i+3]+d*matrix[4*i+k];
 }
 return t
}
function outside(t,a,i){
 const x=a[i],y=a[i+1],z=a[i+2],hx=a[i+3],hy=a[i+4],hz=a[i+5];
 for(let j=0;j<24;j+=4){
  const u=t[j],v=t[j+1],w=t[j+2];
  if(u*x+v*y+w*z+t[j+3]+abs(u)*hx+abs(v)*hy+abs(w)*hz<0)return true
 }
 return false
}
// A static cascade is rebuilt on the same light-space texel grid. It stays
// visible until its replacement is complete. The lighting blend follows the
// car continuously and never depends on the current tile's edge or camera.
Forest.prototype.planShade=function(small,center,target){
 const matrix=this.anchor(center,small?18.7:70,target);
 const planes=frustum(matrix);
 const jobs=[];
 const q=this.quality;
 const routeIndex=floor(-center[2]/CHUNK);
 let r=small?4:10;
 for(let j=routeIndex-r;j<=routeIndex+r;j++){
  let obj=this.land.get(j*2+Number(!small))||this.land.get(j*2)||this.land.get(j*2+1);
  if(obj)jobs.push({mesh:obj.geo,count:obj.geo.count/3,land:true})
 }
 for(let o of this.objects){
  if(!o.cast||o.name==='letter'||o.name==='drift')continue;
  if(!small&&o.dist<45)continue;
  if(small&&q===0&&(o.dist<27||o.atlas==='shrub'))continue;
  let geo=o.geo,instances=geo.list,n=0,buf=geo.buf;
  // Keep the complete silhouette of elevated trees even when their roots are
  // outside the local ground footprint. Clip in projected light space.
  for(let j=0;j<instances.length;j++){
   let a=instances[j];
   if(outside(planes,o.box,j*6))continue;
   buf.set(a,n*12);n++
  }
  if(n)jobs.push({mesh:geo,n,kind:o.kind,atlas:o.atlas,count:n*geo.count/3,data:buf.slice(0,n*12)})
 }
 return {target,small,center,matrix,planes,jobs,k:0,off:0}
};
Forest.prototype.castSlice=function(job,budget=Infinity){
 const g=this.g,{matrix,target,small,jobs}=job;
 this.output(target);
 if(!job.k&&!job.off)g.clear(g.DEPTH_BUFFER_BIT);
 const cast=this.P.cast;
 this.P.castLand.use().set('VP',matrix);
 this.bind(13,this.T.heights||this.T.noise);
 this.bind(8,this.T.needles||this.T.noise);
 this.bind(5,this.T.noise);
 cast.use().each({VP:matrix,tick:0,kind:0,note:0,elevation:13,albedo:5,branchlets:8});
 let cost=0,batch=-1;
 while(job.k<jobs.length&&cost<budget){
  const a=jobs[job.k];
  if(a.land){
   if(batch!==-2){this.P.castLand.use();batch=-2}
   const n0=this.tris;this.visibleGround(a.mesh,job.planes);cost+=this.tris-n0;job.k++;continue
  }
  if(batch!==a.kind){
   cast.use().set('kind',a.kind);batch=a.kind
  }
  if(batch===1||batch===3)this.bind(5,this.T[a.atlas]||this.T.leaf);
  let n=min(a.n-job.off,max(1,floor((budget-cost)*3/a.mesh.count)));
  a.mesh.setInstances(a.data.subarray(job.off*12),n);this.solid(a.mesh,n);
  cost+=n*a.mesh.count/3;
  job.off+=n;
  if(job.off===a.n){job.off=0;job.k++}
 }
 if(job.k<jobs.length)return false;
 const b=this.buffers,k=small?'near':'far';
 if(target===b.work){b.work=b[k];b[k]=target}
 if(small){this.lm1=matrix;this.nearCentre=job.center}
 else{this.lm2=matrix;this.farCentre=job.center}
 this.shadowUpdates=(this.shadowUpdates||0)+1;
 return true
};
Forest.prototype.drawShadows=function(cam,tick,force){
 const g=this.g,B=this.buffers;
 g.colorMask(false,false,false,false);g.enable(g.DEPTH_TEST);
 g.enable(g.POLYGON_OFFSET_FILL);g.polygonOffset(1.38,2.18);
 const reset=this.frame===0||this.sunKey!==this.prevSun||!this.lm1||len(sub(this.focus,this.nearCentre))>=9.2||len(sub(this.focus,this.farCentre))>=29;
 this.sunKey=this.prevSun;
 if(MAP===NIGHT){
  if(reset){
   for(let buf of [B.near,B.far]){this.output(buf);g.clear(g.DEPTH_BUFFER_BIT)}
  }
  this.nearCentre=this.farCentre=this.focus;
  this.lm1=this.lm2=this.anchor(this.focus,70,B.far);this.baking=null
 }else if(reset){
  this.baking=null;
  this.castSlice(this.planShade(false,this.focus.slice(),B.far));
  this.castSlice(this.planShade(true,this.focus.slice(),B.near))
 }else{
  let d1=len(sub(this.focus,this.nearCentre)),d2=len(sub(this.focus,this.farCentre));
  if(!this.baking&&(d1>4.6||d2>16)){
   let small=d1>4.6;
   let speed=this.vehicle.v;
   let z=this.s+clamp(speed*(small?.39:.92),small?-2.7:-6,small?2.7:6);
   let center=[centre(z)+this.vehicle.d,this.focus[1]+rise(z)-rise(this.s),-z];
   this.baking=this.planShade(small,center,B.work);
  }
  if(this.baking){
   let fast=d1>6.8||d2>22;
   if(this.castSlice(this.baking,fast?1150000:405000))this.baking=null
  }
 }
 // The car keeps a separate high-density, live depth projection, including
 // its wheels. No full scene redraw while moving the vehicle or orbiting.
 // Double the live extent and resolution together to retain the wheel's
 // shadow density while covering the companions on both verges.
 const center=[this.focus[0]-.5*this.vehicle.d,this.focus[1],this.focus[2]];
 let vm=this.anchor(center,8.34,B.carDepth);
 this.output(B.carDepth);g.clear(g.DEPTH_BUFFER_BIT);
 this.drawCar(cam,3,vm);this.pals.castDepth(vm);
 g.disable(g.POLYGON_OFFSET_FILL);g.colorMask(true,true,true,true);
 this.shared.lm1=this.lm1;this.shared.lm2=this.lm2;
 this.shared.carShadow=15;this.shared.carProj=vm;this.shared.carTexel=1.2/B.carDepth.w;
 this.bind(15,B.carDepth.z)
};

// Build exact new ground tiles in a dedicated worker ahead of the vehicle.
// WebViews without Workers can prepare identical geometry cooperatively.
Forest.prototype.preloadLand=function(){
 this.groundWorker?.terminate();this.groundWorker=null;
 this.supply=new Map();this.loadingGround=new Set();this.groundWindow=null;
 this.tilePrep=MAP===NIGHT?null:{index:null,task:null,queue:[]};
 if(typeof Worker==='undefined'||MAP===NIGHT)return;
 const js=$('landCode').textContent+'\n'+
 'function sqnum(x){return x*x}\n'+
 'self.onmessage=e=>{MAP=e.data[0];for(const key of e.data[1]){const mesh=makeGround(Math.floor(key/2)*CHUNK,(key&1)===1);self.postMessage({key,mesh},[mesh.a.buffer,mesh.i.buffer])}};';
 const url=URL.createObjectURL(new Blob([js],{type:'text/javascript'}));
 try{
  const worker=this.groundWorker=new Worker(url);
  worker.onmessage=e=>{
   if(this.groundWorker!==worker)return;
   const key=e.data.key,tile=floor(key/2);
   this.loadingGround.delete(key);
   if(!this.land.has(key)&&abs(tile-this.groundWindow)<=((key&1)?17:11))this.supply.set(key,e.data.mesh)
  };
  worker.onerror=event=>{
   event.preventDefault();worker.terminate();
   if(this.groundWorker===worker){this.groundWorker=null;this.loadingGround.clear()}
  };
  this.lookAhead(0)
 }catch{}finally{URL.revokeObjectURL(url)}
};
// On older WebViews the WebGL context is present but a Worker may be
// missing or disallowed. Fill the same tiles a few rows per rendered frame.
// Keep only three additional tile pairs in either direction.
Forest.prototype.feedLand=function(index){
 const job=this.tilePrep;
 if(!job)return;
 if(job.index!==index){
  job.index=index;
  const queue=[];
  for(let d=1;d<=3;d++)for(let dir of [1,-1])for(let far of [0,1]){
   const edge=far?10:4,tile=index+dir*(edge+d),key=tile*2+far;
   if(tile>=-edge&&tile<=floor(END/CHUNK)+edge&&!this.land.has(key))queue.push(key)
  }
  for(const k of this.supply.keys())if(!queue.includes(k))this.supply.delete(k);
  job.queue=queue.filter(k=>!this.supply.has(k));
  const pos=job.queue.indexOf(job.key);
  if(pos<0)job.task=null;
  else if(pos>0)job.queue.unshift(job.queue.splice(pos,1)[0])
 }
 if(!job.queue.length)return;
 const until=performance.now()+.96;
 for(let n=0;n<6&&job.queue.length;n++){
  if(!job.task){
   const key=job.key=job.queue[0];
   job.task=groundRows(floor(key/2)*CHUNK,Boolean(key&1),true)
  }
  const item=job.task.next();
  if(item.done){
   if(!this.land.has(job.key))this.supply.set(job.key,item.value);
   job.queue.shift();job.task=null;break
  }
  if(performance.now()>=until)break
 }
};
// Keep only unconsumed tiles on either side of the active GPU window.
// A U-turn or restart can refill them without storing the whole road.
Forest.prototype.lookAhead=function(index){
 if(!this.groundWorker){if(this.tilePrep)this.feedLand(index);return}
 if(this.groundWindow===index)return;
 this.groundWindow=index;
 const list=[];
 for(let key of this.supply.keys()){
  if(abs(floor(key/2)-index)>((key&1)?17:11))this.supply.delete(key)
 }
 const need=(tile,far)=>{
  if(tile<(far?-10:-4)||tile>floor(END/CHUNK)+(far?10:4))return;
  let key=tile*2+far;
  if(!this.loadingGround.has(key)&&!this.land.has(key)&&!this.supply.has(key)){
   this.loadingGround.add(key);list.push(key)
  }
 };
 for(let i=1;i<=7;i++){
  need(index+4+i,0);need(index+10+i,1);
  if(i<=4){need(index-4-i,0);need(index-10-i,1)}
 }
 if(list.length)this.groundWorker.postMessage([MAP,list])
};
// A captured planar reflection remains in its original world-space projection
// between refreshes. Liquid surfaces reproject it in the current eye space.
// Refresh immediately on a cut, a fast orbit, or a changed plane height.
Forest.prototype.planarDue=function(cam,level,force,planeY){
 if(!level&&MAP!==NIGHT)return false;
 if(MAP===WINTER){
  // Glacial ice is the only planar reflector here. Do not rasterize a
  // mirror in a forest with no possible view of the lake.
  if(this.s<112||this.s>465||outside(frustum(cam.m),[59.5,-3.211,-291.5,56.51,.15,55.51],0))return false;
 }
 const last=this.reflectPose;
 let span=level===1?3:this.eco?3:2;
 if(MAP===NIGHT)span=this.eco&&this.scaleFactor<.78?2:1;
 if(force||!last||this.frame-last.frame>=span||len(sub(last.p,cam.p))>.36||
     dot(last.d,cam.dir)<.99972||abs(last.planeY-planeY)>.065){
  this.reflectPose={frame:this.frame,p:cam.p,d:cam.dir,planeY};return true
 }
 return false
};

// WebGL multi-draw submits disjoint visible runs in a single call.
// On WebViews without it the first and last runs bound one draw.
Forest.prototype.visibleGround=function(geo,planes){
 const b=geo.patches;
 if(!b||this.allPatches){this.solid(geo);return}
 let n=0,last=-1,total=0;
 const {starts,boxes,offsets,counts}=b,end=starts.length-1;
 for(let i=0;i<=end;i++){
  if(i<end&&outside(planes,boxes,i*6))continue;
  const l=starts[i],h=i===end?geo.count:starts[i+1];
  if(l===h)continue;
  if(last===l)counts[n-1]+=h-l;
  else{offsets[n]=l*b.size;counts[n]=h-l;n++}
  last=h;total+=h-l
 }
 if(!n)return;
 const g=this.g;
 g.bindVertexArray(geo.vao);
 if(n>1&&this.multi)this.multi.multiDrawElementsWEBGL(g.TRIANGLES,counts,0,geo.type,offsets,0,n);
 else if(n>1){
  // Platforms without multi-draw merge gaps shorter than two patches.
  let begin=offsets[0]/b.size,end=begin+counts[0];total=0;
  for(let j=1;j<n;j++){
   let a=offsets[j]/b.size;
   if(a-end>3200){
    g.drawElements(g.TRIANGLES,end-begin,geo.type,begin*b.size);
    this.draws++;total+=end-begin;begin=a
   }
   end=a+counts[j]
  }
  g.drawElements(g.TRIANGLES,end-begin,geo.type,begin*b.size);total+=end-begin
 }else g.drawElements(g.TRIANGLES,counts[0],geo.type,offsets[0]);
 this.draws++;this.tris+=total/3
};
