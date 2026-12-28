// The game uses -Z as travel direction. Terrain, body suspension and the
// wheel atlas all use the same road coordinates, s forward and d across.
function corridor(s){
 if(MAP===NIGHT)return 1.78*sin(s*.024-.44)+.98*sin(s*.052+.3)-.46*cos(.081*s);
 if(MAP===COAST)return 3.1*sin(s*.037+.92)+1.55*sin(.075*s-.63)+.66*cos(s*.102)+1.38*sin(s*.042);
 return 5.9*sin(.042*s-.57)+3.38*cos(.071*s+.6)+6.89*sin(.02*s+.4)+1.39*sin(.12*s+1.53)
}
function altitude(s){
 if(MAP===NIGHT)return 0;
 if(MAP===COAST)return .356+.045*sin(.129*s)+.072*sin(.073*s+1.97);
 return mix(1.31+2.21*sin(s*.038-.47)+1.15*sin(s*.085+.63)+.35*cos(s*.156),2.3,smooth(396,431,s))
}
function roadProfile(s,d,x=centre(s)+d,base=rise(s),w=width(s)){
 if(MAP===NIGHT)return 0;
 let a=abs(d);
 let ripple=.042*noise(x*.73,s*.62)+.019*noise(x*1.84,s*1.39)+.012*noise(x*3.62,s*3.47);
 if(MAP===COAST){
  let dune=smooth(4.84,13.4,-d),ridge=smooth(10,45,-d);
  let bay=smooth(1.42,7.2,d);
  let shelf=base-.0345*d-.084*bay+(.027*noise(x*.36,s*.21)+ripple*.48)*(1-.63*bay);
  let drift=.72+.73*sin(s*.075+.334*d)+1.2*noise(x*.151,s*.098)+.24*noise(x*.6,s*.69);
  let bluff=(2.46+6.*smooth(.18,.79,noise(d*.035,s*.029)))*(1.02+.93*noise(d*.053,s*.069));
  let cut=1.-.89*smooth(21,8,abs(s-434))*smooth(21,13,a);
  return shelf+cut*(dune*drift+bluff*ridge)+.25*noise(s*.15,d*.18)*smooth(9,13,d)-smooth(8,21,d)*1.85
 }
 let bank=smooth(w-.63,w+1.32,a),high=smooth(w+1.02,w+10.1,a);
 let open=smooth(48,18,abs(s-291))*(d>0?.89:.023);
 let lodge=smooth(19,6,abs(s-437))*smooth(25,12,a)*(d>0?.93:0);
 let wave=.096*noise(x*.31,s*.18)+ripple+.011*a;
 let shoulder=.64+.41*sin(.085*s+sin(x*.3))+.49*noise(x*.41,s*.25)+.14*noise(x*1.23,s*1.54);
 let slope=1.26+2.55*noise(d*.063,s*.054)+.53*cos(d*.784+s*.075)+.25*noise(x*.64,s*.61);
 let mountain=smooth(12,56,a)*(4.72+10.5*noise(d*.03,s*.024)+1.75*cos(s*.085+d*.33)+.8*noise(x*.35,s*.39));
 let earth=base+wave+(shoulder*bank+high*slope+mountain)*(1-open)*(1-lodge);
 if(d>0)earth=mix(earth,-4.18+.18*noise(s*.22,d*.14),smooth(68,33,abs(s-292))*smooth(8,19,d));
 return earth
}
function* routeGround(s0,far,split){
 if(MAP===NIGHT){
  const m=new MeshData();
  m.grid(4,12,(u,t)=>{
   let s=s0+t*CHUNK,d=mix(-36,36,u);m.v([centre(s)+d,0,-s],up,d,s,white,1)
  });
  return m.pack()
 }
 let half=[],bands=far?[[0,6,14],[6,10,7],[10,19,6],[19,48,6],[48,115,5]]:
   [[0,3.8,83],[3.8,6,28],[6,10,18],[10,19,12],[19,48,10],[48,115,5]];
 for(let [start,stop,count]of bands)for(let j=0;j<count;j++)half.push(mix(start,stop,j/count));
 half.push(115);
 let coords=half.slice(1).reverse().map(x=>-x).concat(half);
 if(MAP===COAST)coords=coords.filter(d=>d<=21);
 const nx=coords.length-1,nz=far?18:202;
 const m=new SurfaceTile(nx,nz,true);
 for(let j=0;j<=nz;j++){
  const t=j/nz,s=s0+t*CHUNK,c=centre(s),h=rise(s),w=width(s);
  for(let i=0;i<=nx;i++){
   let d=coords[i],x=c+d,y=roadProfile(s,d,x,h,w),a=abs(d);
   let edge=smooth(w-.56,w+1.87,a);
   m.point(x,y,-s,d,s,edge,noise(x*.36,s*.24),0,clamp(.94+.12*(y-h),.56,1))
  }
  if(split&&j%3===2)yield
 }
 if(split)yield;

 for(let j of [0,nz]){
  let s=s0+j*CHUNK/nz;
  for(let i=0;i<=nx;i++){
   let k=12*(j*(nx+1)+i),x=m.a[k],d=coords[i],e=max(.064,abs(d)*.015);
   let N=unit([roadProfile(s,d-e)-roadProfile(s,d+e),2*e,roadProfile(s+e,x-centre(s+e))-roadProfile(s-e,x-centre(s-e))]);
   m.a[k+3]=N[0];m.a[k+4]=N[1];m.a[k+5]=N[2]
  }
 }
 yield* m.surface(split);
 return yield* m.indexed(split)
}

