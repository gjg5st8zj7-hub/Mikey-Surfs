// Remembers a wave as he rides it, sixty times a second, and gives any instant of it back: his body, the board, the wave and the camera.
// The water and the spray are not kept. They are made again from him, by running the two seconds before the moment asked for.
// A piece of it packs small enough to keep: two bytes a number, with the names of the numbers beside them, so a later version of the game can still read it.
const Replay=(()=>{
  const HZ=60,MAX=90*HZ,QN=Rig.QI;
  const KIND=['','pump','drop','bt','top','out','slide','recover','bog','dive','level','rebound'],FLY=['',...Object.keys(Sim.FLY)],CLIP=['','launch','wrap'];
  const LAY=[['t',1],['w',1],['g',1],['x',1],['f',1],['phi',1],['S',1],['omega',1],['curl',1],['curlV',1],['line',1],['tall',1],['hollow',1],['feather',1],['trimLean',1],['hitP',1],['quick',1],['fat',1],
    ['vel',3],['bp',3],['bq',4],['hips',3],['pose',44],['LE',3],['LW',3],['La',4],['Lf',4],['RE',3],['RW',3],['Ra',4],['Rf',4],['vol',9],['touch',14],
    ['fly',1],['fu',1],['fT',1],['ft',1],['fp',1],['turn',1],['dir',1],['tw',1],['tt',1],['t0c',1],['run',1],['big',1],['drive',1],['dig',1],['age',1],['sl',1],['ta',1],['tc',1],['own',1],['foam',1],['cam',4],['flow',1]];
  const places=lay=>{const at={};let n=0;for(const[k,c]of lay){at[k]=n;n+=c}return{at,W:n}},O=places(LAY),W=O.W,A=O.at;
  let D=null,n=0,last=-1,cues=[],bits=[];
  const live={get D(){return D},get n(){return n},W,at:A,kinds:KIND,flys:FLY,get cues(){return cues},get bits(){return bits},get moves(){return Judge.r?Judge.r.moves:[]}};
  function start(){n=0;last=-1;cues=[];bits=[]}
  const set3=(o,v)=>{D[o]=v[0];D[o+1]=v[1];D[o+2]=v[2]},set4=(o,v)=>{D[o]=v[0];D[o+1]=v[1];D[o+2]=v[2];D[o+3]=v[3]};
  function take(t,st){
    for(const q of st.chunks||[])if(q.t>=0&&!q.kept){q.kept=1;bits.push({t:t-q.t,x:q.x,w:q.w,h:q.h,s:q.seed,on:q.lead===9?1:0})}
    if(t<last+1/HZ-1e-4||!st.rig)return;last=t;D=D||new Float32Array(MAX*W);
    if(n===MAX){const k=MAX>>2;D.copyWithin(0,k*W);n-=k;const t0=D[0];cues=cues.filter(c=>c.t>=t0);bits=bits.filter(c=>c.t>t0-LAST)} // a long watch: the oldest part goes
    const o=n++*W,J=st.rig.J,F=st.rig.F,T=st.turn,f=st.mode==='fly'?st.fly:null,c=Game.cam,w=Wave.st;
    D[o]=t;D[o+1]=st.t;D[o+2]=Game.time;D[o+3]=st.x;D[o+4]=st.f;D[o+5]=st.phi;D[o+6]=st.S;D[o+7]=st.omega||0;D[o+8]=st.curl;D[o+9]=st.curlV;D[o+10]=w.line;D[o+11]=w.tall;D[o+12]=w.hollow;D[o+13]=st.feather||0;D[o+14]=st.trimLean||0;D[o+15]=st.hitP??.6;D[o+16]=st.quick||0;D[o+17]=st.fat||0;
    set3(o+A.vel,st.vel);set3(o+A.bp,st.bp);set4(o+A.bq,st.bq);set3(o+A.hips,J.hips);D.set(st.pose,o+A.pose);
    for(const s of['L','R']){set3(o+A[s+'E'],J[s+'E']);set3(o+A[s+'W'],J[s+'W']);set4(o+A[s+'a'],F[s+'a']);set4(o+A[s+'f'],F[s+'f'])}
    const v=st.vol,q=o+A.vol;D[q]=v.heel;D[q+1]=v.openL;D[q+2]=v.openR;set3(q+3,v.palmL);set3(q+6,v.palmR);
    for(let i=0;i<2;i++){const h=(st.touch||[])[i],k=o+A.touch+i*7;if(h){D[k]=h.w;set3(k+1,h.p);set3(k+4,h.n)}else D.fill(0,k,k+7)}
    const g=o+A.fly;D[g]=f?Math.max(0,FLY.indexOf(f.kind)):0;D[g+1]=f?f.u:0;D[g+2]=f?f.T:1;D[g+3]=f?f.o.t:0;D[g+4]=f&&f.path?1:0;
    const h=o+A.turn;if(T){D[h]=Math.max(0,KIND.indexOf(T.kind));D[h+1]=T.dir||0;D[h+2]=T.w||0;D[h+3]=T.t||0;D[h+4]=T.t0c||0;D[h+5]=T.run||0;D[h+6]=T.big||0;D[h+7]=T.drive||0;D[h+8]=T.dig||0;D[h+9]=st.t-(T.t0??st.t);D[h+10]=T.sl||0;D[h+11]=T.a||0;D[h+12]=Math.max(0,CLIP.indexOf(T.c));D[h+13]=T.own?1:0;D[h+14]=T.seg&&T.seg.foam?1:0}else D.fill(0,h,h+15);
    const m=o+A.cam;D[m]=c.x;D[m+1]=c.y;D[m+2]=c.z;D[m+3]=c.zoom;D[o+A.flow]=Game.flow}
  // a piece of lip that throws: how far down it has got, and how much of it is left, from how long ago it went. As in the ride
  const LAST=3,piece=(c,q)=>({x:c.x,w:c.w,seed:c.s,t:q,L:c.h*(1-Math.exp(-Math.pow(q/.36,1.35))),a:1-.85*sstep(1.5,2.8,q)});
  const pieces=(r,t,curl)=>{const a=[];for(const c of r.bits)if(t>=c.t&&t-c.t<=LAST&&curl-c.x>=-2.5)a.push(piece(c,t-c.t));return a};
  const cue=(f,k)=>{if(last>=0)cues.push({t:last,f,k})};
  // ---- any instant of it
  const first=r=>r.n?r.D[0]:0,end=r=>r.n?r.D[(r.n-1)*r.W]:0;
  function find(r,t){const D=r.D,W=r.W,N=r.n;let i=clamp(Math.floor((t-D[0])*HZ),0,Math.max(0,N-2));while(i>0&&D[i*W]>t)i--;while(i<N-2&&D[(i+1)*W]<=t)i++;const a=D[i*W],b=D[Math.min(N-1,i+1)*W];return[i,b>a?clamp((t-a)/(b-a),0,1):0]}
  const near=(d,s)=>{while(d-s>180)d-=360;while(d-s<-180)d+=360;return d};
  function at(r,t){const D=r.D,W=r.W,A=r.at,[i,u]=find(r,t),a=i*W,b=Math.min(r.n-1,i+1)*W,c=u<.5?a:b,has=k=>A[k]!==undefined,L=(k,z=0)=>has(k)?D[a+A[k]]+(D[b+A[k]]-D[a+A[k]])*u:z,C=k=>has(k)?D[c+A[k]]:0;
    const v3=k=>{const p=a+A[k],q=b+A[k];return[D[p]+(D[q]-D[p])*u,D[p+1]+(D[q+1]-D[p+1])*u,D[p+2]+(D[q+2]-D[p+2])*u]},q4=(p,q)=>Q.slerp([D[p],D[p+1],D[p+2],D[p+3]],[D[q],D[q+1],D[q+2],D[q+3]],u);
    const bp=v3('bp'),bq=q4(a+A.bq,b+A.bq),P=new Float64Array(Rig.N),pa=a+A.pose,pb=b+A.pose;for(let k=0;k<Rig.N;k++)P[k]=D[pa+k]+(D[pb+k]-D[pa+k])*u;for(const k of[3,...QN])Rig.setQ(P,k,q4(pa+k,pb+k));
    const rig=Rig.solve(bp,bq,P);for(const s of['L','R']){rig.J[s+'E']=v3(s+'E');rig.J[s+'W']=v3(s+'W');rig.F[s+'a']=q4(a+A[s+'a'],b+A[s+'a']);rig.F[s+'f']=q4(a+A[s+'f'],b+A[s+'f'])}
    const vo=k=>D[a+A.vol+k]+(D[b+A.vol+k]-D[a+A.vol+k])*u,touch=[];for(let q=0;q<2;q++){const k=c+A.touch+q*7;if(D[k]>.02)touch.push({w:D[k],p:[D[k+1],D[k+2],D[k+3]],n:[D[k+4],D[k+5],D[k+6]]})}
    const w=L('w'),kind=r.kinds[Math.round(C('turn'))]||'',fk=r.flys[Math.round(C('fly'))]||'',F=fk&&Sim.FLY[fk],ph=D[a+A.phi],same=k=>D[a+A[k]]===D[b+A[k]],tl=k=>same('turn')&&(k!=='tt'||D[b+A.tt]>=D[a+A.tt])?L(k):C(k);
    const cam=[0,1,2,3].map(k=>D[a+A.cam+k]+(D[b+A.cam+k]-D[a+A.cam+k])*u);
    const g=L('g');return{t:w,g,flow:L('flow',g*1.9),mode:F?'fly':'ride',x:L('x'),f:L('f'),phi:ph+(near(D[b+A.phi],ph)-ph)*u,S:L('S'),omega:L('omega'),curl:L('curl'),curlV:L('curlV'),line:L('line',1),tall:L('tall',1),hollow:L('hollow'),feather:L('feather'),trimLean:L('trimLean'),hitP:C('hitP'),quick:L('quick'),fat:L('fat'),
      vel:v3('vel'),bp,bq,rig,hips:v3('hips'),cam,touch,vol:{heel:vo(0),openL:vo(1),openR:vo(2),palmL:[vo(3),vo(4),vo(5)],palmR:[vo(6),vo(7),vo(8)]},
      fly:F?{kind:fk,F,u:C('fu'),T:C('fT')||1,path:C('fp')>.5?1:0,o:{t:same('fly')&&D[b+A.ft]>=D[a+A.ft]?L('ft'):C('ft')}}:null,
      turn:kind&&!F?{kind,dir:Math.round(C('dir')),w:tl('tw'),t:tl('tt'),t0c:C('t0c'),run:C('run'),big:C('big'),drive:C('drive'),dig:C('dig'),t0:w-C('age'),sl:tl('sl'),a:C('ta'),c:CLIP[Math.round(C('tc'))]||'',own:C('own')>.5?1:0,seg:{foam:C('foam')>.5}}:null,chunks:pieces(r,t,L('curl'))}}
  // only where he was and how fast he turned: enough for the track he left
  function line(r,t){const D=r.D,W=r.W,A=r.at,[i,u]=find(r,t),a=i*W,b=Math.min(r.n-1,i+1)*W,L=k=>D[a+A[k]]+(D[b+A[k]]-D[a+A[k]])*u,ph=D[a+A.phi];return{mode:D[a+A.fly]>0?'fly':'ride',x:L('x'),f:L('f'),phi:ph+(near(D[b+A.phi],ph)-ph)*u,S:L('S'),omega:L('omega'),turn:D[a+A.turn]>0&&!(D[a+A.fly]>0)}}
  // ---- a piece of it, to keep
  const PRE=2,POST=1.2; // seconds kept either side of the cut: the first is what the water is made from, and both leave room to change his mind
  function pack(r,a,b,extra){const i0=find(r,Math.max(first(r),a-PRE))[0],i1=Math.min(r.n-1,find(r,Math.min(end(r),b+POST))[0]+1),N=i1-i0+1,W=r.W,lo=new Float32Array(W).fill(Infinity),hi=new Float32Array(W).fill(-Infinity);
    for(let i=i0;i<=i1;i++)for(let k=0;k<W;k++){const v=r.D[i*W+k];if(v<lo[k])lo[k]=v;if(v>hi[k])hi[k]=v}
    const st=new Float32Array(W),q=new Uint16Array(N*W);for(let k=0;k<W;k++)st[k]=(hi[k]-lo[k])/65535||0;for(let i=0;i<N;i++)for(let k=0;k<W;k++)q[i*W+k]=st[k]?Math.round((r.D[(i+i0)*W+k]-lo[k])/st[k]):0;
    const t0=r.D[i0*W],t1=r.D[i1*W],in_=c=>c.t>=t0&&c.t<=t1;
    return{v:1,n:N,lay:r.lay||LAY,kinds:r.kinds,flys:r.flys,lo,st,q,a,b,cues:r.cues.filter(in_),bits:r.bits.filter(c=>c.t>t0-LAST&&c.t<=t1),moves:r.moves.filter(m=>m.t1>t0&&m.t0<t1).map(m=>({name:m.name,t0:m.t0,t1:m.t1,major:!!m.major,held:!!m.held,link:m.link||0,S:m.S,P:m.P,F:m.F,v:m.v})),...extra}}
  function unpack(c){const o=places(c.lay),W=o.W,D=new Float32Array(c.n*W);for(let i=0;i<c.n;i++)for(let k=0;k<W;k++)D[i*W+k]=c.lo[k]+c.q[i*W+k]*c.st[k];return{D,n:c.n,W,at:o.at,lay:c.lay,kinds:c.kinds,flys:c.flys,cues:c.cues||[],bits:c.bits||[],moves:c.moves||[]}}
  // ---- where they are kept: in this browser. If it will not keep anything, they last as long as the page is open
  const Store=(()=>{let db=null,mem=new Map(),kept=true;
    const open=()=>db||(db=new Promise((ok,no)=>{let q;try{q=indexedDB.open('dfr',1)}catch(e){no(e);return}q.onupgradeneeded=()=>{q.result.createObjectStore('clips',{keyPath:'id'})};q.onsuccess=()=>{const d=q.result;d.onversionchange=()=>{d.close();db=null};ok(d)};q.onerror=()=>no(q.error);q.onblocked=()=>no(new Error('blocked'))}).catch(e=>{kept=false;db=null;throw e}));
    const run=(mode,f)=>open().then(d=>new Promise((ok,no)=>{const x=d.transaction('clips',mode),q=f(x.objectStore('clips'));x.oncomplete=()=>ok(q&&q.result);x.onerror=x.onabort=()=>no(x.error||new Error('stopped'))}));
    return{get kept(){return kept},
      async all(){let a=[];try{a=await run('readonly',s=>s.getAll())}catch(e){kept=false}const have=new Set(a.map(c=>c.id));for(const c of mem.values())if(!have.has(c.id))a.push(c);return a.sort((p,q)=>q.made-p.made)},
      async put(c){try{await run('readwrite',s=>s.put(c));mem.delete(c.id);return true}catch(e){mem.set(c.id,c);return false}},
      async del(id){mem.delete(id);try{await run('readwrite',s=>s.delete(id))}catch(e){}}}})();
  return{HZ,LAY,start,take,cue,live,at,line,first,end,find,pack,unpack,Store,PRE,POST};
})();
