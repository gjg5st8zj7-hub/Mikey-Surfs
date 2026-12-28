// The camera and the picture. Draws either the live ride or any recorded instant of it.
const Game=(()=>{
  const st=Sim.st,cam={x:0,y:1.45,z:0,zoom:1},opts={span:5.7,orbit:0,pitch:1.9,zoom:1,lead:-.95,rise:0,look:0,wide:0};let time=0,flow=0,vp=null,asp=1.78;
  function start(o){Sim.reset({curl:7.5,...o});Fx.reset();time=0;cam.x=st.x+opts.lead;cam.y=1.6;cam.z=0;cam.zoom=1;opts.look=opts.wide=0}
  // one step of the ride: surf, throw water, follow
  function tick(dt,inp){Sim.step(dt,inp);time+=dt;flow+=dt*1.9;Fx.setFlow(flow);Fx.step(dt,st);follow(dt,st)}
  const inFoam=s=>{const J=s.rig&&s.rig.J,k=s.mode==='ride'?sstep(.1,1.5,s.x-s.curl):s.fly&&s.fly.F&&s.fly.F.foam?sstep(0,1.2,s.x-s.curl):0;return J&&k>.02?[...V.lerp(J.hips,J.HD,.62),.88*k]:null};
  function follow(dt,s){
    // when he is covered, come round and look into the barrel
    const in_=s.tube>.25&&s.tb&&s.tb.ph!=='out'?1:0;opts.look=damp(opts.look,in_,in_?1.5:2.4,dt);const e=sstep(0,1,opts.look);opts.orbit=-(72+4*sstep(1.6,3,s.x-s.curl))*e;opts.pitch=1.9+1.6*e;
    // running down the line it sits further back and looks further ahead, so what the wave is about to do is in the picture before he gets there
    const k_=s.turn&&s.turn.kind,run=s.mode==='ride'&&(k_==='pump'?.62:k_==='drop'?.8:0),ahead=Math.max(run||0,(s.part==='fast'||s.warned)&&s.mode==='ride'?1:0);opts.wide=damp(opts.wide,ahead,ahead>opts.wide?1.7:1.3,dt);const wd=sstep(0,1,opts.wide);
    // in the air it eases back and rises with him, so the lip he left stays in the picture and his head never leaves it
    const air=s.mode==='fly'&&s.fly&&s.fly.F&&s.fly.F.air,big=air?-.75:s.mode==='fly'?s.fly.F&&s.fly.F.ground?.2:1:s.turn&&s.turn.dir<0?.55:0,half=Math.max(opts.span,5.3/asp)/cam.zoom/opts.zoom/2,head=s.rig?s.rig.J.HD[1]:0,ty=Math.max(1.62+clamp((s.bp[1]-1.3)*.34,-.25,1.25),head+.86-half-opts.rise);
    cam.z=damp(cam.z,s.bp[2],4,dt);cam.x=damp(cam.x,s.bp[0]+(opts.lead-1.15*wd)*(1-.8*opts.look)+s.vel[0]*.05,5.5,dt);cam.y=damp(cam.y,ty+opts.rise+.75*opts.look,air?7:s.mode==='fly'?4:2.6,dt);cam.zoom=damp(cam.zoom,1+.10*big-.34*opts.look-.13*wd,air?3:1.9,dt)}
  // body and board as capsules, for soft shadows and reflections on the water
  const cA=new Float32Array(56),cB=new Float32Array(56);
  function caps(s){const J=s.rig.J;let n=0;const p=(u,v,ra,rb)=>{cA[n*4]=u[0];cA[n*4+1]=u[1];cA[n*4+2]=u[2];cA[n*4+3]=ra;cB[n*4]=v[0];cB[n*4+1]=v[1];cB[n*4+2]=v[2];cB[n*4+3]=rb;n++},e=(x,z)=>V.add(s.bp,Q.rot(s.bq,[x,0,z]));
    p(J.hips,J.NK,.14,.14);p(J.HD,J.NK,.11,.1);for(const k of['L','R']){p(J[k+'H'],J[k+'K'],.085,.07);p(J[k+'K'],J[k+'A'],.055,.05);p(J[k+'S'],J[k+'E'],.055,.05);p(J[k+'E'],J[k+'T'],.04,.035)}p(e(-.75,.1),e(.6,.09),.09,.09);p(e(-.75,-.1),e(.6,-.09),.09,.09);return{a:cA,b:cB,n,c:s.bp}}
  function draw(scale=1,s=st,o={}){asp=Render.resize(scale);const D=58,span=Math.max(opts.span,5.3/asp)/cam.zoom/opts.zoom,yaw=opts.orbit*DEG,pit=opts.pitch*DEG,at=[cam.x,cam.y+(asp<1?.35:0),cam.z],eye=[at[0]+Math.sin(yaw)*Math.cos(pit)*D,Math.max(.7,at[1]+Math.sin(pit)*D),at[2]+Math.cos(yaw)*Math.cos(pit)*D],fov=2*Math.atan(span/2/D);
    if(s!==st){Wave.st.curl=s.curl;Wave.st.hollow=s.hollow;Wave.st.line=s.line??1;Wave.st.tall=s.tall??1;Rig.volume(s.rig.J,s.rig.F,s.vol)}
    vp=M.mul(M.persp(fov,asp,10,3500),M.look(eye,at,[0,1,0]));
    Render.frame({cam:{eye,at,fov,near:10,far:3500},time:o.time??time,flow:o.flow??flow,curl:s.curl,hollow:Wave.st.hollow,line:Wave.st.line,tall:Wave.st.tall,feather:s.feather||0,chunks:s.chunks,me:inFoam(s),rig:{J:s.rig.J,F:s.rig.F,o:s.vol},board:M.fromQT(s.bq,s.bp),caps:caps(s),parts:o.dry?0:Fx.fill(),ribs:o.dry?0:Fx.ribbon(),fans:o.dry?0:Fx.fans()})}
  // where a point in the world lands on the picture, as fractions of its width and height
  const project=p=>{if(!vp)return[.5,.5];const x=vp[0]*p[0]+vp[4]*p[1]+vp[8]*p[2]+vp[12],y=vp[1]*p[0]+vp[5]*p[1]+vp[9]*p[2]+vp[13],w=vp[3]*p[0]+vp[7]*p[1]+vp[11]*p[2]+vp[15];return[x/w*.5+.5,.5-y/w*.5]};
  return{start,tick,follow,draw,cam,opts,project,get time(){return time},get flow(){return flow}};
})();
