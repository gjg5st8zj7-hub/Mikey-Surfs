// Water thrown by the board: a continuous sheet off the tail, heavy spray inside it, beads and mist around it,
// the churned track left on the face, and the whitewater rolling along behind.
const Fx=(()=>{
  const MAX=Render.MAXP,F=16,D=new Float32Array(MAX*F),MF=Render.MAXF/2-2;let n=0,wake=[],strips=[],acc={},lite=1,arc=0,flow=0; // x y z vx vy vz size grow life age alpha kind seed drag spin shade
  const R=Math.random,rr=(a,b)=>a+(b-a)*R(),gs=()=>(R()+R()+R()-1.5)/1.5,G=[9.4,2.2,6.4]; // gravity for beads, mist, heavy spray
  function put(k,p,v,size,grow,life,alpha,kind,drag,shade){const o=k*F;D[o]=p[0];D[o+1]=p[1];D[o+2]=p[2];D[o+3]=v[0];D[o+4]=v[1];D[o+5]=v[2];D[o+6]=size;D[o+7]=grow;D[o+8]=life;D[o+9]=0;D[o+10]=alpha;D[o+11]=kind;D[o+12]=R();D[o+13]=drag;D[o+14]=rr(-1,1);D[o+15]=shade}
  function add(p,v,size,grow,life,alpha,kind,drag,shade=0){if(n>=MAX){const k=(R()*MAX)|0;if(D[k*F+11]>0&&kind<.5)return;put(k,p,v,size,grow,life,alpha,kind,drag,shade);return}put(n++,p,v,size,grow,life,alpha,kind,drag,shade)}
  const rate=(k,r,dt)=>{acc[k]=(acc[k]||0)+r*lite*dt;const c=acc[k]|0;acc[k]-=c;return c};
  function reset(){n=0;wake=[];strips=[];acc={}}
  // everything one stroke of the rail throws, sharing one arc: v is the velocity of the fastest water
  function throwWater(tag,I,on,side,v,base,X,o,dt){
    const tip=V.len(v);let c=rate(tag+'h',(o.h??190)*I,dt);
    while(c-->0){const u=Math.pow(R(),1.3),p=on(-.86+u*.78,rr(-.02,.03),side*rr(.0,.22)),q=Math.pow(R(),.55)*(1-.30*u);add(p,V.add(V.add(V.mul(v,q),base),[gs()*.10*tip,gs()*.07*tip,gs()*.09*tip]),rr(.05,.13)*(o.k||1),rr(.22,.50)*(o.k||1),rr(.50,1.0)*o.life*(o.k||1),rr(.42,.85)*Math.min(1,.35+I*.7),2,.75,R()*.5)}
    c=rate(tag+'d',2300*I*Math.min(1.2,I),dt);
    while(c-->0){const u=Math.pow(R(),1.4),p=on(-.86+u*.95,rr(-.03,.03),side*rr(.02,.23)),q=R()<.45?rr(.95,1.16):Math.sqrt(R()),b=R()<.10;add(p,V.add(V.add(V.mad(V.mul(v,q*(1-.28*u)),X,-tip*rr(-.03,.16)),base),[gs()*.07*tip,gs()*.07*tip+.2,gs()*.08*tip]),b?rr(.012,.024):rr(.004,.012),0,rr(.55,1.3)*o.life,rr(.6,.98),0,rr(.30,.85),R()*.45)}
    c=rate(tag+'m',(o.m??70)*I,dt);
    while(c-->0){const p=on(rr(-.86,.05),0,side*rr(0,.2));add(p,V.add(V.add(V.mul(v,rr(.25,.92)),base),[gs()*.4,gs()*.35,gs()*.4]),rr(.10,.24),rr(.55,1.25),rr(.7,1.5)*o.life,rr(.08,.22)*Math.min(1,I),1,1.3,R())}}
  // film: played back. In slow motion the steps are tiny, so the newest piece of a sheet or of the track is moved along until it is as far from the one before as in the ride
  const close=q=>q.length>1&&q[1].t-q[0].t<.0078;
  function step(dt,st,film){
    for(let i=0;i<n;i++){const o=i*F;D[o+9]+=dt;if(D[o+9]>=D[o+8]){n--;if(i<n){D.copyWithin(o,n*F,n*F+F);i--}continue}const k=Math.exp(-D[o+13]*dt);D[o+3]*=k;D[o+5]*=k;D[o+4]=D[o+4]*k-G[D[o+11]]*dt;D[o]+=D[o+3]*dt;D[o+1]+=D[o+4]*dt;D[o+2]+=D[o+5]*dt;D[o+6]+=D[o+7]*dt;if(D[o+1]<-.15&&D[o+4]<0)D[o+9]=D[o+8]}
    const bq=st.bq,bp=st.bp,X=Q.rot(bq,[1,0,0]),Z=Q.rot(bq,[0,0,1]),T=st.turn,up=!!T&&T.kind==='top'&&T.t<(T.run||0),dir=up?1:T?T.kind==='pump'||T.kind==='drop'?T.w<0?-1:1:T.dir:(st.trimLean||0)>0?1:-1,vel=st.vel,on=(x,y,z)=>V.add(bp,Q.rot(bq,[x,y,z]));
    // buried: it boils up round his legs, over the board and in front of it, and moves along with him until he is out
    const bury=(k,h)=>{if(k<.03)return;const by=bp[1]-.14,top=Math.max(.30,(st.rig.J.hips[1]-by)*h),at=e=>{const a=gs()*1.35,lump=.62+.38*Math.sin(a*4.3+st.t*9)*Math.cos(a*2.1-st.t*5),u=Math.pow(R(),e);return[bp[0]+a+.18,by+top*lump*u*(1-.30*Math.abs(a)),bp[2]+rr(-.12,.55)*(1-.45*u)]};
        let c=rate('B',760*k,dt);while(c-->0)add(at(1.25),V.add(V.mul(vel,.95),[gs()*.9+.35,rr(-.3,1.5),rr(-.3,.9)]),rr(.09,.22),rr(.22,.6),rr(.22,.50),rr(.40,.88),2,.9,R()*.7);
        c=rate('Bd',900*k,dt);while(c-->0)add(at(.9),V.add(V.mul(vel,.88),[gs()*1.6+.4,rr(.4,3.6),rr(-.8,1.4)]),R()<.12?rr(.012,.028):rr(.004,.012),0,rr(.28,.75),rr(.6,.98),0,.5,R()*.45);
        c=rate('Bm',60*k,dt);while(c-->0)add(at(1),V.add(V.mul(vel,.8),[gs()*.7,rr(.3,1.6),rr(-.2,.7)]),rr(.16,.34),rr(.5,1.1),rr(.40,.9),rr(.08,.20),1,1.1,R())};
    let I=0,v=[0,0,0],base=[0,0,0],life=1,side=1;
    if(st.mode==='ride'){
      const w=clamp((st.omega||0)/2.7*Math.pow(clamp(st.S/6.4,0,1.45),1.2),0,1.65)*(st.f>-.1?1:.7);side=dir<0?1:-1;const top=dir<0;I=w*(T?1:.30)*(top?1+.42*(T&&T.big||0):.72);const back=T&&T.kind==='out',bt=T&&(T.kind==='bt'||up);
      // a bottom turn buries the rail for its whole length: the wake stays heavy until he runs out of face
      if(bt)I=Math.max(I*1.12,.66*sstep(4.6,7.4,st.S)*sstep(0,.10,T.t-T.t0c)*(1-sstep(.72,.95,st.f)));
      // and out of a full drop the whole rail goes in at speed: in the clips the water it throws stands as high as his hips and hides his legs and half the board
      if(bt&&T.drive>.05){const k=T.drive*sstep(6.6,9.4,st.S)*sstep(.02,.16,T.t-T.t0c)*(1-sstep(.50,.86,st.f)),X1=V.norm([X[0],X[1]*.3,X[2]]);if(k>.03){const on2=(x,y,z)=>on(x,y,z);
        let c=rate('W',3000*k,dt);while(c-->0){const u=R(),p=on2(-.92+u*1.58,rr(-.04,.05),-rr(.04,.25)),q=Math.pow(R(),.6);add(p,V.add(V.mul(vel,.46),V.add(V.mul(X1,-rr(.2,3.6)*(1.15-u*.6)),[gs()*.6,rr(.9,4.6)*q*(.70+.35*u),rr(.5,3.0)*q])),R()<.10?rr(.013,.027):rr(.004,.013),0,rr(.45,1.05),rr(.6,.98),0,rr(.35,.9),R()*.45)}
        c=rate('Wh',820*k,dt);while(c-->0){const u=R(),p=on2(-.92+u*1.50,rr(-.03,.05),-rr(.02,.24)),q=Math.pow(R(),.6);add(p,V.add(V.mul(vel,.46),V.add(V.mul(X1,-rr(.2,3.2)*(1.15-u*.6)),[gs()*.5,rr(.8,4.0)*q*(.70+.35*u),rr(.4,2.5)*q])),rr(.07,.17),rr(.38,1.0),rr(.40,.90),rr(.50,.95),2,.8,R()*.5)}
        c=rate('Wm',90*k,dt);while(c-->0){const p=on2(rr(-.9,.4),0,-rr(0,.2));add(p,V.add(V.mul(vel,.30),V.add(V.mul(X1,-rr(.3,2.6)),[gs()*.5,rr(.5,2.6),rr(.2,1.8)])),rr(.12,.30),rr(.7,1.5),rr(.6,1.3),rr(.10,.26),1,1.3,R())}}}
      if(back){ // going backwards: a low wash piles up off the tail and runs away behind him
        I=clamp((st.omega||0)/2.6,0,1)*.62;if(I>.06){v=[-1.5,1.5+1.1*I,-1.7];base=V.mul(vel,.42);throwWater('o',I,(x,y,z)=>on(x*.72-.24,y,z),1,v,base,X,{life:.70,m:26,h:230,k:.72},dt)}}
      else if(I>.10){const sp=(top?7.0:bt?5.3:4.8)*Math.sqrt(I);v=V.mad(V.mul(Z,side*sp*(bt?.80:.92)),X,-sp*(top?.36:.50));if(top){v[1]+=1.1*I;v[2]-=.7}else v[1]+=(bt?2.5:1.3)*I;base=V.mul(vel,top?.20:.12);life=top?1.1+.25*(T&&T.big||0):.8;throwWater(top?'t':'b',I,on,side,v,base,X,{life,m:top?70:bt?14:2,h:top?200:bt?400:170,k:top?1:bt?.86:.62},dt);
        if(bt)throwWater('r',I*.42,(x,y,z)=>on(x+.42,y,z),1,V.mad(V.mad(V.mul(Z,1.7),X,-2.6),[0,1,0],2.0),base,X,{life:.62,m:4,h:300,k:.66},dt)}
      if(T&&T.own&&T.seg.foam)bury(1.7*sstep(2.16,2.34,T.t)*(1-sstep(2.90,3.14,T.t)),.95);
      // hitting the foam, landing, and sliding out backwards all throw water of their own
      const boom=T?T.c==='launch'&&T.kind==='rebound'?sstep(55.16,55.34,T.t)*.8:T.c==='wrap'&&T.kind!=='slide'?sstep(4.28,4.40,T.t)*(1-sstep(4.46,4.72,T.t)):T.kind==='slide'?1-sstep(.02,.17,T.sl):T.kind==='out'?.6*(1-sstep(.02,.16,T.t-T.a)):0:0;
      if(boom>.02){const up=T.c==='wrap'||T.c==='launch',Y=up?7.2:3.6,W=up?2.4:3.6;let c=rate('F',(up?2600:2000)*boom,dt);while(c-->0){const a=rr(-1,1),p=on(rr(-.85,.6),0,rr(-.24,.24));add(p,V.add(V.mul(vel,.12),[a*W+(up?.5:0),rr(.8,Y)*(1-.45*Math.abs(a)),rr(-1.6,up?.4:2.4)]),R()<.12?rr(.013,.027):rr(.005,.013),0,rr(.5,1.25),rr(.6,.98),0,rr(.4,.95),R()*.5)}
        c=rate('Fh',(up?560:380)*boom,dt);while(c-->0){const a=rr(-1,1),p=on(rr(-.85,.5),0,rr(-.22,.22));add(p,V.add(V.mul(vel,.12),[a*W*.85+(up?.4:0),rr(.5,Y*.8)*(1-.4*Math.abs(a)),rr(-1.3,up?.3:1.8)]),rr(.06,.15),up?rr(.4,.9):rr(.12,.42),up?rr(.5,1.15):rr(.35,.8),rr(.45,.9),2,.9,R()*.5)}
        c=rate('Fm',(up?120:60)*boom,dt);while(c-->0){const p=on(rr(-.8,.4),0,rr(-.2,.2));add(p,[rr(-1.4,2.0),rr(.8,Y*.65),rr(-1.2,.4)],rr(.14,.32),rr(.7,1.5),rr(.7,1.5),rr(.10,.24),1,1.3,R())}}
      let c=rate('w',26+st.S*7,dt);while(c-->0){const p=on(rr(-.88,-.55),-.02,rr(-.16,.16));add(p,V.add(V.mul(vel,.08),[gs()*.7,rr(.2,1.3),gs()*.8]),rr(.006,.018),0,rr(.18,.42),rr(.35,.8),0,1.2)}
    }else if(st.fly&&st.fly.path){const f=st.fly,F=f.F,t=f.o.t,win=(w,e)=>w?sstep(w[0]-e,w[0]+e,t)*(1-sstep(w[1]-e*1.6,w[1]+e*1.6,t)):0,hit=win(F.hit,.05)*F.spray*(.7+.5*(st.hitP??.6)),sl=win(F.slide,.10);side=1;
      // the tail goes through the lip and takes it along: a fan that stands up behind him and hangs there
      if(hit>.03){I=hit;base=V.mul(vel,.50);v=[1.9,6.6,-.9];life=1.35;const far=Math.min(st.rig.J.hips[2],st.rig.J.HD[2],-.95)-.36,from=()=>{let q;if(R()<.45)q=on(rr(-.88,-.10),rr(-.06,.05),rr(-.22,.22));else{q=Wave.pos(bp[0]+rr(-.1,1.1),rr(.86,1.0));q=[q[0],q[1]+rr(-.05,.10),q[2]+rr(-.05,.15)]}if(R()>.06)q[2]=Math.min(q[2],far-R()*.25);return q}; // it goes up on the sea side of him, so he stays in clear view
        let c=rate('L',3300*hit,dt);while(c-->0){const a=rr(-.55,1);add(from(),V.add(base,[a*2.7+.4,rr(1.6,7.8)*(1-.34*Math.abs(a)),rr(-2.1,.05)]),R()<.13?rr(.014,.031):rr(.005,.014),0,rr(.7,1.6),rr(.6,.98),0,rr(.30,.8),R()*.5)}
        c=rate('Lh',980*hit,dt);while(c-->0){const a=rr(-.5,1);add(from(),V.add(base,[a*2.3+.4,rr(1.0,6.9)*(1-.30*Math.abs(a)),rr(-1.9,0)]),rr(.07,.18),rr(.40,1.0),rr(.65,1.45),rr(.45,.92),2,.8,R()*.5)}
        c=rate('Lm',150*hit,dt);while(c-->0)add(from(),V.add(V.mul(base,.8),[rr(-.4,3.0),rr(.8,5.6),rr(-1.7,0)]),rr(.14,.34),rr(.8,1.9),rr(.8,1.8),rr(.12,.30),1,1.3,R())}
      // buried: it boils up round his legs, over the board and in front of it, and moves along with him until he is out
      if(F.bury)bury(win(F.bury,.09),F.bury[2]);
      // sliding on the foam: a low wash piles up off the tail
      if(sl>.03)throwWater('o',.42*sl,(x,y,z)=>on(x*.72-.24,y,z),1,[-1.0,1.9,-.9],V.mul(vel,.62),X,{life:.72,m:30,h:260,k:.8},dt);
      let c=rate('dr',90,dt);while(c-->0)add(on(rr(-.9,.6),-.04,rr(-.2,.2)),V.add(V.mul(vel,.6),[gs()*.5,gs()*.5-.2,gs()*.5]),rr(.006,.015),0,rr(.25,.55),rr(.4,.8),0,.6);
    }else if(st.fly){const f=st.fly,k=f.kind,u=f.u/f.T;
      if(f.u<.22){const up=f.F.air,s=(up?.75:1.5)*(1-f.u/.26)*(.7+.5*(st.hitP??.6));I=s;side=1;v=[2.6,up?5.6:7.8,-1.1];base=V.mul(vel,.14);life=1.2;let c=rate('L',3000*s,dt);
        while(c-->0){const p=on(rr(-.88,-.25),rr(-.1,.05),rr(-.22,.22)),a=rr(-1,1);add(p,V.add(base,[2.1+a*2.3,rr(2.0,8.4)*(1-.38*Math.abs(a)),rr(-2.2,1.2)]),R()<.12?rr(.014,.030):rr(.005,.014),0,rr(.6,1.45),rr(.6,.98),0,rr(.35,.9),R()*.5)}
        c=rate('Lh',620*s,dt);while(c-->0){const p=on(rr(-.88,-.25),0,rr(-.2,.2)),a=rr(-1,1);add(p,V.add(base,[2.0+a*2.0,rr(1.2,7.2)*(1-.35*Math.abs(a)),rr(-1.8,.8)]),rr(.07,.17),rr(.35,.85),rr(.55,1.25),rr(.45,.9),2,.8,R()*.5)}
        c=rate('Lm',110*s,dt);while(c-->0){const p=on(rr(-.85,-.2),0,rr(-.2,.2));add(p,[rr(.2,3.6),rr(1.2,5.8),rr(-1.6,.6)],rr(.12,.30),rr(.7,1.7),rr(.7,1.6),rr(.12,.30),1,1.3,R())}}
      else if(u<.85){let c=rate('dr',110*(1-u),dt);while(c-->0)add(on(rr(-.9,.5),-.04,rr(-.2,.2)),V.add(V.mul(vel,.55),[gs()*.5,gs()*.5,gs()*.5]),rr(.007,.016),0,rr(.3,.6),rr(.4,.8),0,.6)}
    }
    // the sheet itself: a column of water each tick from the tail, and a shorter one from further up the rail
    arc+=V.len(vel)*dt*.30+dt*.8;const sd=(T?up?'bt':T.kind:'')+side;for(const c of strips)for(const o of c.q)o.t+=dt;
    for(const[j,x,k]of[[0,-.80,1],[1,-.46,.80]]){const go=st.mode==='ride'&&I>.12&&!(T&&T.kind==='out')&&(dir<0||T&&T.kind==='bt'),col=i=>({p:on(x,0,side*(j?.20:.12)),v:V.add(V.mul(v,k),base),I:i,t:0,u:arc+j*3.7,life});
      // every stroke throws its own sheet: it starts at the rail and is never joined on to the last one, which was thrown the other way
      let c=strips.find(c=>c.j===j&&c.on);if(c&&(!go||c.sd!==sd||c.q.length>=MF)){c.on=false;c.end=0;c=null}
      if(go){if(!c){c={j,sd,on:true,end:0,span:0,q:[col(0)]};strips.unshift(c)}{const w=col(sstep(.12,.45,I)*Math.max(I,.3));if(film&&close(c.q))c.q[0]=w;else c.q.unshift(w)}c.span=Math.max(c.span,c.q[c.q.length-1].t)}}
    for(let i=strips.length;i--;){const c=strips[i];if(!c.on)c.end+=dt;while(c.q.length&&c.q[c.q.length-1].t>1.5)c.q.pop();if(!c.q.length)strips.splice(i,1)}
    // hands skimming the water
    for(const h of st.touch||[]){let c=rate('h',h.w*170,dt);while(c-->0)add(V.mad(h.p,h.n,.02),V.add(V.mul(vel,.22),V.add(V.mul(h.n,rr(.6,2.4)),[gs()*.7+.8,rr(.2,1.5),gs()*.5])),rr(.006,.017),0,rr(.18,.5),rr(.5,.9),0,1)}
    // the curl: the lip bursting on the face, froth that stays where it broke while the curl runs on
    {const cx=st.curl+(Wave.st.hollow||0)*3.6;let c=rate('z',st.curlV*0,dt);while(c-->0){const g=R(),x=cx+rr(-1.5,1.2)+(1-g)*2.8,f=lerp(-.32,.96,g),q=Wave.frame(x,clamp(f,-1,.98)),up=.10+.34*R();add(V.mad(q.p,q.n,up),[rr(-1.6,-.1),rr(.2,1.7)*(1-.4*g),rr(.1,1.4)],rr(.18,.46),rr(.12,.40),rr(1.0,2.4),rr(.45,.85),1,1.5,.1+R()*.9)}
      c=rate('c',0,dt);while(c-->0){const s=Math.pow(R(),1.4)*11-1.4,x=cx+s,toe=lerp(1,-.40,sstep(-2.2,4.2,s)),f=toe+Math.pow(R(),1.7)*(.9-toe),q=Wave.frame(x,clamp(f,-1,.98)),lift=.12+.46*sstep(-1,4,s);add(V.mad(q.p,q.n,lift*rr(.2,1.1)),[rr(-2.6,.4),rr(-.4,2.4),rr(.1,2.0)],rr(.14,.36),rr(.3,.9),rr(.5,1.1),rr(.28,.70)*sstep(-1.8,.6,s),1,1.2,.2+R()*.8)}
      c=rate('cd',190,dt);while(c-->0){const s=R()*8-1.2,x=cx+s,toe=lerp(1,-.38,sstep(-2.2,4.2,s)),f=R()<.5?toe+.05:toe+R()*(1-toe),q=Wave.frame(x,clamp(f,-1,.98));add(V.mad(q.p,q.n,rr(.1,.5)),[rr(-2.8,.8),rr(.6,4.0),rr(.2,2.6)],rr(.007,.024),0,rr(.35,.9),rr(.5,.9),0,.8,R())}
      c=rate('ft',62,dt);while(c-->0){const s=-.3-Math.pow(R(),1.25)*12,x=cx+s,g=sstep(.42,.80,.5+.5*Math.sin(x*.83+1.7*Math.sin(x*.21))*.6+.4*Math.sin(x*2.3+st.t*.7)*.5)*sstep(-13,-3,s);if(g<.05)continue;const q=Wave.pos(x,.995),m=2+(R()*5|0);for(let i=0;i<m;i++)add([q[0]+gs()*.16,q[1]+rr(0,.10),q[2]+rr(-.12,.04)],[rr(-.5,.7),rr(.4,2.3)*g,rr(-2.4,-.4)],rr(.004,.012),0,rr(.30,.80),rr(.5,.95),0,.8,R()*.4);if(R()<.35)add([q[0],q[1]+.02,q[2]-.04],[rr(-.3,.6),rr(.3,1.3)*g,rr(-1.8,-.4)],rr(.03,.07),rr(.15,.4),rr(.35,.8),rr(.25,.6),2,.9,R()*.4)}
      const fe=st.feather||0;if(fe>.02){ // a section about to go: the whole lip ahead smokes and throws beads off its top
        c=rate('sf',170*fe,dt);while(c-->0){const x=st.curl-1-R()*19,g=(.30+.70*sstep(.30,.75,.5+.5*Math.sin(x*1.13+1.3*Math.sin(x*.37)+st.t*.6)))*fe,q=Wave.pos(x,.99),m=2+(R()*4|0);for(let i=0;i<m;i++)add([q[0]+gs()*.2,q[1]+rr(0,.10),q[2]+rr(-.12,.04)],[rr(-.4,.8),rr(.9,3.7)*g,rr(-2.8,-.5)],rr(.005,.016),0,rr(.35,1.0),rr(.6,.98),0,.8,R()*.4);if(R()<.7)add([q[0],q[1]+.03,q[2]-.04],[rr(-.3,.6),rr(.7,2.7)*g,rr(-2.2,-.4)],rr(.05,.12),rr(.30,.75),rr(.4,1.0),rr(.4,.78),2,.9,R()*.35)}
        c=rate('sm',80*fe,dt);while(c-->0){const q=Wave.pos(st.curl-1-R()*19,.99);add([q[0],q[1]+rr(0,.10),q[2]-rr(0,.2)],[rr(-.3,1),rr(.5,1.9),rr(-2.6,-.5)],rr(.07,.20),rr(.4,1.0),rr(.6,1.4),rr(.07,.20)*fe,1,1.1,R())}}
      for(const k of st.chunks||[])if(k.t>=0&&k.t<1.1){const go=1-sstep(.55,1.1,k.t),at=()=>k.x+gs()*k.w*.9; // each piece that throws: beads off the top as it goes, and a soft burst that rides down the face in front of it
        if(k.t<.30){c=rate('ka',900*k.w,dt);while(c-->0){const q=Wave.pos(at(),.99);add([q[0],q[1]+rr(0,.14),q[2]+rr(-.10,.10)],[rr(-.7,.9),rr(.6,3.6),rr(-1.9,.9)],rr(.005,.017),0,rr(.35,.95),rr(.6,.98),0,.8,R()*.4)}}
        c=rate('kb',210*k.w*go,dt);while(c-->0){const u=R(),q=Wave.frame(at(),clamp(.985-k.L*Math.pow(u,.45)/4.4,.05,.98));add(V.mad(q.p,q.n,rr(.03,.20)),V.add(V.mul(q.up,-rr(.8,3.1)*go-.2),V.mad([gs()*.6,0,0],q.n,rr(.2,1.1))),rr(.04,.11),rr(.12,.42),rr(.22,.52),rr(.22,.52),2,.9,R()*.45)}
        c=rate('km',46*k.w*go,dt);while(c-->0){const q=Wave.frame(at(),clamp(.985-k.L*Math.pow(R(),.5)/4.4,.05,.98));add(V.mad(q.p,q.n,rr(.08,.30)),V.add(V.mul(q.up,-rr(.4,2.4)*go),V.mad([gs()*.5,rr(0,.5),0],q.n,rr(.2,1.0))),rr(.14,.32),rr(.45,1.0),rr(.45,.95),rr(.10,.24),1,1.1,R())}
        c=rate('kc',300*k.w*go,dt);while(c-->0){const q=Wave.frame(at(),clamp(.985-k.L*Math.pow(R(),.4)/4.4,.05,.98));add(V.mad(q.p,q.n,rr(.04,.22)),V.add(V.mul(q.up,-rr(.8,4.4)),V.mad([gs()*.9,rr(0,1.2),0],q.n,rr(.5,2.4))),rr(.005,.015),0,rr(.30,.75),rr(.55,.95),0,.8,R()*.5)}}
      c=rate('lp',30,dt);while(c-->0){const s=-R()*R()*15,x=cx+s,q=Wave.pos(x,.99);add([q[0],q[1]+rr(0,.08),q[2]-rr(0,.2)],[rr(-.4,.9),rr(.3,1.5),rr(-2.4,-.5)],rr(.05,.14),rr(.3,.8),rr(.5,1.2),rr(.05,.16)*sstep(-15,-3,s),1,1.1,R())}}
    track(dt,st,film)}
  // the track rides up the face with the water and opens as it goes
  function track(dt,st,film){
    const T=st.turn,om=st.omega||0,strong=st.mode==='ride'?clamp(.36+om*.24*(T?1:.4)+(st.S-5)*.03,0,1.15)*(1-.72*(st.tubeW||0)):0,w0={x:st.x+Math.cos(st.phi*DEG)*.55,f:st.mode==='ride'?st.f-Math.sin(st.phi*DEG)*.13:1.2,a:strong,t:0,w:.15+om*.055,g:.32+om*.16};w0.f0=w0.f;if(film&&close(wake))wake[0]=w0;else wake.unshift(w0);if(wake.length>Render.MAXR)wake.length=Render.MAXR;
    for(const w of wake){w.t+=dt;if(w.f<1.05)w.f+=lerp(3.1,1.7,sstep(0,1,w.f))*dt/4.6*.55}
  }
  function fill(){const P=Render.PD;for(let i=0;i<n;i++){const o=i*F,q=i*12,a=D[o+9]/D[o+8],k=D[o+11],fade=k<.5?1-a*a*a:k<1.5?sstep(0,.12,a)*Math.pow(1-a,1.25):sstep(0,.06,a)*Math.pow(1-a,.9);P[q]=D[o];P[q+1]=D[o+1];P[q+2]=D[o+2];P[q+3]=D[o+6];P[q+4]=D[o+3];P[q+5]=D[o+4];P[q+6]=D[o+5];P[q+7]=D[o+10]*fade;P[q+8]=D[o+12];P[q+9]=k;P[q+10]=D[o+9]*D[o+14];P[q+11]=D[o+15]}return n}
  function ribbon(){const O=Render.RD,m=wake.length;let k=0;for(let i=0;i<m;i++){const w=wake[i],a=wake[Math.max(0,i-2)],b=wake[Math.min(m-1,i+2)];let dx=a.x-b.x,dw=(a.f-b.f)*4.6,l=Math.hypot(dx,dw)||1;dx/=l;dw/=l;const wd=w.w+Math.min(.95,w.t*w.g*1.6),al=w.a*Math.exp(-w.t*.95)*sstep(0,.08,w.t)*(1-sstep(2.2,4.2,w.t))*(w.f<1?1-sstep(.92,1,w.f):0)*sstep(-.36,-.06,w.f);
      for(let j=0;j<5;j++){const u=(j-2)/2,x=w.x-dw*wd*u,f=clamp(w.f+dx*wd*u/4.6,-1.2,.995),fr=Wave.pos(x,f);O[k++]=fr[0];O[k++]=fr[1]+.012;O[k++]=fr[2]+.018;O[k++]=u;O[k++]=(f-w.f+w.f0)*4.4;O[k++]=al}}return m}
  function fans(){const O=Render.FD,H=Render.FH;let k=0,m=0;const col=(c,on,e=1)=>{const a=c.t,q=clamp(a/c.life,0,1),dr=(1-Math.exp(-a*.75))/.75,al=!on||c.I<=0?0:Math.min(1,.55+c.I*.6)*sstep(0,.04,a)*(1-sstep(.60,1,q))*e;m++;
      for(let j=0;j<H;j++){const h=j/(H-1),s=Math.pow(h,.80);O[k++]=c.p[0]+c.v[0]*s*dr;O[k++]=c.p[1]+c.v[1]*s*dr-4.6*a*a*(.50+.50*h);O[k++]=c.p[2]+c.v[2]*s*dr;O[k++]=c.u;O[k++]=h;O[k++]=al;O[k++]=q}};
    for(const c0 of strips){const q=c0.q,L=q.length;if(L<2)continue;if(m+L+2>Render.MAXF)break;const done=c0.on?0:Math.min(1,c0.end*7),body=sstep(.05,.26,c0.span);if(body<=0)continue; // a scrap of a sheet is all edge and no water: leave it to the drops
      col(q[0],0);const mid=c=>{const a=c.t,d=(1-Math.exp(-a*.75))/.75;return[c.p[0]+c.v[0]*.57*d,c.p[1]+c.v[1]*.57*d-3.4*a*a]};for(let i=0;i<L;i++){const c=q[i],m=q[Math.min(L-1,i+1)],u=mid(c),w=mid(m),n=Math.hypot(c.v[0],c.v[1])||1,gap=Math.abs((u[0]-w[0])*c.v[1]-(u[1]-w[1])*c.v[0])/n;col(c,1,lerp(1,sstep(0,16,i),done)*sstep(0,14,L-i)*(i<L-1?clamp(gap*24,.06,1):1)*body)}col(q[L-1],0)}return m}
  return{step,track,fill,ribbon,fans,reset,setFlow:v=>{flow=v},get count(){return n},set lite(v){lite=v},get lite(){return lite}};
})();
