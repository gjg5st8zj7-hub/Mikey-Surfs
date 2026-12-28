// The judge. A wave is scored on speed, power and flow, and on how many major turns are linked while all three hold up.
// Speed: how fast he goes into a turn, and how much of it he brings out again.
// Power: how deep he came from, how hard he arrives and how hard the rail goes in.
// Flow: a bar. A good turn fills it. Standing there drains it, and so does a turn that is slow or soft. Pumping where the wave runs, a drop and a bottom turn cost nothing. Empty, and the link is over.
const Judge=(()=>{
  // how hard each one is to do. From 1 up it counts as major; the rest keep a line going but do not build it
  const HARD={'Check turn':.45,'Open-face carve':.7,'Section made':.2,'Lip carve':1.05,'Hand-to-rail carve':1.15,'Cutback':1.05,'Floater':1.15,'Layback wrap':1.35,'Quick snap':1.3,'Laid-out carve':1.4,'Power carve':1.45,'Arm-up carve':1.45,'Pocket snap':1.5,'360 slide':1.4,
    'Carve and foam bounce':1.5,'Tail-high snap':1.55,'Vertical snap':1.55,'Lip ride':1.55,'Layback reverse':1.65,'Tail drift and drop':1.7,'Tail blow':1.75,'Full layback':1.8,'Air reverse':1.9,'Straight air':1.95,'Section hit':2,'Tail throw 360':2,'Slob air reverse':2.1,'Big air reverse':2.2};
  const Q={s0:4.7,s1:9.0,keep:.30,floor:.48,good0:.22,good1:.46,bad:.5,exp:2.3,link:.12,n:7,fall:.84,half:2.7,curve:.8,again:.3,even:.6,idle:.34,min:.3};
  const map=(a,b,x)=>clamp((x-a)/(b-a),0,1),fast=S=>map(Q.s0,Q.s1,S);
  let r=null,out=[];
  function fresh(){r={t:0,speed:.35,power:0,flow:.6,link:0,best:0,moves:[],hist:[],dead:0,secs:0,sec:0,low:1,strokes:0,caught:0,bogs:0,air:0,named:null,small:null,m:null,sIn:0,shutT:-1,overT:-1};out=[];return r}
  // ---- one turn, from the moment it is clear what it is until he is out of it
  function open(name,st,p){if(r.m)close(st);
    // no power without a set-up: how low he has been since the last turn, or how much he has pumped
    const set=Math.max(map(.66,.24,r.low),.22*Math.min(r.strokes,3));r.m={name,t0:Math.max(0,r.t-.25),sIn:Math.max(r.sIn,st.S),p,set,rail:0,flow:r.flow,major:(HARD[name]??1)>=1,S:0,P:0,F:0};out.push({k:'call',m:r.m});return r.m}
  function rename(name,p){const m=r.m;if(!m)return;m.name=name;m.major=(HARD[name]??1)>=1;if(p!==undefined)m.p=p;out.push({k:'call',m})}
  function close(st){const m=r.m;if(!m)return;r.m=null;m.t1=r.t;
    m.S=fast(m.sIn)*(1-Q.keep+Q.keep*map(.5,.92,st.S/Math.max(m.sIn,1)));m.P=clamp((m.fly?m.p:.72*m.p+.28*map(14,44,m.rail)+(m.round||0))*(.5+.5*m.set),0,1);m.F=m.flow;r.low=1;r.strokes=0;
    const again=r.hist.filter(h=>h===m.name).length,lo=Math.min(m.S,m.P),held=lo>=Q.floor;m.held=held;r.hist.push(m.name);m.all=Math.pow(m.S,.32)*Math.pow(m.P,.38)*Math.pow(Math.max(Q.min,m.F),.30);
    if(m.major){if(held){r.link++;r.best=Math.max(r.best,r.link);r.flow=clamp(r.flow+Q.good0+Q.good1*Math.sqrt(m.S*m.P),0,1)}else{m.why=m.S<m.P?'slow':'soft';r.flow=clamp(r.flow-Q.bad*(1.15-lo/Q.floor*.6),0,1);if(r.flow<=0){m.broke=r.link;cut(m.why)}}}else r.flow=clamp(r.flow+.06,0,1);
    m.link=r.link;m.v=(HARD[m.name]??1)*Math.pow(m.all,Q.exp)*(m.major&&held?1+Q.link*Math.min(r.link-1,9):1)/(1+Q.again*again);r.moves.push(m);out.push({k:'grade',m})}
  function cut(why){if(r.link>1)out.push({k:'broke',why,n:r.link});r.link=0;r.flow=0}
  // ---- every step of the ride
  function step(dt,st,events){out.length=0;const T=st.turn,k=T?T.kind:'',ride=st.mode==='ride',runs=st.part==='fast'||!!st.warned;
    for(const e of events){
      if(e.k==='turn'&&e.kind==='top'){r.named=st.name;r.small=null}
      else if(e.k==='end'&&/top|out|slide/.test(e.kind)){if(r.m){if(e.kind==='top'&&T&&/out|slide/.test(k))continue;if(e.kind==='top')r.m.round=.16*map(115,250,e.swept);close(st)}}
      else if(e.k==='launch'){const F=(typeof Sim!=='undefined'&&Sim.FLY[e.kind])||{},P=st.last?st.hitP:.6,l=st.last;st.last=null;r.named=null;if(F.air)r.air++;const m=open(st.name,st,.22+.78*P);m.at=r.shutT===r.t?'section':r.overT===r.t?'over':'';m.how=l&&l.A||null;m.fly=1}
      else if(e.k==='land'){if(r.m)close(st)}
      else if(e.k==='stroke')r.strokes++;
      else if(e.k==='shut'){r.secs++;r.sec++;r.shutT=r.t}
      else if(e.k==='across')r.overT=r.t;
      else if(e.k==='made'){r.flow=clamp(r.flow+.35,0,1);r.moves.push({name:'Section made',major:false,t0:r.t,t1:r.t,S:fast(st.S),P:0,F:r.flow,v:HARD['Section made']*(.4+.6*fast(st.S))*(.4+.6*r.flow),link:r.link})}
      else if(e.k==='over'){r.secs++;if(e.ok)r.sec++}
      else if(e.k==='caught'){r.caught++;if(r.m)close(st);cut('foam')}
      else if(e.k==='bog'){r.bogs++;if(r.m)close(st);cut('bog')}}
    // a turn on the face is named once it is under way and it is clear whether he is leaning on it or has only checked it
    if(r.named&&T&&k==='top'){if(Math.abs(st.phi-T.phi0)>38&&(T.let||T.held>.22)){const hit=T.hit!==undefined,small=hit?T.key==='check':T.let&&T.D>-92,l=st.last;if(hit)st.last=null;
        const m=open(small?'Check turn':r.named,st,hit?.20+.80*T.hit:.22+.62*(T.big||0));m.how=hit&&l&&l.A||null;m.hit=hit;m.big=T.big||0;r.small=small?r.named:null;r.named=null}}else if(r.named)r.named=null;
    if(r.small&&r.m&&T&&k==='top'&&st.phi<-112){rename(r.small,Math.max(r.m.p,.30+.4*(T.big||0)));r.small=null}
    // ---- the three bars
    const S=ride?st.S:V.len(st.vel);r.sIn=Math.max(st.S,r.sIn-2.2*dt);r.speed=damp(r.speed,fast(S),6,dt);
    if(ride&&!r.m)r.low=Math.min(r.low,st.f);const rail=ride?(st.omega||0)*st.S:0;if(r.m)r.m.rail=Math.max(r.m.rail,rail);
    const push=r.m?clamp((r.m.fly?r.m.p:.72*r.m.p+.28*map(14,44,r.m.rail))*(.5+.5*r.m.set),0,1):ride&&k==='bt'?.75*map(8,40,rail)*map(4.6,8,st.S):ride&&k==='pump'?.22:0;r.power=push>r.power?damp(r.power,push,14,dt):Math.max(push,r.power-.42*dt);
    let d=0;if(ride&&!r.m){if(k==='pump')d=runs?0:.085;else if(k==='drop'||k==='bt'||k==='recover'||k==='out'||k==='slide'||k==='top')d=0;else if(k==='dive'||k==='level')d=.10;else d=Q.idle*(runs?1.25:1);if(st.S<5.1)d+=.22}if(st.caught)d+=.9;
    if(ride&&!r.m&&!T)r.dead+=dt;const was=r.flow;r.flow=clamp(r.flow-d*dt,0,1);if(was>0&&r.flow<=0&&r.link)cut('idle');
    r.t+=dt;return out}
  // ---- the wave as a whole. The best few turns carry it, the rest add less and less, and it needs more than one trick
  function total(){const a=r.moves.map(m=>m.v).sort((p,q)=>q-p);let v=0;a.slice(0,Q.n).forEach((x,i)=>{v+=x*Math.pow(Q.fall,i)});const M=r.moves.filter(m=>m.major),kinds=new Set(M.map(m=>m.name)).size;v*=Math.min(1,.62+.095*kinds)*(r.secs?.86+.14*r.sec/r.secs:1)*Math.max(.7,1-.03*r.caught)*(1-Q.even+Q.even*even());return 10*(1-Math.exp(-Math.pow(v/Q.half,Q.curve)))}
  // how many of them held up. A wave where every other turn is slow or soft is not the same wave
  const even=()=>{const M=r.moves.filter(m=>m.major);return M.length?(M.filter(m=>m.held).length+1)/(M.length+1):1};
  // speed, power and flow of the whole wave, out of ten
  function three(){const M=r.moves.filter(m=>m.major).sort((a,b)=>b.v-a.v).slice(0,Q.n);let w=0,S=0,P=0,F=0;for(const m of M){const k=m.v+.02;w+=k;S+=m.S*k;P+=m.P*k;F+=m.F*k}if(!w)return{S:10*r.speed*.5,P:0,F:0};const idle=clamp(r.dead/Math.max(r.t,1)*1.5,0,.6);return{S:10*S/w,P:10*P/w,F:10*F/w*(1-idle)}}
  // the best run of linked turns: where it starts and ends, for the replay
  function peak(){const M=r.moves.filter(m=>m.t1>m.t0&&m.name!=='Section made');if(!M.length)return null;let b=null;for(let i=0;i<M.length;i++){let v=0;for(let j=i;j<M.length&&M[j].t1-M[i].t0<15;j++){if(j>i&&M[j].link<M[j-1].link&&M[j].major)break;v+=M[j].v;const w=v/Math.pow(M[j].t1-M[i].t0+2.5,.45);if(!b||w>b.w)b={w,a:M[i],z:M[j],n:M.slice(i,j+1).filter(m=>m.held&&m.major).length}}}return b&&{a:b.a.t0,b:b.z.t1,n:b.n,name:b.a.major||b.a===b.z?b.a.name:b.z.name}}
  // the longest link, from its first turn to its last
  function longest(){let b=null,s=null,p=0;for(const m of r.moves){if(!m.major)continue;if(m.link<p||!p)s=null;p=m.link;if(!m.held||!m.link)continue;if(!s)s=m;if(!b||m.link>b.n)b={a:s.t0,b:m.t1,n:m.link}}return b}
  // one line on what carried it or what held it back
  function word(){const q=three(),M=r.moves.filter(m=>m.major),lo=Math.min(q.S,q.P,q.F),n=M.length;
    if(!n)return'No major turns. Drop to the bottom, come up fast and hit the lip.';if(n<3)return(n===1?'Only one major turn.':'Only two major turns.')+' Link more of them.';
    if(lo>=7.4)return total()>=7.8?'Speed, power and flow the whole way.':'Speed, power and flow were all there. Fit more big turns in.';
    if(lo===q.F)return r.caught?'Flow held it back: the foam caught you'+(r.caught>1?' '+r.caught+' times.':'.'):r.dead>4?'Flow held it back: '+Math.round(r.dead)+' seconds of standing there between turns.':'Flow held it back. Go straight from one turn into the pump or drop for the next.';
    if(lo===q.S)return'Speed held it back. Pump first, and drop all the way down before you come up.';
    return'Power held it back. Go deeper on the bottom turn and stay on the rail longer.'}
  return{fresh,step,total,three,peak,longest,word,HARD,Q,get r(){return r}};
})();