// Dense in the tyre corridor, coarser out on the hills. Fill typed arrays
// directly rather than growing dynamic JS arrays during a tile handoff.
class SurfaceTile{
 constructor(nx,nz,skirts){
  this.nx=nx;this.nz=nz;this.w=nx+1;
  const points=this.w*(nz+1+(skirts?2:0));
  this.a=mat(points*12);
  this.i=points<65536?new Uint16Array((nz+(skirts?2:0))*nx*6):new Uint32Array((nz+(skirts?2:0))*nx*6);
  this.cursor=0;this.skirts=skirts;
  this.pattern='land:'+nx+'/'+nz+'/'+(+skirts)
 }
 point(x,y,z,d,s,a,b,c,t){
  const buf=this.a,k=this.cursor;
  buf[k]=x;buf[k+1]=y;buf[k+2]=z;
  buf[k+6]=d;buf[k+7]=s;buf[k+8]=a;buf[k+9]=b;buf[k+10]=c;buf[k+11]=t;
  this.cursor+=12
 }
 *surface(split){
  const {a,w,nx,nz,skirts}=this;
  // Centre differences in world coordinates. Remove the sideways change in
  // path centre from the longitudinal derivative to keep camber continuous.
  const ratio=.5*nz/CHUNK;
  for(let j=1;j<nz;j++){
   const size=w*12;
   for(let x=0;x<=nx;x++){
    const i=(j*w+x)*12,left=x===0?i:i-12,right=x===nx?i:i+12;
    const gx=(a[right+1]-a[left+1])/(a[right]-a[left]);
    const gz=(a[i+size+1]-a[i-size+1]-gx*(a[i+size]-a[i-size]))*ratio;
    const f=1/sqrt(1+gx*gx+gz*gz);
    a[i+3]=-gx*f;a[i+4]=f;a[i+5]=gz*f
   }
   if(split&&j%24===0)yield
  }
  if(skirts){
   for(let j of [0,nz]){
    let k=this.cursor;
    a.copyWithin(k,j*w*12,(j+1)*w*12);
    for(let x=0;x<w;x++){
     a[k+1]-=max(1.74,abs(a[k+6])*.076);
     k+=12
    }
    this.cursor=k
   }
  }
  if(split)yield
 }
 *indexed(split){
  const {a,i,nx,nz,w,skirts}=this;
  const sx=nx>=180?20:14,sz=nz>98?20:16;
  const full=nx*nz<1700;
  const boxes=[],starts=[];
  let k=0;
  // Vertices remain shared across patch boundaries; the index pattern is
  // identical between tiles and its GPU buffer is shared for the map.
  for(let z=0;z<nz;z+=sz){
   for(let x=0;x<nx;x+=sx){
    const east=min(nx,x+sx),south=min(nz,z+sz);
    let x0=1e9,y0=1e9,z0=1e9,x1=-1e9,y1=-1e9,z1=-1e9;
    starts.push(k);
    for(let j=z;j<=south;j++){
     for(let l=x;l<=east;l++){
      let t=(j*w+l)*12,u=a[t],v=a[t+1],h=a[t+2];
      x0=min(x0,u);y0=min(y0,v);z0=min(z0,h);
      x1=max(x1,u);y1=max(y1,v);z1=max(z1,h);
      if(j<south&&l<east){
       let d=j*w+l;
       i[k++]=d;i[k++]=d+1;i[k++]=d+w+1;
       i[k++]=d;i[k++]=d+w+1;i[k++]=d+w
      }
     }
    }
    boxes.push(.5*(x0+x1),.5*(y0+y1),.5*(z0+z1),.5*(x1-x0)+.08,.5*(y1-y0)+.12,.5*(z1-z0)+.08)
   }
   if(split)yield
  }
  if(k!==nx*nz*6)throw Error('Ground patch range');
  starts.push(k);
  if(skirts){
   for(let j of [0,1]){
    const from=j*nz*w,into=(nz+1+j)*w;
    for(let l=0;l<nx;l++){
     const d=from+l,o=into+l;
     i[k++]=d;i[k++]=d+1;i[k++]=o+1;i[k++]=d;i[k++]=o+1;i[k++]=o
    }
   }
  }
  if(k!==i.length||this.cursor!==a.length)throw Error('Surface extent');
  const mesh={a,i,n:k,pattern:this.pattern};
  if(!full){mesh.starts=new Int32Array(starts);mesh.boxes=mat(boxes)}
  return mesh
 }
}
