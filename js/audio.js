// All sound is made here from filtered noise: the wave's roar, the hiss of a buried rail, spray, wind, landings.
// With a context of its own it makes the same sound for a saved clip, as fast as it can and at the times it is given.
const makeSound=own=>{
  let clock=0;const now=()=>own?clock:ac.currentTime;let ac,out,roar,hiss,rail,wind,lp,on=true,buf;
  function noise(sec,pink){const n=ac.sampleRate*sec|0,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);let a=0,c=0,e=0;for(let i=0;i<n;i++){const w=Math.random()*2-1;if(pink){a=.997*a+.03*w;c=.96*c+.10*w;e=.6*e+.25*w;d[i]=(a*2.2+c+e)*.5}else d[i]=w}for(let i=0;i<4000;i++){const k=i/4000;d[i]=d[i]*k+d[n-4000+i]*(1-k)}return b}
  function band(b,type,f,q){const s=ac.createBufferSource();s.buffer=b;s.loop=true;s.loopEnd=b.duration-4000/ac.sampleRate;const fl=ac.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=ac.createGain();g.gain.value=0;s.connect(fl).connect(g).connect(lp);s.start();return{g:g.gain,f:fl.frequency,r:s.playbackRate}}
  function start(){ // call from a click
    if(!ac){const C=window.AudioContext||window.webkitAudioContext;if(!C&&!own)return;ac=own||new C();out=ac.createGain();out.gain.value=0;lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=16000;lp.connect(out).connect(ac.destination);buf=noise(4,true);const w=noise(3,false);
      roar=band(buf,'lowpass',380,.4);hiss=band(w,'bandpass',1500,.5);rail=band(w,'bandpass',3200,.8);wind=band(buf,'bandpass',620,.6)}
    if(!own&&ac.state==='suspended')ac.resume().catch(()=>{});set(on)}
  const to=(p,v,t=.08)=>p.setTargetAtTime(v,now(),t);
  function set(v){on=v;if(ac)to(out.gain,on?.8:0,.05)}
  function quiet(q){if(ac)to(out.gain,on&&!q?.8:0,.12)}
  // s: the ride, slow: 1 = real time
  function follow(s,slow,first){if(!ac||!on)return;if(first)out.gain.setValueAtTime(.8,now());const near=clamp(1-(s.curl-s.x-1)/9,0,1),rl=s.mode==='ride'?clamp((s.omega||0)/3.4,0,1.3)*clamp(s.S/8,.3,1.2):0;to(roar.g,.34+.42*near,.2);to(hiss.g,.018+.075*near*near,.2);to(rail.g,.004+.05*rl+.006*s.S/8,.04);to(rail.f,2100+1500*rl,.05);to(wind.g,.05+.012*s.S,.2);const k=.45+.55*slow;for(const b of[roar,hiss,rail,wind])to(b.r,k,.08);to(lp.frequency,slow<.98?900+7000*slow*slow:16000,.1)}
  function burst(f,q,peak,att,dec,type='bandpass'){if(!ac||!on)return;const s=ac.createBufferSource();s.buffer=noise(.05+att+dec,false);const fl=ac.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=ac.createGain(),t=now();fl.frequency.setTargetAtTime(f*.55,t+att,dec*.5);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+att);g.gain.exponentialRampToValueAtTime(.0008,t+att+dec);s.connect(fl).connect(g).connect(lp);s.start(t)}
  // the legs pushing the board down the face: a soft wash, no slap
  const push=k=>{burst(1500,.5,.050*k,.07,.36);burst(620,.6,.045*k,.05,.26)};
  const spray=k=>{burst(2600,.5,.16*k,.03,.75);burst(900,.6,.10*k,.02,.4)};
  function land(k=1){if(!ac||!on)return;const o=ac.createOscillator(),g=ac.createGain(),t=now();o.frequency.setValueAtTime(95,t);o.frequency.exponentialRampToValueAtTime(38,t+.18);g.gain.setValueAtTime(.35*k,t);g.gain.exponentialRampToValueAtTime(.001,t+.26);o.connect(g).connect(lp);o.start(t);o.stop(t+.3);burst(1200,.5,.14*k,.01,.45)}
  if(own)start();
  return{start,set,quiet,follow,spray,push,land,get on(){return on},set clock(v){clock=v}};
};
const Sound=makeSound();
