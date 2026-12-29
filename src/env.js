// Hong Kong after rain. The outward-facing windows, luminous signs, streetside
// objects and passing trams are already in the city scene. Index radiance
// geometry by street block when loading the map. One draw per visible strip
// in each direction replaces six independent traversals of the whole city.
GLSL.streetRay=`
layout(location=0) in vec3 point;
layout(location=1) in vec2 uv;
layout(location=2) in vec4 paint;
uniform mat4 VP;
uniform vec4 pose;
centroid out vec2 st;
centroid out vec3 wp;
out vec4 material;
void main(){
 wp=point;
 wp.xz=mat2(pose.z,-pose.w,pose.w,pose.z)*point.xz+pose.xy;
 st=uv;material=paint;
 gl_Position=VP*vec4(wp,1.);
}`;
GLSL.streetRadiance=`
centroid in vec2 st;
in vec4 material;
centroid in vec3 wp;
uniform vec3 observer,skyCol;
uniform sampler2D posters,lampMap;
uniform float tick,ldr;
out vec4 frag;
void main(){
 int k=int(material.a*255.+.5);
 vec3 base=material.rgb*1.25,energy=vec3(0.);
 vec3 lamp=texture(lampMap,(vec2(wp.x,-wp.z)+vec2(17.,64.))/vec2(34.,560.)).rgb;
 vec3 room=srgb(base);
 vec3 c=room*(skyCol+lamp*lamp*2.32+.018);
 if((k>=34&&k<=38)||k==41||k==60){
  vec3 light=texture(posters,st).rgb;
  float power=k==34?2.13:k==35?5.76:k==36?1.23:k==37?1.84:k==38?1.08:3.76;
  float scan=fract(tick*.161+.071*wp.x+.032*wp.y);
  if(k==60)power*=.843+.454*exp(-sq(11.*(scan-.5)));
  c=srgb(light)*power*base;
 }else if(k==32||k==51){
  c=room*(.051+.785*step(.408,base.g));
 }else if(k==42||k==9||k==43||k==46||k==52||k==53||k==55||k==59||k==61||k==57){
  c+=room*(k==53?5.1:k==55?8.3:k==52?8.91:k==59?10.:k==61?4.91:k==46?3.91:k==9?2.67:1.44);
 }
 float fall=1.-smoothstep(42.,64.,length(wp-observer));
 c=mix(vec3(.079,.084,.144),c,.986*fall);
 frag=vec4(ldr>.5?sqrt(c*.125):c,1.);
}`;
// A 20 byte radiance vertex, with its exact world position. The main scene
// continues to draw the full meshes and the wet road has its own projection.
function glowData(items,moving=false){
  const bins=Array.from({length:60},()=>[]),glowing=new Set([9,32,34,35,36,37,38,41,42,43,46,51,52,53,55,57,59,60,61]);
  for(let [name,o] of items){
   if(!o.instances.length||name.startsWith('tower')||o.detailOnly)continue;
   const {a,i}=o.mesh;
   const keep=[];
   let flat=name.startsWith('flat');
   for(let j=0;j<i.length;j+=3){
    const u=i[j]*12,v=i[j+1]*12,w=i[j+2]*12,k=round(a[u+11]);
    const dx=a[v]-a[u],dy=a[v+1]-a[u+1],dz=a[v+2]-a[u+2],
     ex=a[w]-a[u],ey=a[w+1]-a[u+1],ez=a[w+2]-a[u+2];
    const area=sqnum(dy*ez-dz*ey)+sqnum(dz*ex-dx*ez)+sqnum(dx*ey-dy*ex);
    const luminous=glowing.has(k);
    if(flat&&a[u+5]<-.26)continue;
    if(area<(luminous?.000036:moving?.000072:flat?.2025:name==='bar'?.0013:.0064))continue;
    if(flat&&a[u+1]>21&&k!==32)continue;
    keep.push(u,v,w)
   }
   for(const b of o.instances){
    const tx=moving?0:b[0],ty=moving?0:b[1],tz=moving?0:b[2],ca=moving?1:cos(b[3]),sa=moving?0:sin(b[3]);
    if(!moving&&(abs(tx)>30||tz>78||tz< -516))continue;
    for(let j=0;j<keep.length;j+=3){
     let iz=0;
     for(let h=j;h<j+3;h++){
      const v=keep[h];
      iz+=tz+ca*a[v+2]*b[6]-sa*a[v]*b[4]
     }
     const row=clamp(floor(8-iz/30),0,bins.length-1);
     const dst=bins[row];
     for(let h=j;h<j+3;h++){
      const v=keep[h],x=a[v]*b[4],z=a[v+2]*b[6];
      dst.push(tx+ca*x+sa*z,ty+a[v+1]*b[5],tz+ca*z-sa*x,a[v+6],a[v+7],
       b[8]*a[v+8],b[9]*a[v+9],b[10]*a[v+10],a[v+11])
     }
    }
   }
  }
  const count=bins.reduce((n,b)=>n+b.length/9,0);
  const buf=new ArrayBuffer(count*20),pos=new Float32Array(buf),uv=new Uint16Array(buf),rgba=new Uint8Array(buf);
  const first=[];let dest=0;
  for(let group of bins){
   first.push(dest);
   for(let j=0;j<group.length;j+=9,dest++){
    let t=dest*5;
    pos[t]=group[j];pos[t+1]=group[j+1];pos[t+2]=group[j+2];
    uv[t*2+6]=round(65535*clamp(group[j+3]));uv[t*2+7]=round(65535*clamp(group[j+4]));
    for(let k=0;k<3;k++)rgba[t*4+16+k]=clamp(round(204*group[j+5+k]),0,255);
    rgba[t*4+19]=round(group[j+8])
   }
   group.length=0
  }
  first.push(dest);
  return {count,first,buf}
}
function reflectionData(scene){
 const items=Object.entries(scene),tram=([k])=>k.startsWith('tramcar');
 return {city:glowData(items.filter(i=>!tram(i))),cars:items.filter(tram).map(item=>[item[0],glowData([item],true)])}
}
class GlowStrip{
 constructor(g,{count,first,buf}){
  this.g=g;this.count=count;this.first=first;
  this.vao=g.createVertexArray();g.bindVertexArray(this.vao);
  this.v=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,this.v);g.bufferData(g.ARRAY_BUFFER,buf,g.STATIC_DRAW);
  for(let [slot,n,type,offset] of [[0,3,g.FLOAT,0],[1,2,g.UNSIGNED_SHORT,12],[2,4,g.UNSIGNED_BYTE,16]]){
   g.enableVertexAttribArray(slot);g.vertexAttribPointer(slot,n,type,slot!==0,20,offset)
  }
  g.bindVertexArray(null)
 }
 draw(r,start=0,n=this.count){
  if(n<3)return;
  const g=this.g;
  g.bindVertexArray(this.vao);g.drawArrays(g.TRIANGLES,start,n);
  r.tris+=n/3;r.draws++
 }
 drop(){this.g.deleteVertexArray(this.vao);this.g.deleteBuffer(this.v)}
}
const FACE_DIRS=[right,[-1,0,0],up,[0,-1,0],[0,0,1],forward];
function cubeEye(p,id){
 return viewScene(p,add(p,FACE_DIRS[id]),PI/2,1,65,id===2?[0,0,1]:id===3?forward:[0,-1,0],.081)
}
class NeonGlass{
 constructor(r,scene,strips){
  const g=r.g;
  this.P=r.P.neon;
  this.city=new GlowStrip(g,strips.city);
  this.cars=strips.cars.map(([k,data])=>({light:new GlowStrip(g,data),p:scene[k].instances[0]}))
 }
 drop(){this.city.drop();for(let v of this.cars)v.light.drop()}
 update(r){
  const g=r.g,q=r.buffers.cube,P=this.P,ms=r.glassMS;
  const p=add(r.focus,[0,1.369,0]);
  // The same time and origin are used for all six faces, even if the car
  // is parked. No cadence threshold and no partially updated cube.
  r.bind(14,null,true);r.output(ms||q);g.enable(g.DEPTH_TEST);g.disable(g.BLEND);
  r.bind(7,r.T.arcade);r.bind(11,r.T.lamps);
  const s=-p[2],yaw=roadAngle(s);
  r.shared.streetBasis=[centre(s),cos(yaw),sin(yaw),r.hdr?0:1];
  P.use().each({observer:p,skyCol:r.skyColor,posters:7,lampMap:11,tick:r.shared.tick,ldr:r.hdr?0:1});
  const first=this.city.first;
  g.clearColor(0,0,0,0);
  for(let j=0;j<6;j++){
   const cam=cubeEye(p,j);
   if(!ms)g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_CUBE_MAP_POSITIVE_X+j,q.c,0);
   g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
   P.set('VP',cam.m).set('pose',[0,0,1,0]);
   const reach=j<=1?39:j===2?40:j===3?7:73;
   const L=j===5?9:reach,H=j===4?9:reach;
   let a=first[max(0,floor((s-L)/10)+8)],b=first[min(60,ceil((s+H)/10)+8)];
   this.city.draw(r,a,b-a);
   for(let o of this.cars){
    const v=o.p;
    if(abs(v[2]+s)>69)continue;
    P.set('pose',[v[0],v[2],cos(v[3]),sin(v[3])]);
    o.light.draw(r)
   }
   g.invalidateFramebuffer(g.FRAMEBUFFER,[g.DEPTH_ATTACHMENT]);
   if(ms){
    // Resolve sub-pixel signs and railings directly into the destination face.
    g.bindFramebuffer(g.DRAW_FRAMEBUFFER,q.f);
    g.framebufferTexture2D(g.DRAW_FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_CUBE_MAP_POSITIVE_X+j,q.c,0);
    g.blitFramebuffer(0,0,q.w,q.h,0,0,q.w,q.h,g.COLOR_BUFFER_BIT,g.NEAREST);
    g.bindFramebuffer(g.DRAW_FRAMEBUFFER,ms.f);
    g.invalidateFramebuffer(g.FRAMEBUFFER,[g.COLOR_ATTACHMENT0])
   }
  }
  r.bind(14,q.c,true);g.generateMipmap(g.TEXTURE_CUBE_MAP);
  r.probeCentre=r.focus.slice()
 }
}
