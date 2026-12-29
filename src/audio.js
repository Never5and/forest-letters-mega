// One continuous score. Ambiences follow the road, including route changes on the title screen.
class ForestAudio{
 constructor(files,game){
  this.game=game;this.stems={};this.pending={};this.files=files;
  this.clips={};this.palVoice=null
 }
 // Prepare a suspended output during asset loading. No buffers, tracks
 // or decoders start until a play or unmute gesture.
 preflight(){
  if(!window.AudioContext||this.game.muted||this.ctx||this.idle)return;
  try{
   const ctx=this.idle=new AudioContext({latencyHint:'interactive'});
   if(ctx.state==='running')ctx.suspend().catch(()=>{})
  }catch{}
 }
 init(){
  if(this.ctx){this.ctx.resume().catch(()=>{});this.select();return}
  if(!window.AudioContext||this.game.muted)return;
  let ctx=this.idle;this.idle=null;
  if(!ctx||ctx.state==='closed')try{ctx=new AudioContext()}catch{this.game.notify('声音暂不可用，可继续驾驶');return}
  this.ctx=ctx;
  const master=this.master=ctx.createGain();
  let limit=ctx.createDynamicsCompressor();limit.threshold.value=-6;limit.ratio.value=4;limit.knee.value=4;
  master.connect(limit).connect(ctx.destination);master.gain.value=0;
  ctx.resume().catch(()=>{});
  this.palReady=Promise.all(['palfind','palhop'].map(k=>this.loadPal(k)));
  this.select()
 }
 // The jump recording has two separate attacks. Slice it on the animation
 // clock, so entering photo mode in mid-air cannot play the landing early.
 async loadPal(name){
  try{
   const bytes=await assetBytes(this.files[name+'.mp3']);
   this.clips[name]=await this.ctx.decodeAudioData(bytes.buffer)
  }catch(e){this.cueError=String(e);console.warn('未能载入同学音效',name)}
 }
 palCue(kind,stop){
  const ctx=this.ctx,app=this.game;
  if(!ctx||ctx.state!=='running'||app.muted||!app.palVolume||document.hidden||app.state!=='drive')return;
  const found=kind==='find',land=kind==='land',buffer=this.clips[found?'palfind':'palhop'];
  if(!buffer)return;
  this.stopPal();
  const sound=ctx.createBufferSource(),level=ctx.createGain();
  sound.buffer=buffer;
  // Keep the discovery interval constant. Give each hat a subtle, repeatable
  // pitch on both halves of its hop, without retiming the actual touchdown.
  if(!found)sound.playbackRate.value=1+(((stop.id*7)%10)-4.5)*.014;
  level.gain.value=clamp(app.palVolume);
  const pan=ctx.createStereoPanner?.();
  sound.connect(level);
  if(pan){
   pan.pan.value=land?stop.slot*.055:stop.side*(found?.2:.125);
   level.connect(pan).connect(this.master)
  }else level.connect(this.master);
  const voice=this.palVoice={sound,level};
  sound.onended=()=>{
   sound.disconnect();level.disconnect();pan?.disconnect();
   if(this.palVoice===voice)this.palVoice=null
  };
  // Offsets are in the source recording, independent of playback rate.
  if(found)sound.start(ctx.currentTime);
  else if(land)sound.start(ctx.currentTime,.881);
  else sound.start(ctx.currentTime,0,.32)
 }
 stopPal(){
  if(!this.palVoice)return;
  const {sound,level}=this.palVoice,t=this.ctx.currentTime;
  this.palVoice=null;
  if(document.hidden){sound.stop();return}
  level.gain.setTargetAtTime(0,t,.006);
  sound.stop(t+.035)
 }
 keys(){return ['tune','roll',...[ ['ambience','brook'],['rainfall'],['surf'],['pinewind'] ][this.game.route]]}
 select(){
  if(!this.ctx)return;
  const keys=this.keys();
  for(let k in this.stems)if(!keys.includes(k))this.expire(k);
  this.update(true);
  this.ready=Promise.all([this.palReady,...keys.map(k=>this.load(k))]).then(()=>this.update(true))
 }
 expire(k){
  let stem=this.stems[k],ctx=this.ctx;
  if(!stem)return;
  delete this.stems[k];
  stem.mix.gain.setTargetAtTime(0,ctx.currentTime,.22);
  stem.track.onended=()=>{stem.track.disconnect();stem.mix.disconnect()};
  stem.track.stop(ctx.currentTime+1.7)
 }
 load(key){
  if(this.stems[key])return;
  if(this.pending[key])return this.pending[key];
  let ctx=this.ctx,master=this.master;
  return this.pending[key]=(async()=>{
   let data=await assetBytes(this.files[key+'.mp3']);let sound=await ctx.decodeAudioData(data.buffer);
   let duration=key==='tune'?.78:key==='roll'?.46:1.27,n=round(duration*sound.sampleRate);
   // Blend the wrap in the decoded buffer. Restrict playback to the
   // seamless prefix, avoiding a second full stereo copy on startup.
   const N=sound.length-n,theta=PI*.5/n,dc=cos(theta),ds=sin(theta);
   for(let j=0;j<sound.numberOfChannels;j++){
    const s=sound.getChannelData(j);
    // Advance one equal-power crossfade angle per sample. Re-anchor
    // on block boundaries to keep round-off below float PCM precision.
    for(let first=0;first<n;first+=2048){
     let u=cos(first*theta),v=sin(first*theta);
     const end=min(n,first+2048);
     for(let i=first;i<end;i++){
      s[i]=s[N+i]*u+s[i]*v;
      const next=u*dc-v*ds;
      v=v*dc+u*ds;u=next
     }
    }
   }
   let track=ctx.createBufferSource(),mix=ctx.createGain();
   track.buffer=sound;track.loop=true;track.loopStart=0;track.loopEnd=N/sound.sampleRate;
   mix.gain.value=0;track.connect(mix).connect(master);
   this.stems[key]={track,mix};track.start(0);this.update(true);
   if(!this.keys().includes(key))this.expire(key)
  })().catch(e=>{this.error=String(e);console.warn(e);this.game.notify('声音未能载入，可继续驾驶')})
   .finally(()=>{delete this.pending[key]})
 }
 update(force=false){
  if(!this.ctx||!this.master)return;
  const ctx=this.ctx,app=this.game,t=ctx.currentTime;
  if(!force&&this.t!=null&&t-this.t<.043)return;
  this.t=t;
  if(this.palVoice&&(app.state!=='drive'||app.muted||!app.palVolume||document.hidden))this.stopPal();
  let state=app.state,s=app.car.s,v=abs(app.car.v),amb=app.air,suspended=state==='pause'||state==='prefs',stop=suspended||state==='photo';
  let route=app.route,river=route?0:smooth(36,7,abs(s-BR)),gas=stop?0:smooth(.0,4.37,v);
  let vol={tune:app.music*.965,ambience:route?0:.67*amb,brook:river*amb*(1.13+river*.25),
   rainfall:route===NIGHT?amb*(app.light?.6:.42):0,
   surf:route===COAST?amb*(.43+.065*cos(s*.049)):0,
   pinewind:route===WINTER?amb*(.64+.11*sin(s*.062)):0,
   roll:gas*(.42+v*.044)*amb*(1.-river*.58)*[1,.7,.88,.68][route]};
  for(let k in this.stems){
   let a=this.stems[k];
   a.mix.gain.setTargetAtTime(vol[k],t,k==='roll'?.13:.32);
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
