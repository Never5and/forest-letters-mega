// Four original stems. A short equal-power splice replaces the hard loop seam.
class ForestAudio{
 constructor(files,game){
  this.game=game;this.stems={};this.raw={};
  for(let id of ['ambience','tune','brook','roll'])this.raw[id]=files[id+'.mp3'];
 }
 init(){
  let g=this.game;
  if(this.ctx){this.ctx.resume().catch(()=>{});return}
  if(!window.AudioContext)return;
  let ctx=this.ctx=new AudioContext(),master=this.master=ctx.createGain();
  let limit=ctx.createDynamicsCompressor();limit.threshold.value=-6;limit.ratio.value=4;limit.knee.value=4;
  master.connect(limit).connect(ctx.destination);master.gain.value=0;
  ctx.resume().catch(()=>{});
  this.ready=Promise.all(Object.keys(this.raw).map(async key=>{
   let data=getBytes(this.raw[key]);let sound=await ctx.decodeAudioData(data.buffer);
   let duration=key==='tune'?.78:key==='roll'?.46:1.27,n=round(duration*sound.sampleRate);
   // Keep the first downbeat. onend is not used, the seam is inside the same Web Audio buffer.
   let buf=ctx.createBuffer(sound.numberOfChannels,sound.length-n,sound.sampleRate);
   let N=buf.length;
   for(let j=0;j<buf.numberOfChannels;j++){
    let t=buf.getChannelData(j),s=sound.getChannelData(j);t.set(s.subarray(0,N));
    for(let i=0;i<n;i++){
     let k=i/n;
     t[i]=s[N+i]*cos(k*PI*.5)+s[i]*sin(k*PI*.5)
    }
   }
   let track=ctx.createBufferSource(),mix=ctx.createGain();track.buffer=buf;track.loop=true;
   mix.gain.value=0;track.connect(mix).connect(master);
   this.stems[key]={track,mix};track.start(0);delete this.raw[key];
  })).then(()=>this.update(true)).catch(e=>{this.error=String(e);console.warn(e);g.notify('音频未能载入，可继续驾驶')});
 }
 update(force=false){
  if(!this.ctx||!this.master)return;
  const ctx=this.ctx,app=this.game,t=ctx.currentTime;
  if(!force&&this.t!=null&&t-this.t<.043)return;
  this.t=t;
  let state=app.state,s=app.car.s,v=abs(app.car.v),amb=app.air,suspended=state==='pause'||state==='prefs',stop=suspended||state==='photo';
  let river=smooth(36,7,abs(s-BR)),gas=stop?0:smooth(.0,4.37,v);
  let vol={tune:app.music*.965,ambience:.67*amb,brook:river*amb*(1.13+river*.25),roll:gas*(.42+v*.044)*amb*(1.-river*.58)};
  for(let k in this.stems){
   let a=this.stems[k];a.mix.gain.setTargetAtTime(vol[k],t,k==='roll'?.13:.32);
   if(k==='roll')a.track.playbackRate.setTargetAtTime(.59+v*.079,t,.12)
  }
  this.master.gain.setTargetAtTime(app.muted||document.hidden?0:suspended?.34:1,t,.14)
 }
 visibility(){
  if(!this.ctx)return;
  if(document.hidden)this.ctx.suspend().catch(()=>{});
  else if(!this.game.muted)this.ctx.resume().catch(()=>{});
  this.update(true)
 }
}
