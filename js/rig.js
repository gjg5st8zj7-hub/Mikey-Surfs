// The surfer. Poses are flat lists of 44 numbers captured from footage, all relative to the board so they work on any part of the wave:
// 0-2 hips (board space) | 3-6 board rotation in the clip | 7 hips | 11 lower back | 15 chest | 19 head | 23 front upper arm | 27 back upper arm (quaternions, parent-relative)
// 31,32 elbow bend front/back | 33,34 knee direction front/back | 35,36 knee lift | 37 back heel lift | 38-43 shoulder shrug offsets
const Rig=(()=>{
  const B={hip:.095,sp0:.09,sp1:.20,neck:.31,shy:.235,shw:.18,ua:.305,fa:.262,hand:.185,th:.44,sk:.44}, QI=[7,11,15,19,23,27], N=44;
  const STANCE=[.15,-.05,-.585,-.01];
  function lerpPose(a,b,w,o){o=o||new Float64Array(N);for(let i=0;i<3;i++)o[i]=a[i]+(b[i]-a[i])*w;for(const k of [3,...QI]){const q=Q.slerp([a[k],a[k+1],a[k+2],a[k+3]],[b[k],b[k+1],b[k+2],b[k+3]],w);o[k]=q[0];o[k+1]=q[1];o[k+2]=q[2];o[k+3]=q[3]}for(let i=31;i<N;i++)o[i]=a[i]+(b[i]-a[i])*w;return o}
  const q4=(p,k)=>[p[k],p[k+1],p[k+2],p[k+3]], setQ=(p,k,q)=>{p[k]=q[0];p[k+1]=q[1];p[k+2]=q[2];p[k+3]=q[3]};
  // Catmull-Rom upsample so 30 fps capture stays smooth in slow motion
  function smooth(clip,k=4){const X=clip.x,n=X.length,x=[],t=[],phi=[],roll=[];for(let i=1;i<n;i++)for(const c of [3,...QI]){let d=0;for(let j=0;j<4;j++)d+=X[i][c+j]*X[i-1][c+j];if(d<0)for(let j=0;j<4;j++)X[i][c+j]*=-1}
    const cr=(a,b,c,d,u)=>.5*((2*b)+(-a+c)*u+(2*a-5*b+4*c-d)*u*u+(-a+3*b-3*c+d)*u*u*u);
    for(let i=0;i<n-1;i++){const a=Math.max(0,i-1),d=Math.min(n-1,i+2);for(let s=0;s<k;s++){const u=s/k,o=new Float64Array(N);for(let j=0;j<N;j++)o[j]=cr(X[a][j],X[i][j],X[i+1][j],X[d][j],u);for(const c of [3,...QI])setQ(o,c,Q.norm(q4(o,c)));x.push(o);t.push(lerp(clip.t[i],clip.t[i+1],u));phi.push(cr(clip.phi[a],clip.phi[i],clip.phi[i+1],clip.phi[d],u));roll.push(cr(clip.roll[a],clip.roll[i],clip.roll[i+1],clip.roll[d],u))}}
    x.push(Float64Array.from(X[n-1]));t.push(clip.t[n-1]);phi.push(clip.phi[n-1]);roll.push(clip.roll[n-1]);return{name:clip.name,t0:clip.t0,x,t,phi,roll,dur:t[t.length-1]}}
  function at(c,time){const T=c.t;time=clamp(time,0,c.dur);let lo=0,hi=T.length-1;while(hi-lo>1){const m=(lo+hi)>>1;T[m]<=time?lo=m:hi=m}const u=(time-T[lo])/(T[hi]-T[lo]||1);return{pose:lerpPose(c.x[lo],c.x[hi],u),phi:lerp(c.phi[lo],c.phi[hi],u),roll:lerp(c.roll[lo],c.roll[hi],u)}}

  // forward kinematics: board transform + pose -> joints and bone frames in world space
  function solve(bp,bq,P,opt={}){
    const J={},W=v=>V.add(bp,Q.rot(bq,v)),hips=W([P[0],P[1],P[2]]),qp=Q.mul(bq,q4(P,7)),q1=Q.mul(qp,q4(P,11)),q2=Q.mul(q1,q4(P,15)),qn=Q.mul(q2,q4(P,19));
    J.hips=hips;J.LH=V.add(hips,Q.rot(qp,[0,0,-B.hip]));J.RH=V.add(hips,Q.rot(qp,[0,0,B.hip]));J.J1=V.add(hips,Q.rot(qp,[0,B.sp0,0]));J.J2=V.add(J.J1,Q.rot(q1,[0,B.sp1,0]));J.NK=V.add(J.J2,Q.rot(q2,[-.015,B.neck,0]));J.HD=V.add(J.NK,Q.rot(qn,[.035,.165,0]));
    const F={qp,q1,q2,qn,bq,bp};
    for(const[s,sg,k,e,c]of[['L',-1,23,31,38],['R',1,27,32,41]]){
      J[s+'S']=V.add(J.J2,Q.rot(q2,[P[c],B.shy+P[c+1],sg*B.shw+P[c+2]]));const qa=Q.mul(q2,q4(P,k));F[s+'a']=qa;J[s+'E']=V.add(J[s+'S'],Q.rot(qa,[0,-B.ua,0]));const qf=Q.mul(qa,Q.axis([0,0,1],P[e]));F[s+'f']=qf;J[s+'W']=V.add(J[s+'E'],Q.rot(qf,[0,-B.fa,0]))}
    const st=opt.stance||STANCE;J.LA=W([st[0],.10,st[1]]);J.RA=W([st[2]+P[37]*.5,.10+P[37],st[3]]);
    for(const[s,i]of[['L',0],['R',1]]){const kf=P[33+i],kg=P[35+i],pole=Q.rot(bq,[Math.cos(kf)*Math.cos(kg),Math.sin(kg),Math.sin(kf)*Math.cos(kg)]);leg(J,F,s,pole)}
    return{J,F}}
  function leg(J,F,s,pole){const H=J[s+'H'],A=J[s+'A'];let d=V.sub(A,H),L=V.len(d);const u=V.mul(d,1/(L||1)),Lm=(B.th+B.sk)*.998;if(L>Lm)L=Lm;const a=L/2,h=Math.sqrt(Math.max(1e-6,B.th*B.th-a*a));let k=V.sub(pole,V.mul(u,V.dot(pole,u)));k=V.norm(k);J[s+'K']=V.add(V.mad(H,u,a),V.mul(k,h));F[s+'k']=k}
  // pull the hand toward a world point, keeping the elbow on its own side. mem: which side that was a moment ago. A nearly straight arm hardly says, so it only swings over as fast as an elbow can
  function armIK(J,F,s,target,w,mem,dt){
    if(w<=0)return;const S=J[s+'S'],E=J[s+'E'],W0=J[s+'W'],T=V.lerp(W0,target,w);let d=V.sub(T,S),L=V.len(d);const mx=(B.ua+B.fa)*.995;if(L>mx){d=V.mul(d,mx/L);L=mx}L=Math.max(L,.12);const u=V.norm(d),a=(B.ua*B.ua-B.fa*B.fa+L*L)/(2*L),h=Math.sqrt(Math.max(1e-6,B.ua*B.ua-a*a));let k=V.sub(E,S);k=V.sub(k,V.mul(u,V.dot(k,u)));const bend=V.len(k);k=V.norm(k);const k0=k;if(mem){const o=mem[s];if(o){let p=V.sub(o,V.mul(u,V.dot(o,u)));if(V.len(p)>.2){p=V.norm(p);k=V.norm(V.lerp(p,k,clamp(bend/.07,.12,1)*(1-Math.exp(-16*dt))))}}mem[s]=k;k=V.norm(V.lerp(k0,k,sstep(.02,.28,w)))}
    const E2=V.add(V.mad(S,u,a),V.mul(k,h)),W2=V.mad(S,u,L);F[s+'a']=Q.mul(Q.between(V.norm(V.sub(E,S)),V.norm(V.sub(E2,S))),F[s+'a']);F[s+'f']=Q.mul(Q.between(V.norm(V.sub(W0,E)),V.norm(V.sub(W2,E2))),F[s+'f']);J[s+'E']=E2;J[s+'W']=W2}

  // body volume: rounded cones laid over the bones, filled into flat uniform arrays (a.xyz,ra)(b.xyz,rb)
  const NP=52,PA=new Float32Array(NP*4),PB=new Float32Array(NP*4),PS=new Float32Array(NP*3);
  function volume(J,F,o={}){
    let i=0;const put=(a,ra,b,rb,side)=>{PA.set([a[0],a[1],a[2],ra],i*4);PB.set([b[0],b[1],b[2],rb],i*4);PS.set(side,i*3);i++};
    const at=(o,q,v)=>V.add(o,Q.rot(q,v)),X=q=>Q.rot(q,[1,0,0]),Zp=Q.rot(F.qp,[0,0,1]),Xp=X(F.qp),X1=X(F.q1),X2=X(F.q2),Xn=X(F.qn);
    put(at(J.hips,F.qp,[.004,.005,-.074]),.100,at(J.hips,F.qp,[.004,.005,.074]),.100,Xp);                       //0 pelvis
    put(at(J.hips,F.qp,[-.052,-.035,-.068]),.088,at(J.hips,F.qp,[-.040,-.075,-.080]),.078,Xp);                 //1 seat
    put(at(J.hips,F.qp,[-.052,-.035,.068]),.088,at(J.hips,F.qp,[-.040,-.075,.080]),.078,Xp);                  //2
    put(at(J.J1,F.q1,[.002,-.02,-.042]),.102,at(J.J2,F.q2,[.004,.02,-.050]),.108,X1);                          //3 waist
    put(at(J.J1,F.q1,[.002,-.02,.042]),.102,at(J.J2,F.q2,[.004,.02,.050]),.108,X1);                           //4
    put(at(J.J2,F.q2,[.006,.055,-.070]),.112,at(J.J2,F.q2,[.0,.190,-.080]),.106,X2);                           //5 ribs
    put(at(J.J2,F.q2,[.006,.055,.070]),.112,at(J.J2,F.q2,[.0,.190,.080]),.106,X2);                            //6
    put(at(J.J2,F.q2,[-.012,.225,-.055]),.088,V.lerp(J.LS,at(J.J2,F.q2,[-.012,.225,-.055]),.12),.066,X2);       //7 shoulder girdle
    put(at(J.J2,F.q2,[-.012,.225,.055]),.088,V.lerp(J.RS,at(J.J2,F.q2,[-.012,.225,.055]),.12),.066,X2);        //8
    put(at(J.J2,F.q2,[-.022,.245,0]),.078,at(J.NK,F.q2,[-.004,.012,0]),.058,X2);                              //9 traps
    for(const s of['L','R']){const Xa=X(F[s+'a']),Xf=X(F[s+'f']);
      put(J[s+'S'],.064,J[s+'E'],.042,Xa);put(at(J[s+'S'],F[s+'a'],[.014,-.10,0]),.048,at(J[s+'S'],F[s+'a'],[.012,-.18,0]),.045,Xa);
      put(J[s+'E'],.043,J[s+'W'],.0275,Xf);put(at(J[s+'E'],F[s+'f'],[.004,-.045,0]),.046,at(J[s+'E'],F[s+'f'],[0,-.12,0]),.039,Xf)}      //10-13, 14-17
    for(const[s,yaw,sg]of[['L',.38,-1],['R',.12,1]]){const K=J[s+'K'],H=J[s+'H'],A=J[s+'A'],k=F[s+'k'],td=V.norm(V.sub(K,H)),sd=V.norm(V.sub(A,K));let ks=V.sub(k,V.mul(sd,V.dot(k,sd)));ks=V.len(ks)>1e-4?V.norm(ks):k;let kt=V.norm(V.sub(k,V.mul(td,V.dot(k,td))));
      put(V.mad(H,td,.01),.092,K,.056,kt);put(V.mad(V.mad(H,td,.13),kt,.022),.078,V.mad(V.mad(H,td,.27),kt,.016),.064,kt);
      put(K,.055,A,.036,ks);put(V.mad(V.mad(K,sd,.075),ks,-.020),.053,V.mad(V.mad(K,sd,.20),ks,-.014),.043,ks);
      const lift=s==='R'?clamp((o.heel||0),0,.12):0,toe=Q.rot(F.bq,[Math.sin(yaw),0,Math.cos(yaw)]),up=Q.rot(F.bq,[0,1,0]),sdv=V.cross(toe,up),heel=V.mad(V.mad(A,toe,-.045),up,-.040),ball=V.mad(V.mad(A,toe,.125),up,-.052-lift);
      put(V.mad(heel,sdv,.004),.034,V.mad(ball,sdv,.022),.026,up);put(V.mad(heel,sdv,-.004),.034,V.mad(V.mad(ball,sdv,-.020),toe,-.012),.025,up)}            //18-23, 24-29
    const h=v=>at(J.HD,F.qn,v);
    put(h([.004,.030,0]),.092,h([-.026,.022,0]),.089,Xn);put(h([.040,-.012,0]),.066,h([.050,-.070,0]),.042,Xn);put(at(J.NK,F.q2,[-.002,-.01,0]),.060,h([-.014,-.045,0]),.056,Xn);put(h([.090,.008,0]),.014,h([.104,-.018,0]),.015,Xn); //30 skull 31 jaw 32 neck 33 nose
    put(h([-.016,.068,0]),.087,h([-.050,.024,0]),.0915,Xn);                                                       //34 hair mass
    for(const s of['L','R']){const q=F[s+'f'],w=J[s+'W'],sg=s==='L'?1:-1,open=o['open'+s]??.55,cl=(1-open)*.95,wq=Q.mul(q,Q.axis([0,0,1],o['wrist'+s]??-.12)),a=v=>at(w,wq,v); // hand frame: -Y out along the fingers, X palm side, Z across
      put(a([0,-.006,0]),.0245,a([.002,-.082,.020]),.0185,X(q));put(a([0,-.010,0]),.0240,a([.002,-.078,-.020]),.0185,X(q));
      for(let f=0;f<4;f++){const z=(f-1.5)*.0175*(1+open*.35),sp=(f-1.5)*.055*open,L=[.072,.082,.078,.064][s==='L'?f:3-f],b=[.004,-.088+Math.abs(f-1.5)*.004,z],e=[.004+Math.sin(cl)*L,-.088-Math.cos(cl)*L,z+Math.sin(sp)*L*1.6];put(a(b),.0098,a(e),.0078,X(q))}
      put(a([.008,-.026,sg*.022]),.0125,a([.030-.012*open,-.070,sg*(.040+.022*open)]),.0092,X(q))}   //35-41, 42-48
    put(at(J.hips,F.qp,[-.01,-.10,0]),.10,J.J1,.11,Xp);put(J.J1,.11,at(J.J2,F.q2,[0,.05,0]),.12,X1);put(at(J.J2,F.q2,[0,.05,0]),.12,at(J.NK,F.q2,[0,0,0]),.055,X2);          //49-51 centreline for the skin
    J.LT=V.lerp(J.LW,[PB[37*4],PB[37*4+1],PB[37*4+2]],1);J.RT=V.lerp(J.RW,[PB[44*4],PB[44*4+1],PB[44*4+2]],1);
    return i}
  // inertial blending: when the target motion switches, carry the difference (and its speed) and let it die away
  const D=34;
  function diff(a,b,o){o=o||new Float64Array(D);for(let i=0;i<3;i++)o[i]=a[i]-b[i];let j=3;for(const k of QI){const v=Q.toVec(Q.mul(Q.conj(q4(b,k)),q4(a,k)));o[j++]=v[0];o[j++]=v[1];o[j++]=v[2]}for(let i=31;i<N;i++)o[j++]=a[i]-b[i];return o}
  function apply(b,d,o){o=o||new Float64Array(N);for(let i=0;i<7;i++)o[i]=b[i];for(let i=0;i<3;i++)o[i]=b[i]+d[i];let j=3;for(const k of QI){setQ(o,k,Q.norm(Q.mul(q4(b,k),Q.fromVec([d[j],d[j+1],d[j+2]]))));j+=3}for(let i=31;i<N;i++)o[i]=b[i]+d[j++];return o}
  return{B,N,D,QI,STANCE,NP,PA,PB,PS,lerpPose,smooth,at,solve,armIK,leg,volume,diff,apply,q4,setQ};
})();
