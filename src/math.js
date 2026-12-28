'use strict';
const {sin,cos,tan,atan,atan2,sqrt,hypot,abs,max,min,exp,sign,floor,round,ceil,PI,pow}=Math;
const TAU=2*PI,RAD=PI/180,clamp=(v,lo=0,hi=1)=>min(hi,max(lo,v)),F=Math.fround;
function mix(a,b,t){return a+(b-a)*t}
function smooth(a,b,c){let t=clamp((c-a)/(b-a));return t*t*(3-2*t)}
function damp(a,b,k,dt){return mix(a,b,1-exp(-k*dt))}
function near(a,b){return atan2(sin(b-a),cos(b-a))}
function rnd(seed){return (a=0,b=1)=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return a+(b-a)*(((t^t>>>14)>>>0)/4294967296)}}
function lattice(x,y){let v=Math.imul(x,92837111)^Math.imul(y,689287499);v=Math.imul(v^v>>>13,1274126177);return ((v^v>>>16)>>>0)*4.656612873077393e-10-1}
function noise(x,y){
 const i=floor(x),j=floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);
 return mix(mix(lattice(i,j),lattice(i+1,j),u),mix(lattice(i,j+1),lattice(i+1,j+1),u),v)
}
const V=(x=0,y=0,z=0)=>[x,y,z],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s],mad=(a,b,t)=>[a[0]+b[0]*t,a[1]+b[1]*t,a[2]+b[2]*t],vlerp=(a,b,t)=>a.map((x,j)=>mix(x,b[j],t)),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=v=>sqrt(dot(v,v)),unit=a=>mul(a,1/max(.0000001,len(a)));
const up=[0,1,0],right=[1,0,0],forward=[0,0,-1],zero=[0,0,0],white=[1,1,1],mat=x=>new Float32Array(x),eye4=()=>mat([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]),I=eye4();
const basis=(x,y,z,t)=>mat([x[0],x[1],x[2],0, y[0],y[1],y[2],0, z[0],z[1],z[2],0, t[0],t[1],t[2],1]);
function mm(a,b){
 let o=mat(16);
 for(let i=0;i<16;i+=4)for(let j=0;j<4;j++)o[i+j]=a[j]*b[i]+a[4+j]*b[i+1]+a[8+j]*b[i+2]+a[12+j]*b[i+3];
 return o
}
function vec(M,v,w=1){
 return [0,1,2].map(j=>v[0]*M[j]+v[1]*M[j+4]+v[2]*M[j+8]+M[j+12]*w)
}
function transform(pos,yaw=0,pitch=0,roll=0){
 let u=cos(yaw),v=sin(yaw),a=cos(pitch),b=sin(pitch),c=cos(roll),d=sin(roll);
 return basis([u*c+v*b*d,a*d,-v*c+u*b*d],[-u*d+v*b*c,a*c,v*d+u*b*c],[v*a,-b,u*a],pos)
}
function cameraView(p,f,top=up){
 let z=unit(sub(p,f)),x=unit(cross(top,z)),y=cross(z,x);
 return mat([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,p),-dot(y,p),-dot(z,p),1])
}
function persp(y,aspect,near,far){let k=1/tan(y/2),a=near-far;return mat([k/aspect,0,0,0,0,k,0,0,0,0,(far+near)/a,-1,0,0,2*near*far/a,0])}
function ortho(w,h,n,f){return mat([1/w,0,0,0,0,1/h,0,0,0,0,2/(n-f),0,0,0,(f+n)/(n-f),1])}
function viewScene(p,look,angle,aspect,far=160,top=up,near=.14){
 let view=cameraView(p,look,top),proj=persp(angle,aspect,near,far);
 return {p,look,angle,aspect,near,far,view,proj,m: mm(proj,view),dir:unit(sub(look,p)),right:[view[0],view[4],view[8]],up:[view[1],view[5],view[9]]}
}
function project(cam,v){let p=vec(cam.view,v),k=-p[2];return [p[0]*cam.proj[0]/k-cam.proj[8],p[1]*cam.proj[5]/k-cam.proj[9],k]}
const $=id=>document.getElementById(id), $all=sel=>[...document.querySelectorAll(sel)];
const nextFrame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
function getBytes(s){let t=atob(s),b=new Uint8Array(t.length);for(let i=0;i<b.length;i++)b[i]=t.charCodeAt(i);return b}
async function decodeFile(s,packed=false){
 let bytes=await assetBytes(s);
 let stream=new Blob([bytes]).stream();
 if(bytes[0]===31&&bytes[1]===139)stream=stream.pipeThrough(new DecompressionStream('gzip'));
 let data=await new Response(stream).arrayBuffer(),u=new Uint8Array(data),end=4+new DataView(data).getUint32(0,true);
 let desc=JSON.parse(new TextDecoder().decode(u.subarray(4,end)));
 let map={};
 for(let q of desc.meshes){
  let n=q.n,k=q.c,b=q.offset+end,arr=new Uint8Array(n*16),short=new Uint16Array(arr.buffer),norm=new Int16Array(arr.buffer);
  // Restore repeated axle bytes exactly before independence of the
  // four wheels during steering, suspension travel and braking.
  if(q.predict!==undefined){
   const base=q.predict+end;
   for(let j=0;j<q.bytes;j++)u[b+j]+=u[base+j]
  }
  let a=packed?arr:new Float32Array(n*12);
  for(let c=0;c<16;c++)for(let j=c;j<arr.length;j+=16)arr[j]=u[b++];
  let px=0,py=0,pz=0;
  for(let i=0;i<n;i++){
   let j=i*8,t=i*12;
   px=(px+short[j])&65535;py=(py+short[j+1])&65535;pz=(pz+short[j+2])&65535;
   if(packed){short[j]=px;short[j+1]=py;short[j+2]=pz;continue}
   a[t]=px*q.span[0]/65535+q.lo[0];a[t+1]=py*q.span[1]/65535+q.lo[1];a[t+2]=pz*q.span[2]/65535+q.lo[2];
   let x=norm[j+3]/32767,y=norm[j+4]/32767,z=1-abs(x)-abs(y);
   if(z<0){let X=(1-abs(y))*(x<0?-1:1);y=(1-abs(x))*(y<0?-1:1);x=X}
   let r=1/sqrt(x*x+y*y+z*z);
   a[t+3]=x*r;a[t+4]=y*r;a[t+5]=z*r;
   a[t+6]=short[j+5]*q.du[0]/65535+q.uv[0];a[t+7]=short[j+6]*q.du[1]/65535+q.uv[1];
   a[t+8]=arr[i*16+14]/255;a[t+9]=arr[i*16+15];a[t+10]=1;a[t+11]=1
  }
  let ids=n<65536||q.groups?new Uint16Array(k):new Uint32Array(k),bytes=new Uint8Array(ids.buffer),s=ids.BYTES_PER_ELEMENT;
  for(let c=0;c<s;c++)for(let j=c;j<bytes.length;j+=s)bytes[j]=u[b++];
  for(let i=1;i<ids.length;i++)ids[i]+=ids[i-1];
  map[q.name]={a,i:ids,atlas:q.atlas||'',n:k,attrib:packed?{groups:q.groups,lo:q.lo,span:q.span,uvRect:[...q.uv,...q.du]}:null}
 }
 return {map,desc}
}
class MeshData{
 constructor(){this.a=[];this.i=[]}
 v(p,n,u=0,v=0,c=white,k=0){let i=this.a.length/12;this.a.push(...p,...n,u,v,c[0],c[1],c[2],k);return i}
 quad(a,b,c,d,flip=false){if(flip)this.i.push(a,d,c,a,c,b);else this.i.push(a,b,c,a,c,d)}
 grid(w,h,fn,flip=false){
  const o=this.a.length/12;
  for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
   fn(i/w,j/h,i,j);
   if(i&&j){let d=o+j*(w+1)+i;this.quad(d-w-2,d-w-1,d,d-1,flip)}
  }
  return this
 }
 recalc(){
  const {a,i}=this;
  for(let j=0;j<a.length;j+=12)a[j+3]=a[j+4]=a[j+5]=0;
  for(let j=0;j<i.length;j+=3){
   let p=i[j]*12,q=i[j+1]*12,t=i[j+2]*12;
   let x=a[q]-a[p],y=a[q+1]-a[p+1],z=a[q+2]-a[p+2],u=a[t]-a[p],v=a[t+1]-a[p+1],w=a[t+2]-a[p+2];
   for(let s of [p,q,t]){a[s+3]+=y*w-z*v;a[s+4]+=z*u-x*w;a[s+5]+=x*v-y*u}
  }
  for(let j=0;j<a.length;j+=12){let l=1/max(1e-7,hypot(a[j+3],a[j+4],a[j+5]));for(let k=3;k<=5;k++)a[j+k]*=l}
  return this
 }
 pack(){return {a:mat(this.a),i:this.a.length/12<65536?new Uint16Array(this.i):new Uint32Array(this.i),n:this.i.length}}
}
