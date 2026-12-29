// Upload quantized positions, octahedral normals, UV, AO and material ID in their
// native 16-byte representation. Re-expand them in the vertex stage without a
// second quantization or float32 vertex copy on the CPU.
Forest.prototype.useTexture=async function(label){
 if(this.T[label])return;
 const g=this.g,data=await assetBytes(this.files[label+'.webp']);
 const pic=await createImageBitmap(new Blob([data],{type:'image/webp'}),{premultiplyAlpha:'none',colorSpaceConversion:'none'});
 let t=this.T[label]=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);
 const W=pic.width,H=pic.height;
 this.textureBytes.set(label,ceil(W*H*16/3));
 g.texStorage2D(g.TEXTURE_2D,1+floor(Math.log2(max(W,H))),g.RGBA8,W,H);
 g.texSubImage2D(g.TEXTURE_2D,0,0,0,g.RGBA,g.UNSIGNED_BYTE,pic);
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);
 if(this.aniso)g.texParameterf(g.TEXTURE_2D,this.aniso.TEXTURE_MAX_ANISOTROPY_EXT,4);
 g.generateMipmap(g.TEXTURE_2D);pic.close()
};
// The i6 / L9 assemblies have the same normalized tyre section but their
// radii and handed offsets differ. Preserve all their original faces. Fit a
// separate moulded skin with rolled sidewalls, shoulders and sipes over them.
// Encoded directly in the existing 16-byte vertex format, shared by four hubs.
function tyreMould(id,radius){
 const x0=.15,z0=radius+.008,attr={lo:[-x0,-z0,-z0],span:[2*x0,2*z0,2*z0],uvRect:[0,0,1,1]};
 const section=[
  [-.329,.744],[-.334,.751],[-.339,.758],[-.343,.781],[-.346,.805],[-.347,.826],
  [-.348,.843],[-.346,.866],[-.343,.884],[-.338,.901],[-.332,.916],[-.323,.935],
  [-.309,.953],[-.294,.967],[-.277,.978],[-.251,.988],[-.223,.996],[-.184,1.001],
  [-.123,1.001],[.135,1.001],[.196,1.001],[.23,.994],[.259,.986],[.293,.973],
  [.312,.957],[.327,.938],[.337,.92],[.342,.906],[.346,.88],[.347,.857],
  [.347,.829],[.345,.798],[.341,.77],[.334,.752],[.327,.745]];
 const n=180,period=72;
 const rows=[[-.336,-.18,-.37],[-.161,-.067,.16],[-.051,.062,-.11],[.078,.173,.17],[.191,.341,-.35]];
 const m=new MeshData();
 function layer(x,r,a,nx,nr,ao,k){
  let y=cos(a),z=sin(a);
  m.v([x*radius,r*y*radius,r*z*radius],unit([nx,nr*y,nr*z]),k,r,[ao,0,0],0)
 }
 m.grid(n,section.length-1,(u,v,i,j)=>{
  let [x,r]=section[j],p=section[max(0,j-1)],q=section[min(section.length-1,j+1)];
  layer(x,r,TAU*u,p[1]-q[1],q[0]-p[0],mix(.968,.511,smooth(.884,.967,r)),0)
 });
 // Angular width and the phase of each row are intentionally staggered.
 // Chamfered edges carry the highlight rather than alpha-mapped lines.
 for(let b=0;b<rows.length;b++){
  let [left,right,slant]=rows[b];
  const knots=[.0,.049,.184,.353,.527,.718,.904,.966,1.];
  const row=knots.map(t=>{
   let x=mix(left,right,t),j=9;
   while(section[j][0]<x)j++;
   let p=section[j-1],q=section[j],f=clamp((x-p[0])/(q[0]-p[0]));
   let r=mix(p[1],q[1],f),nx=p[1]-q[1],nr=q[0]-p[0];
   let d=1/max(.00001,hypot(nx,nr));
   return [x,r,nx*d,nr*d,t]
  });
  for(let rep=0;rep<period;rep++){
   let phase=rep+.318*(b%3),delta=TAU/period;
   m.grid(row.length-1,6,(u,v,i,j)=>{
    let [x,r,c,d,t]=row[i];
    let V=[0,.049,.119,.5,.891,.953,1.][j],q=V-.5;
    let scale=(.756+.06*cos(rep*1.374+b))*(1.-.099*abs(2.*t-1.));
    let angle=(phase+q*scale+slant*(t-.5)+.044*sin(t*5.72))*delta;
    let across=smooth(0,.095,t)*smooth(1.,.908,t);
    let bevel=across*smooth(0,.113,V)*smooth(1.,.899,V);
    let h=mix(-.00132,.00311,bevel)/radius;
    let s=sin(angle),w=cos(angle),roll=(2.*t-1.)*(1.-across)*1.76;
    let edge=q*(1.-bevel)*3.84;
    let N=unit([c+d*roll,(d-c*roll)*w-edge*s,(d-c*roll)*s+edge*w]);
    m.v([(x+c*h)*radius,(r+d*h)*radius*w,(r+d*h)*radius*s],N,bevel,r,[.643+.353*bevel,0,0],0)
   })
  }
 }
 const count=m.a.length/12,data=new ArrayBuffer(16*count);
 const v=new Uint16Array(data),sn=new Int16Array(data),b=new Uint8Array(data);
 for(let i=0;i<count;i++){
  let s=i*12,j=i*8,a=m.a;
  for(let k=0;k<3;k++)v[j+k]=round(clamp((a[s+k]-attr.lo[k])/attr.span[k])*65535);
  let nx=a[s+3],ny=a[s+4],nz=a[s+5],l=1./max(.00001,abs(nx)+abs(ny)+abs(nz));
  nx*=l;ny*=l;
  if(nz<0){let old=nx;nx=(1.-abs(ny))*(old<0?-1:1);ny=(1.-abs(old))*(ny<0?-1:1)}
  sn[j+3]=round(nx*32767);sn[j+4]=round(ny*32767);
  v[j+5]=round(a[s+6]*65535);v[j+6]=round(a[s+7]*62000);
  b[j*2+14]=round(a[s+8]*255);b[j*2+15]=id===1?7:8
 }
 const geo={a:new Uint8Array(data),i:new Uint16Array(m.i),attrib:attr};
 geo.reverse={lo:[x0,-z0,-z0],span:[-2*x0,2*z0,2*z0],uvRect:attr.uvRect};
 return geo
}
// Adaptive midpoint subdivision of smooth exterior panels. The midpoint
// lies on a cubic Hermite arc with tangents in the endpoint tangent planes.
// Only interior edges shared by exactly two faces of the same finish qualify.
// All shipped vertices, crease boundaries, seals, UV seams and badges remain.
function refineBody(data,allowed,inspect=null){
 const {a,i,attrib}=data,n=a.byteLength/16,span=attrib.span;
 const v=new Uint16Array(a.buffer,a.byteOffset,n*8),normal=new Int16Array(v.buffer,v.byteOffset,v.length);
 const tri=new Uint32Array(i.length);
 let cursor=0;
 for(let [base,count] of attrib.groups||[[0,i.length]]){
  const to=cursor+count;
  for(;cursor<to;cursor++)tri[cursor]=base+i[cursor]
 }
 const qual=new Uint8Array(n),frames=mat(6*n);
 const sx=span[0]/65535,sy=span[1]/65535,sz=span[2]/65535;
 if(min(sx,sy,sz)<=0)return;
 for(let j=0;j<n;j++){
  let e=j*8,t=j*6;
  frames[t]=v[e]*sx;frames[t+1]=v[e+1]*sy;frames[t+2]=v[e+2]*sz;
  if(!allowed[a[j*16+15]])continue;
  qual[j]=1;
  let x=normal[e+3]/32767,y=normal[e+4]/32767,z=1.-abs(x)-abs(y);
  if(z<0){let q=(1.-abs(y))*(x<0?-1:1);y=(1.-abs(x))*(y<0?-1:1);x=q}
  let k=1/sqrt(x*x+y*y+z*z);
  frames[t+3]=x*k;frames[t+4]=y*k;frames[t+5]=z*k
 }
 let pairs=new Map(),mid=new Uint32Array(tri.length);
 let index=[],changes=[],directions=[];
 const edge=(j,k,h,slot)=>{
  if(!qual[j]||a[16*j+15]!==a[16*k+15])return;
  const u=j*6,w=k*6;
  let dx=frames[w]-frames[u],dy=frames[w+1]-frames[u+1],dz=frames[w+2]-frames[u+2];
  let l2=dx*dx+dy*dy+dz*dz;
  if(l2<.000396||l2>.931)return;
  let x=frames[u+3],y=frames[u+4],z=frames[u+5],p=frames[w+3],q=frames[w+4],r=frames[w+5];
  const d=x*p+y*q+z*r;
  if(d<.797||d>.999981)return;
  const d0=dx*x+dy*y+dz*z,d1=dx*p+dy*q+dz*r;
  if(d0*d1>.000012*l2||sqnum(d0+d1)>.0049*l2)return;
  const key=min(j,k)*n+max(j,k),seen=pairs.get(key);
  if(seen===-1)return;
  const o=h*6,hx=frames[o]-frames[u],hy=frames[o+1]-frames[u+1],hz=frames[o+2]-frames[u+2];
  const a2=(sqnum(hy*dz-hz*dy)+sqnum(hz*dx-hx*dz)+sqnum(hx*dy-hy*dx))/l2;
  if(seen===undefined){pairs.set(key,[slot,a2]);return}
  // A non-manifold joint keeps its authored crease.
  if(seen.length===3){
   mid[seen[0]]=0;mid[seen[2]]=0;pairs.set(key,-1);return
  }
  const width=sqrt(min(a2,seen[1]));
  if(width<.0023){pairs.set(key,-1);return}
  let ox=(d1*p-d0*x)*.125,oy=(d1*q-d0*y)*.125,oz=(d1*r-d0*z)*.125;
  const sag=sqrt(ox*ox+oy*oy+oz*oz);
  if(sag<.000064){pairs.set(key,-1);return}
  const amount=min(1,.00247/sag,.087*width/sag,.053*sqrt(l2)/sag);
  const fraction=.482*(d0+d1)/l2;
  let nx=x+p-dx*fraction,ny=y+q-dy*fraction,nz=z+r-dz*fraction;
  let length=abs(nx)+abs(ny)+abs(nz);
  nx/=length;ny/=length;
  if(nz<0){let temp=(1-abs(ny))*(nx<0?-1:1);ny=(1-abs(nx))*(ny<0?-1:1);nx=temp}
  let id=n+index.length/2;
  mid[seen[0]]=mid[slot]=id;seen.push(slot);
  index.push(j,k);changes.push(ox*amount,oy*amount,oz*amount);directions.push(nx,ny)
 };
 for(let j=0;j<tri.length;j+=3){
  const x=tri[j],y=tri[j+1],z=tri[j+2];
  if(!qual[x]&&!qual[y]&&!qual[z])continue;
  edge(x,y,z,j);edge(y,z,x,j+1);edge(z,x,y,j+2)
 }
 if(!index.length)return;
 const points=n+index.length/2;
 const output=new Uint8Array(points*16),coord=new Uint16Array(output.buffer),signed=new Int16Array(output.buffer);
 output.set(a);let worst=0;
 for(let j=0;j<index.length;j+=2){
  const u=index[j],w=index[j+1],p=n+j/2,e=p*8;
  let dx=0;
  for(let k=0;k<3;k++){
   const avg=(v[u*8+k]+v[w*8+k])*.5;
   coord[e+k]=clamp(round(avg+changes[j*1.5+k]*65535/span[k]),0,65535);
   dx+=sqnum((coord[e+k]-avg)*span[k]/65535)
  }
  worst=max(worst,dx);
  signed[e+3]=round(directions[j]*32767);signed[e+4]=round(directions[j+1]*32767);
  for(let k=5;k<=6;k++)coord[e+k]=(v[u*8+k]+v[w*8+k]+1)>>1;
  output[p*16+14]=(a[u*16+14]+a[w*16+14]+1)>>1;output[p*16+15]=a[u*16+15]
 }
 const dest=new Uint32Array(tri.length+index.length*3);
 let at=0;
 const face=(x,y,z)=>{dest[at++]=x;dest[at++]=y;dest[at++]=z};
 const one=(a,b,c,u)=>{face(a,u,c);face(u,b,c)};
 const two=(a,b,c,u,w)=>{face(u,b,w);face(a,u,w);face(a,w,c)};
 for(let j=0;j<tri.length;j+=3){
  const a=tri[j],b=tri[j+1],c=tri[j+2],u=mid[j],w=mid[j+1],t=mid[j+2];
  switch((u>0)+2*(w>0)+4*(t>0)){
   case 0:face(a,b,c);break;
   case 1:one(a,b,c,u);break;
   case 2:one(b,c,a,w);break;
   case 3:two(a,b,c,u,w);break;
   case 4:one(c,a,b,t);break;
   case 5:two(c,a,b,t,u);break;
   case 6:two(b,c,a,w,t);break;
   case 7:face(a,u,t);face(u,b,w);face(t,w,c);face(u,w,t);break;
  }
 }
 inspect?.(tri,mid,index);
 return {a:output,i:dest.subarray(0,at),attrib:{...attrib,groups:null},added:(at-tri.length)/3,worst:sqrt(worst)}
}
function prepareModel({map,desc},id){
 const allowed=new Uint8Array(256);
 if(id){
  for(let i=0;i<desc.finish.length;i++)if([1,2,4,5,40,41].includes(desc.finish[i]))allowed[i]=1;
  map.tyres=tyreMould(id,FLEET[id].rad)
 }else for(let k of [4,7,14,35,37,40,42,81,85])allowed[k]=1;
 let panelDetail=0,panelOffset=0;
 for(let name of ['enamel','glazing']){
  let mesh=refineBody(map[name],allowed);
  if(mesh){
   map[name+'Plus']=mesh;
   panelDetail+=mesh.added;panelOffset=max(panelOffset,mesh.worst)
  }
 }
 const actual=desc.meshes.filter(q=>!['compact','ring0','ring1'].includes(q.name)).reduce((a,q)=>a+q.c/3*(q.name.startsWith('rim')?2:1),0);
 return {map,panelDetail,panelOffset,actual,wheels:desc.wheels,colors:desc.colors,finish:desc.finish}
}
// Each car keeps its own vertex buffers. A selection rebinds the palette
// and the wheels; routes never invalidate vehicle geometry.
Forest.prototype.uploadModel=async function(map){
 const car={},g=this.g;
 let mark=performance.now();
 try{
  for(const [name,mesh] of Object.entries(map)){
   const geo=car[name]=new Geometry(g,mesh);
   if(mesh.reverse)geo.reverse=mesh.reverse;
   if(performance.now()-mark>5){await nextFrame();mark=performance.now()}
  }
 }catch(e){for(let o of Object.values(car))o.drop();throw e}
 return car
};
Forest.prototype.modelReady=function(id){
 const spec=FLEET[id];
 if(this.models[id])return this.models[id];
 return this.models[id]=Promise.all([
  this.shop.build('car',id,this.files[spec.mesh+'.gz']),this.useTexture(spec.plate)
 ]).then(async([{map,...props}])=>{
  const car=await this.uploadModel(map);
  return {id,spec,car,...props}
 }).catch(e=>{delete this.models[id];throw e})
};
Forest.prototype.originalReady=function(){
 if(!this.hiRes)this.hiRes=this.shop.build('full',0,this.files['full.gz'])
  .then(map=>this.uploadModel(map)).catch(e=>{this.hiRes=null;throw e});
 return this.hiRes
};
Forest.prototype.fineCar=async function(){
 if(this.id!==0)return this.car;
 const full=await this.originalReady();
 this.completeMega=full;
 if(this.id===0)this.fullCar=full;
 return full
};
Forest.prototype.useModel=function(model,full){
 if(this.id!==model.id){
  const {colors,finish,...props}=model;
  Object.assign(this,props);
  this.palette(colors,finish)
 }
 this.fullCar=model.id?null:full||this.completeMega||null;
 if(full)this.completeMega=full
};
Forest.prototype.drawCar=function(cam,pass,VP){
 const g=this.g,cast=pass>=3,small=pass!==0||this.quality===0;
 const full=this.original&&this.fullCar&&pass===0?this.fullCar:null;
 let P=cast?this.P.castCar:this.P.car;
 P.use().each(this.shared).each({VP,observer:cam.p,pass,albedo:5,palette:6,flexSize:this.spec.rad-.021,carType:this.id,cityIrradiance:11,earlier:12});
 if(!cast){this.bind(5,this.T[this.spec.plate]);this.bind(6,this.T.palette);this.bind(11,this.T.lamps||this.T.noise);this.bind(12,this.buffers.cubeOld?.c||this.buffers.cube.c,true)}
 const part=(geo,t=geo.attrib)=>{
  P.set('carMin',t.lo).set('carScale',t.span);
  if(!cast)P.set('carUV',t.uvRect);
  this.solid(geo)
 };
 P.set('model',this.vehicle.body).set('flex',0);
 part(!small&&this.car.enamelPlus||(!this.id&&pass!==0?this.car.compact:this.car.enamel));
 if(pass===0)part(full?full.salon:this.car.trim);
 P.set('flex',1);
 for(let j=0;j<4;j++){
  P.set('model',this.vehicle.axles[j]);
  part(this.id?this.car['wheel'+j]:full?full['completeWheel'+j]:this.car[(small?'ring':'rim')+(j%2)]);
  if(!small&&this.car.tyres){
   const t=this.car.tyres;
   part(t,j%2?t.reverse:t.attrib)
  }
 }
 if(!cast){g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);g.depthMask(false)}
 P.set('model',this.vehicle.body).set('flex',0);if(full)part(full.privacy);part(!small&&this.car.glazingPlus||this.car.glazing);
 if(!cast){g.disable(g.BLEND);g.depthMask(true)}
};
