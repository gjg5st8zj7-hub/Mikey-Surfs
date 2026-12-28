// Turns a clip into a video file. Each frame is drawn at full size, however long that takes, handed to the browser's own encoder, and written out here as an MP4.
const Video=(()=>{
  // ---- the file: every box is its size, its name and what is in it
  const u8=(...a)=>new Uint8Array(a),be=(v,n)=>{const o=new Uint8Array(n);for(let i=n;i--;){o[i]=v&255;v=Math.floor(v/256)}return o},s4=v=>be(v<0?v+4294967296:v,4),str=s=>Uint8Array.from(s,c=>c.charCodeAt(0));
  const join=a=>{let n=0;for(const x of a)n+=x.length;const o=new Uint8Array(n);n=0;for(const x of a){o.set(x,n);n+=x.length}return o};
  const box=(name,...a)=>{const b=join(a);return join([be(b.length+8,4),str(name),b])},full=(name,v,flags,...a)=>box(name,u8(v),be(flags,3),...a);
  const UNIT=join([be(65536,4),be(0,12),be(65536,4),be(0,12),be(1073741824,4)]);
  // an MPEG-4 descriptor: what kind it is, how long, what is in it
  const desc=(tag,...a)=>{const b=join(a);return join([u8(tag,128,128,128,b.length),b])};
  // o: {w, h, scale (ticks a second), video:{codec, desc, color, out:[{b,ts,key}], fps}, sound:{codec, desc, rate, ch, out:[{b,n}]}}
  function mux(o){
    const V=o.video,A=o.sound,run=a=>{const r=[];for(const v of a){const l=r[r.length-1];if(l&&l[1]===v)l[0]++;else r.push([1,v])}return r};
    const tick=90000,dts=V.out.map(c=>c.ts).sort((a,b)=>a-b).map(t=>Math.round(t*tick/1e6)),step=Math.round(tick/V.fps),dur=dts.map((d,i)=>i+1<dts.length?dts[i+1]-d:step),off=V.out.map((c,i)=>Math.round(c.ts*tick/1e6)-dts[i]),len=dur.reduce((a,b)=>a+b,0),ms=Math.round(len/tick*1000);
    const an=A?A.out.reduce((a,c)=>a+c.n,0):0;
    const color=V.color&&V.color.matrix?[box('colr',str('nclx'),be({bt709:1,bt470bg:5,smpte170m:6}[V.color.primaries]||1,2),be({bt709:1,smpte170m:6,'iec61966-2-1':13}[V.color.transfer]||1,2),be({rgb:0,bt709:1,bt470bg:5,smpte170m:6}[V.color.matrix]||1,2),u8(V.color.fullRange?128:0))]:[];
    const avc=V.codec.startsWith('avc'),conf=avc?box('avcC',V.desc):full('vpcC',1,0,u8(+V.codec.split('.')[1]||0,+V.codec.split('.')[2]||41,(+V.codec.split('.')[3]||8)<<4|2,1,1,1),be(0,2));
    const vEntry=box(avc?'avc1':'vp09',be(0,6),be(1,2),be(0,16),be(o.w,2),be(o.h,2),be(4718592,4),be(4718592,4),be(0,4),be(1,2),be(0,32),be(24,2),be(65535,2),conf,...color,box('pasp',be(1,4),be(1,4)));
    const aEntry=()=>{const aac=A.codec.startsWith('mp4a'),head=[be(0,6),be(1,2),be(0,8),be(A.ch,2),be(16,2),be(0,4),be(A.rate*65536,4)];
      return aac?box('mp4a',...head,full('esds',0,0,desc(3,be(2,2),u8(0),desc(4,u8(0x40,0x15),be(0,3),be(160000,4),be(128000,4),desc(5,A.desc)),desc(6,u8(2)))))
        :box('Opus',...head,box('dOps',u8(0,A.ch),be(312,2),be(48000,4),be(0,2),u8(0)))};
    const table=(entry,durs,sizes,extra,at)=>box('stbl',full('stsd',0,0,be(1,4),entry),full('stts',0,0,be(run(durs).length,4),...run(durs).map(r=>join([be(r[0],4),be(r[1],4)]))),...extra,full('stsc',0,0,be(1,4),be(1,4),be(sizes.length,4),be(1,4)),full('stsz',0,0,be(0,4),be(sizes.length,4),join(sizes.map(s=>be(s,4)))),full('stco',0,0,be(1,4),be(at,4)));
    const track=(id,kind,name,scale,length,head,tab,w,h)=>box('trak',full('tkhd',0,3,be(0,8),be(id,4),be(0,4),be(ms,4),be(0,8),be(0,4),be(kind==='soun'?256:0,2),be(0,2),UNIT,be(w*65536,4),be(h*65536,4)),box('mdia',full('mdhd',0,0,be(0,8),be(scale,4),be(length,4),be(21956,2),be(0,2)),full('hdlr',0,0,be(0,4),str(kind),be(0,12),str(name),u8(0)),box('minf',head,box('dinf',full('dref',0,0,be(1,4),full('url ',0,1))),tab)));
    const keys=V.out.map((c,i)=>c.key?i+1:0).filter(Boolean),vs=V.out.map(c=>c.b.length),as=A?A.out.map(c=>c.b.length):[],vBytes=vs.reduce((a,b)=>a+b,0);
    const moov=at=>box('moov',full('mvhd',0,0,be(0,8),be(1000,4),be(ms,4),be(65536,4),be(256,2),be(0,10),UNIT,be(0,24),be(A?3:2,4)),
      track(1,'vide','picture',tick,len,full('vmhd',0,1,be(0,8)),table(vEntry,dur,vs,[...(off.some(v=>v)?[full('ctts',1,0,be(run(off).length,4),...run(off).map(r=>join([be(r[0],4),s4(r[1])])))]:[]),full('stss',0,0,be(keys.length,4),join(keys.map(k=>be(k,4))))],at),o.w,o.h),
      ...(A?[track(2,'soun','sound',A.rate,an,full('smhd',0,0,be(0,4)),table(aEntry(),A.out.map(c=>c.n),as,[],at+vBytes),0,0)]:[]));
    const ftyp=box('ftyp',str('isom'),be(512,4),str('isomiso2'+(avc?'avc1':'')+'mp41')),size=moov(0).length,total=vBytes+as.reduce((a,b)=>a+b,0);
    return[ftyp,moov(ftyp.length+size+8),be(total+8,4),str('mdat'),...V.out.map(c=>c.b),...(A?A.out.map(c=>c.b):[])]}

  // ---- what this browser can write
  async function forPicture(w,h,fps){if(typeof VideoEncoder==='undefined'||typeof VideoFrame==='undefined')return null;const big=w*h>1e6,lv=big?fps>30?'2a':'28':fps>30?'20':'1f',rate=Math.round(w*h*fps*(fps>30?.13:.17));
    for(const codec of['avc1.6400'+lv,'avc1.4d00'+lv,'avc1.4200'+lv,'avc1.42e0'+lv,'vp09.00.41.08']){const c={codec,width:w,height:h,bitrate:rate,framerate:fps,latencyMode:'quality'};if(codec.startsWith('avc'))c.avc={format:'avc'};try{if((await VideoEncoder.isConfigSupported(c)).supported)return c}catch(e){}}return null}
  async function forSound(){if(typeof AudioEncoder==='undefined'||typeof AudioData==='undefined'||typeof OfflineAudioContext==='undefined')return null;for(const codec of['mp4a.40.2','opus']){const c={codec,sampleRate:48000,numberOfChannels:2,bitrate:128000};try{if((await AudioEncoder.isConfigSupported(c)).supported)return c}catch(e){}}return null}
  const copy=v=>{if(!v)return null;const s=v instanceof ArrayBuffer?new Uint8Array(v):new Uint8Array(v.buffer,v.byteOffset,v.byteLength);return s.slice()};

  // the sound of the ride, made again from the same moments, as fast as the machine can make it
  async function sound(o,c){const{r,a,b,speed}=o.ride,sec=(b-a)/speed,ac=new OfflineAudioContext(1,Math.ceil(sec*48000),48000),S=makeSound(ac),dt=1/30;for(let q=0;q<sec;q+=dt){S.clock=q;S.follow(Replay.at(r,a+q*speed),speed,q===0)}
    for(const u of r.cues)if(u.t>=a&&u.t<b){S.clock=(u.t-a)/speed;S[u.f](u.k*(speed<1?.8:1))}
    const buf=await ac.startRendering(),d=buf.getChannelData(0),N=d.length,out=[];let info=null,bad=null;for(let i=0;i<N;i++)d[i]*=Math.min(1,i/2400,(N-i)/4800);
    const enc=new AudioEncoder({output:(k,m)=>{const v=new Uint8Array(k.byteLength);k.copyTo(v);out.push({b:v,n:Math.round((k.duration||0)*48000/1e6)||(c.codec==='opus'?960:1024)});if(m&&m.decoderConfig&&m.decoderConfig.description)info=copy(m.decoderConfig.description)},error:e=>{bad=e}});enc.configure(c);
    for(let i=0;i<N;i+=4800){const n=Math.min(4800,N-i),p=new Float32Array(n*2);p.set(d.subarray(i,i+n),0);p.set(d.subarray(i,i+n),n);const f=new AudioData({format:'f32-planar',sampleRate:48000,numberOfFrames:n,numberOfChannels:2,timestamp:Math.round(i/48000*1e6),data:p});enc.encode(f);f.close()}
    await enc.flush();enc.close();if(bad||!out.length||c.codec!=='opus'&&!info)return null;return{codec:c.codec,desc:info,rate:48000,ch:2,out}}
  // o: {canvas, w, h, fps, frames, draw(i), progress(0..1), stopped(), ride}
  async function make(o){const c=await forPicture(o.w,o.h,o.fps);if(!c)throw new Error('none');const out=[];let info=null,color=null,bad=null;
    const enc=new VideoEncoder({output:(k,m)=>{const b=new Uint8Array(k.byteLength);k.copyTo(b);out.push({b,ts:k.timestamp,key:k.type==='key'});if(m&&m.decoderConfig){if(m.decoderConfig.description)info=copy(m.decoderConfig.description);color=m.decoderConfig.colorSpace||color}},error:e=>{bad=e}});enc.configure(c);
    const rest=()=>new Promise(ok=>{const ch=rest.ch||(rest.ch=new MessageChannel());ch.port1.onmessage=()=>ok();ch.port2.postMessage(0)}),pause=ms=>new Promise(ok=>setTimeout(ok,ms));
    try{let shown=0;for(let i=0;i<o.frames;i++){if(o.stopped())return null;if(bad)throw bad;o.draw(i);const f=new VideoFrame(o.canvas,{timestamp:Math.round(i*1e6/o.fps),duration:Math.round(1e6/o.fps)});enc.encode(f,{keyFrame:i%(o.fps*2)===0});f.close();o.progress((i+1)/o.frames*.97);
        if(performance.now()-shown>40){await pause(0);shown=performance.now()}else await rest();while(enc.encodeQueueSize>3&&!bad)await pause(4)}
      await enc.flush();if(bad)throw bad}finally{if(enc.state!=='closed')enc.close()}
    let s=null;try{const sc=o.ride&&await forSound();if(sc)s=await sound(o,sc)}catch(e){console.warn('no sound in the video',e)}if(o.stopped())return null;o.progress(1);
    return new Blob(mux({w:o.w,h:o.h,video:{codec:c.codec,desc:info,color,out,fps:o.fps},sound:s}),{type:'video/mp4'})}

  // ---- getting it to the person. On claude.ai the page asks, and they say yes; anywhere else it is an ordinary download
  let dl=null,can=false;const ready=(async()=>{try{if(typeof VideoEncoder==='undefined')return false;if(self.claude&&self.claude.use)dl=await self.claude.use('downloads');else if(self.claude)return false;else dl={save:async({filename,data})=>{const u=URL.createObjectURL(data),e=document.createElement('a');e.href=u;e.download=filename;e.click();setTimeout(()=>URL.revokeObjectURL(u),6e4)}};can=!!dl&&!!await forPicture(1280,720,30)}catch(e){can=false}return can})();
  // saved, or what came of it: they said no, ask again in a moment, this app has no way to save, or it did not work
  async function save(data,filename){try{await dl.save({filename,data});return'saved'}catch(e){const k=e&&(e.code||e.name)||'';if(k!=='declined')console.warn('save',k,e&&e.message);return k==='declined'?'declined':k==='rate_limited'||k==='NotAllowedError'?'again':k==='host_unavailable'?'host':'failed'}}
  return{make,mux,save,ready,forPicture,get can(){return can}};
})();
