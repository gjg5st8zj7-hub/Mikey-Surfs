// The surfer's body. Takes the captured joints and works out where each of 35 bones of the modelled body goes;
// twist is spread along the limbs, palms roll toward what they are near, and the heel lifts off the ball of the foot.
const Body=(()=>{
  const NB=35,BQ=new Float32Array(NB*4),BT=new Float32Array(NB*4);let D=null;
  const rY=a=>[0,Math.sin(a/2),0,Math.cos(a/2)],rZ=a=>[0,0,Math.sin(a/2),Math.cos(a/2)],up=[0,1,0];
  const fr=(down,fwd)=>{const y=V.mul(down,-1);let x=V.sub(fwd,V.mul(y,V.dot(fwd,y)));x=V.norm(x);return Q.fromAxes(x,y,V.cross(x,y))};
  // the untwisted frame of a limb: the shortest swing from a direction in the middle of its reach
  const REF={A:sg=>V.norm([.5,-.35,.8*sg]),U:sg=>V.norm([.72,-.68,.22*sg])};
  const twist=(q)=>{let a=2*Math.atan2(q[1],q[3]);if(a>Math.PI)a-=2*Math.PI;if(a<-Math.PI)a+=2*Math.PI;return a};
  let R0={};
  function setup(d){D=d;D.o=d.bind.map(b=>b.slice(0,3));D.q=d.bind.map(b=>b.slice(3,7));R0={};
    [['L',-1,0],['R',1,1]].forEach(([s,sg,k])=>{const iA=7+8*k,iU=23+6*k;for(const[t,i]of[['A',iA],['U',iU]]){const q=D.q[i],a0=Q.rot(q,[0,-1,0]),c=REF[t](sg);R0[t+s]=Q.mul(Q.conj(Q.between(c,a0)),q)}
      R0['w'+s]=Q.mul(Q.conj(Q.mul(D.q[iA+2],rY(d.psi[k]))),D.q[iA+4]);const wi=Q.conj(D.q[iA+4]);
      for(const[t,j]of[['g',5],['h',6],['t',7]]){R0[t+s]=Q.mul(wi,D.q[iA+j]);R0['o'+t+s]=Q.rot(wi,V.sub(D.o[iA+j],D.o[iA+4]))}
      R0['oh2'+s]=Q.rot(Q.conj(D.q[iA+5]),V.sub(D.o[iA+6],D.o[iA+5]));R0['rh'+s]=Q.mul(Q.conj(D.q[iA+5]),D.q[iA+6]);
      const fx=Q.rot(D.q[iU+4],[1,0,0]),qs=D.q[iU+2];R0['x'+s]=Math.atan2(-V.dot(fx,Q.rot(qs,[0,0,1])),V.dot(fx,Q.rot(qs,[1,0,0])));
      R0['b'+s]=Q.rot(Q.conj(D.q[iU+4]),V.sub(D.o[iU+5],D.o[iU+4]));
      const c0=D.o[5+k];R0['c'+s]=V.sub(c0,[0,.29,0]);R0['cd'+s]=V.norm(V.sub(D.o[iA],c0))})}
  function put(i,p,q){const r=Q.mul(q,Q.conj(D.q[i])),t=V.sub(p,Q.rot(r,D.o[i]));BQ[i*4]=r[0];BQ[i*4+1]=r[1];BQ[i*4+2]=r[2];BQ[i*4+3]=r[3];BT[i*4]=t[0];BT[i*4+1]=t[1];BT[i*4+2]=t[2]}
  const YAW={L:.38,R:.12},DECK={L:.0,R:.012};
  function pose(J,F,o={}){
    put(0,J.hips,F.qp);put(1,J.J1,F.q1);put(2,J.J2,F.q2);put(3,J.NK,Q.slerp(F.q2,F.qn,.5));put(4,J.NK,F.qn);
    [['L',-1,0],['R',1,1]].forEach(([s,sg,k])=>{const iA=7+8*k,iU=23+6*k,S=J[s+'S'],E=J[s+'E'],W=J[s+'W'],qc=F.q2;
      const cp=V.add(J.J2,Q.rot(qc,R0['c'+s])),cd=V.norm(Q.rot(Q.conj(qc),V.sub(S,cp)));put(5+k,cp,Q.mul(qc,Q.between(R0['cd'+s],cd)));
      // arm
      const qa=F[s+'a'],qf=F[s+'f'],da=Q.rot(Q.conj(qc),Q.rot(qa,[0,-1,0])),qn=Q.mul(qc,Q.mul(Q.between(REF.A(sg),da),R0['A'+s])),ph=twist(Q.mul(Q.conj(qn),qa));
      put(iA,S,Q.mul(qn,rY(ph*.30)));put(iA+1,S,Q.mul(qn,rY(ph*.95)));put(iA+2,E,qf);
      // palm: about neutral, rolled toward the water or the rail
      const X=Q.rot(qf,[1,0,0]),Z=Q.rot(qf,[0,0,1]),b0=(o['psi'+s]??1.62)*sg,T=o['palm'+s]||[0,-1,0],dn=V.add(V.mul(X,-Math.sin(b0)),V.mul(Z,-Math.cos(b0))),psi=b0+1.3*V.dot(T,dn),q0=D.psi[k];
      put(iA+3,W,Q.mul(qf,rY(psi*.6)));const qw=Q.mul(Q.mul(Q.mul(qf,rY(psi)),rZ(o['wrist'+s]??-.10)),R0['w'+s]);put(iA+4,W,qw);
      const cl=(1-(o['open'+s]??.55)),g=V.add(W,Q.rot(qw,R0['og'+s])),qg=Q.mul(Q.mul(qw,R0['g'+s]),rZ(cl*1.0-.28));put(iA+5,g,qg);put(iA+6,V.add(g,Q.rot(qg,R0['oh2'+s])),Q.mul(Q.mul(qg,R0['rh'+s]),rZ(cl*1.25-.25)));
      put(iA+7,V.add(W,Q.rot(qw,R0['ot'+s])),Q.mul(Q.mul(qw,R0['t'+s]),rZ(cl*.5-.1)));
      // leg
      const H=J[s+'H'],K=J[s+'K'],lift=s==='R'?clamp(o.heel||0,0,.16):0,ub=Q.rot(F.bq,up),A=V.mad(J[s+'A'],ub,DECK[s]),kp=F[s+'k'],td=V.norm(V.sub(K,H)),sd=V.norm(V.sub(A,K)),qt=fr(td,kp),qk=fr(sd,kp),dl=Q.rot(Q.conj(F.qp),td),qm=Q.mul(F.qp,Q.mul(Q.between(REF.U(sg),dl),R0['U'+s])),pt=twist(Q.mul(Q.conj(qm),qt));
      put(iU,H,Q.mul(qm,rY(pt*.22)));put(iU+1,H,Q.mul(qm,rY(pt*.96)));put(iU+2,K,qk);
      const yw=YAW[s],toe=Q.rot(F.bq,[Math.sin(yw),0,Math.cos(yw)]);let x=Math.atan2(-V.dot(toe,Q.rot(qk,[0,0,1])),V.dot(toe,Q.rot(qk,[1,0,0])))-R0['x'+s];if(x>Math.PI)x-=2*Math.PI;if(x<-Math.PI)x+=2*Math.PI;put(iU+3,A,Q.mul(qk,rY(x*.55)));
      const b=R0['b'+s],r=Math.hypot(b[0],b[1]),al=Math.atan2(-b[1],b[0]),th=Math.asin(Math.min(1,(lift-b[1])/r))-al,q0f=Q.fromAxes(toe,ub,V.cross(toe,ub)),qft=Q.mul(q0f,rZ(-th));put(iU+4,A,qft);put(iU+5,V.add(A,Q.rot(qft,b)),q0f)})}
  // ---------------------------------------------------------------- the skin itself
  const HC=[.020,.765,0],NK=[-.015,.60,0],HL=[[-.10,-.108],[-.055,-.104],[-.030,-.060],[-.005,-.018],[.022,.012],[.045,.030],[.065,.050],[.090,.060],[.14,.062]];
  const line=x=>{if(x<=HL[0][0])return HL[0][1];for(let i=1;i<HL.length;i++)if(x<HL[i][0]){const a=HL[i-1],b=HL[i];return lerp(a[1],b[1],(x-a[0])/(b[0]-a[0]))}return HL[8][1]};
  function build(J){
    const raw=s=>{const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<a.length;i++)a[i]=b.charCodeAt(i);return a.buffer},n=J.n,pi=new Int16Array(raw(J.pos)),bo=new Uint8Array(raw(J.bone)),wt=new Uint8Array(raw(J.wt)),ed=new Int8Array(raw(J.edge)),ao=new Uint8Array(raw(J.ao)),pt=new Uint8Array(raw(J.part)),T=new Uint16Array(raw(J.tri)),X=new Float32Array(n*3);
    for(let i=0;i<n*3;i++)X[i]=pi[i]/30000;
    // normals and neighbours
    const N=new Float32Array(n*3),nb=Array.from({length:n},()=>[]),link=(a,b)=>{if(!nb[a].includes(b))nb[a].push(b)};
    for(let i=0;i<T.length;i+=3){const a=T[i],b=T[i+1],c=T[i+2],e=[X[b*3]-X[a*3],X[b*3+1]-X[a*3+1],X[b*3+2]-X[a*3+2]],f=[X[c*3]-X[a*3],X[c*3+1]-X[a*3+1],X[c*3+2]-X[a*3+2]],m=V.cross(e,f);for(const v of[a,b,c]){N[v*3]+=m[0];N[v*3+1]+=m[1];N[v*3+2]+=m[2]}link(a,b);link(b,a);link(b,c);link(c,b);link(c,a);link(a,c)}
    for(let i=0;i<n;i++){const l=Math.hypot(N[i*3],N[i*3+1],N[i*3+2])||1;N[i*3]/=l;N[i*3+1]/=l;N[i*3+2]/=l}
    const S0=new Uint32Array(n+1);for(let i=0;i<n;i++)S0[i+1]=S0[i]+nb[i].length;const S1=new Uint32Array(S0[n]);for(let i=0,k=0;i<n;i++)for(const v of nb[i])S1[k++]=v;
    // each bone's pull is smoothed over the skin once (direct delta mush), so joints bend round instead of folding flat
    const IT=18,lam=new Float32Array(n);for(let i=0;i<n;i++)lam[i]=pt[i]===2?.26:pt[i]===3?.34:pt[i]===1?.30:pt[i]===4?0:.48+.42*sstep(-.02,-.08,X[i*3+1])*sstep(-.24,-.16,X[i*3+1])*sstep(.12,.07,Math.abs(X[i*3+2]));
    const KI=8,bi=new Int16Array(n*KI).fill(-1),bw=new Float32Array(n*KI*4);let cur=new Float32Array(n*4),nxt=new Float32Array(n*4);const own=Array.from({length:NB},()=>[]);for(let i=0;i<n;i++)for(let k=0;k<4;k++)if(wt[i*4+k])own[bo[i*4+k]].push(i,wt[i*4+k]/255);
    const mark=new Int16Array(n);
    for(let b=0;b<NB;b++){cur.fill(0);nxt.fill(0);const act=[],O=own[b];for(let k=0;k<O.length;k+=2){const i=O[k],w=O[k+1];mark[i]=b+1;act.push(i);cur[i*4]=X[i*3]*w;cur[i*4+1]=X[i*3+1]*w;cur[i*4+2]=X[i*3+2]*w;cur[i*4+3]=w}
      for(let it=0;it<IT;it++){const m=act.length;for(let k=0;k<m;k++)for(let e=S0[act[k]];e<S0[act[k]+1];e++){const v=S1[e];if(mark[v]!==b+1){mark[v]=b+1;act.push(v)}}
        for(const i of act){let x=0,y=0,z=0,w=0;const a=S0[i],c=S0[i+1],l=c>a?lam[i]:0,q=l/(c-a||1);for(let e=a;e<c;e++){const v=S1[e]*4;x+=cur[v];y+=cur[v+1];z+=cur[v+2];w+=cur[v+3]}const j=i*4;nxt[j]=cur[j]*(1-l)+x*q;nxt[j+1]=cur[j+1]*(1-l)+y*q;nxt[j+2]=cur[j+2]*(1-l)+z*q;nxt[j+3]=cur[j+3]*(1-l)+w*q}
        const t=cur;cur=nxt;nxt=t}
      for(const i of act){const w=cur[i*4+3];if(w<.002)continue;let lo=0,lw=9;for(let k=0;k<KI;k++){const q=bi[i*KI+k]<0?-1:bw[(i*KI+k)*4+3];if(q<lw){lw=q;lo=k}}if(w>lw){const o=i*KI+lo;bi[o]=b;bw.set(cur.subarray(i*4,i*4+4),o*4)}}}
    const TW=1024,TH=Math.ceil(n/(TW/KI)),tex=new Float32Array(TW*TH*4).fill(-1),aD=new Float32Array(n*3);
    for(let i=0;i<n;i++){const L=[];let sw=0;for(let k=0;k<KI;k++)if(bi[i*KI+k]>=0){L.push(i*KI+k);sw+=bw[(i*KI+k)*4+3]}L.sort((a,b)=>bw[b*4+3]-bw[a*4+3]);let x=0,y=0,z=0;L.forEach((o,k)=>{const q=(i*KI+k)*4,s=1/sw;tex[q]=bw[o*4]*s;tex[q+1]=bw[o*4+1]*s;tex[q+2]=bw[o*4+2]*s;tex[q+3]=bi[o]*2+bw[o*4+3]*s;x+=tex[q];y+=tex[q+1];z+=tex[q+2]});aD[i*3]=X[i*3]-x;aD[i*3+1]=X[i*3+1]-y;aD[i*3+2]=X[i*3+2]-z}
    // where the suit creases: elbows, knees, hips, waist. s = distance along the limb from the joint, m = how much it creases here
    const aX=new Float32Array(n*4),aW=new Float32Array(n*4),o=J.bind,P=i=>o[i].slice(0,3),ax=(i,v)=>Q.rot(o[i].slice(3),v),JT=[];
    for(const k of[0,1]){const A=7+8*k,U=23+6*k;JT[k]={p:P(A+2),a:V.norm(V.add(ax(A,[0,-1,0]),ax(A+2,[0,-1,0]))),c:ax(A,[1,0,0]),s:.058,b:[A,A+1,A+2,A+3]};JT[2+k]={p:P(U+2),a:V.norm(V.add(ax(U,[0,-1,0]),ax(U+2,[0,-1,0]))),c:ax(U+2,[-1,0,0]),s:.075,b:[U,U+1,U+2,U+3]};JT[4+k]={p:V.mad(P(U),ax(U,[0,-1,0]),.02),a:ax(U,[0,-1,0]),c:ax(U,[1,0,0]),s:.075,b:[U,U+1,0]}}
    JT[6]={p:[0,.15,0],a:[0,-1,0],c:[1,0,0],s:.10,b:[0,1,2]};AX.length=0;JT.forEach(j=>AX.push(...j.a));
    for(let i=0;i<n;i++){const p=[X[i*3],X[i*3+1],X[i*3+2]],nn=[N[i*3],N[i*3+1],N[i*3+2]];aX[i*4]=ed[i]/2000;aX[i*4+1]=ao[i]/255;aX[i*4+2]=pt[i]===1?1:pt[i]===4?2:0;let pad=-.1;
      if(pt[i]===1)pad=(Math.abs(p[2])>.078&&p[1]-HC[1]<.025)?-.05:p[1]-HC[1]-line(p[0]-HC[0]);else for(const k of[0,1]){const U=23+6*k,K=P(U+2),d=V.sub(p,K),y=V.dot(d,ax(U+2,[0,-1,0])),x=V.dot(d,ax(U+2,[1,0,0])),z=V.dot(d,ax(U+2,[0,0,1]));if(p[2]*(k?1:-1)>0&&y>-.2&&y<.3&&x>-.02){const u=(y-.055)/.135,v=Math.atan2(z,x)/1.05;pad=Math.max(pad,(1-Math.pow(Math.pow(Math.abs(u),3)+Math.pow(Math.abs(v),3),1/3))*.07)}}
      aX[i*4+3]=pad;let bm=0,bj=0,bs=0,bk=0;for(let j=0;j<7;j++){const q=JT[j];let w=0;for(let k=0;k<4;k++)if(q.b.includes(bo[i*4+k]))w+=wt[i*4+k]/255;if(w<.3)continue;const d=V.sub(p,q.p),s=V.dot(d,q.a);if(Math.abs(s)>q.s*2.2)continue;if(j<4){const u=(s+(j<2?.004:-.010))/(j<2?.036:.052);bk=Math.max(bk,Math.exp(-u*u)*sstep(.15,.85,-V.dot(nn,q.c))*w*(j<2?.010:.021))}const m=Math.exp(-(s/q.s)*(s/q.s))*(.22+.78*sstep(-.2,.75,V.dot(nn,q.c)))*w;if(m>bm){bm=m;bj=j;bs=s}}aW[i*4]=bs;aW[i*4+1]=bm;aW[i*4+2]=bj;aW[i*4+3]=bk}
    // hair: arched blades, three points wide, along each lock
    const H=new Int16Array(raw(J.hair)),hw=new Uint8Array(raw(J.hw)),K=J.knots,M=J.locks,hP=new Float32Array(M*K*9),hN=new Float32Array(M*K*9),hT=new Float32Array(M*K*9),hU=new Float32Array(M*K*12),hI=[];
    for(let l=0;l<M;l++){const g=k=>[0,1,2].map(c=>H[(l*K+k)*3+c]/120000),w0=hw[l*2]/20000,ph=hw[l*2+1]/255;for(let k=0;k<K;k++){const t=k/(K-1),c=g(k),tn=V.norm(V.sub(g(Math.min(k+1,K-1)),g(Math.max(k-1,0)))),out=V.norm(V.sub(c,[-.012,-.010,0])),s=V.norm(V.cross(tn,out)),up=V.norm(V.cross(s,tn)),w=w0*(.75+.5*Math.sin(Math.PI*Math.min(1,t*1.15)))*Math.pow(1-Math.pow(t,2.4),.8)+.0005;
        for(let u=-1;u<2;u++){const q=(l*K+k)*3+u+1;hP.set(V.mad(V.mad(c,s,u*w),up,-.42*w*u*u),q*3);hN.set(V.norm(V.mad(up,s,u*.75)),q*3);hT.set(tn,q*3);hU.set([t,u,ph,w0],q*4)}if(k){const a=(l*K+k-1)*3;hI.push(a,a+1,a+3,a+1,a+4,a+3,a+1,a+2,a+4,a+2,a+5,a+4)}}}
    return{n,aR:X,aD,aN:N,aX,aW,I:T,tex,TW,TH,hP,hN,hT,hU,hI:new Uint32Array(hI)}}
  const AX=[],BEND=new Float32Array(7);
  function load(J){setup(J);G=build(J)}
  let G=null;
  // how far each joint is folded, for the creases
  function bends(J,F){const u=(a,b)=>V.norm(V.sub(b,a));let i=0;for(const s of['L','R']){const ua=u(J[s+'S'],J[s+'E']),fa=u(J[s+'E'],J[s+'W']),th=u(J[s+'H'],J[s+'K']),sk=u(J[s+'K'],J[s+'A']),pd=Q.rot(F.qp,[0,-1,0]);BEND[i]=clamp((Math.acos(clamp(V.dot(ua,fa),-1,1))-.35)/1.5,0,1);BEND[2+i]=clamp((Math.acos(clamp(V.dot(th,sk),-1,1))-.3)/1.6,0,1);BEND[4+i]=clamp((Math.acos(clamp(V.dot(pd,th),-1,1))-.35)/1.5,0,1);i++}BEND[6]=clamp((Math.acos(clamp(V.dot(Q.rot(F.qp,up),Q.rot(F.q2,up)),-1,1))-.12)/.9,0,1)}
  // hair trails the head on a loose spring and hangs toward the ground whichever way up he is
  const hs={t:-9,h:null,v:[0,0,0],L:[0,0,0],D:[0,0,0]};
  function hair(H,t){let dt=t-hs.t;hs.t=t;if(!hs.h||dt<-.0001||dt>.12||V.dist(H,hs.h)>1.2){hs.h=H;hs.v=[0,0,0];hs.L=[0,0,0];hs.D=[0,0,0];return}if(dt<1e-5)return;
    const v=V.mul(V.sub(H,hs.h),1/dt),a=V.mul(V.sub(v,hs.v),1/dt);hs.h=H;hs.v=v;const n=Math.max(1,Math.ceil(dt/.004)),h=dt/n,al=Math.min(1,160/(V.len(a)+1e-6));for(let i=0;i<n;i++){for(let c=0;c<3;c++){const f=-230*(hs.L[c]+v[c]*.0021)-13*hs.D[c]-a[c]*al*.55;hs.D[c]+=f*h;hs.L[c]+=hs.D[c]*h}}}
  // wet hair is heavy: it swings freely sideways and down but only lifts a little
  const swing=()=>{const l=V.len(hs.L),v=V.mul(hs.L,.046/(l+.046));if(v[1]>0)v[1]*=.38;return v};
  // ---------------------------------------------------------------- drawing him
  const QR=`vec3 qr(vec4 q,vec3 v){vec3 t=2.*cross(q.xyz,v);return v+q.w*t+cross(q.xyz,t);}`;
  // his own arms, legs and board standing between a point on him and the light
  const SELF=`float self(vec3 p,vec3 d,float k){float s=1.;int n=int(uNCap);for(int i=0;i<14;i++){if(i>=n)break;s=min(s,capShade(p,d,vec4(uCA[i].xyz,uCA[i].w*.52),uCB[i],k));}return s;}`;
  const skinVS=()=>Water.COMMON+QR+`uniform mat4 uVP;uniform highp sampler2D uW;uniform vec4 uBQ[${NB}],uBT[${NB}];uniform vec3 uBO,uAX[7];uniform float uBend[7];in vec3 aR,aD,aN;in vec4 aW,aX;out vec3 vP,vN,vR,vA,vW;out vec4 vX;
void main(){int id=gl_VertexID;ivec2 b=ivec2((id&127)<<3,id>>7);vec3 p=vec3(0.);vec4 q0=vec4(0.),r=vec4(0.);
 for(int i=0;i<8;i++){vec4 m=texelFetch(uW,b+ivec2(i,0),0);if(m.w<0.)break;int k=int(m.w*.5+1e-4);float w=m.w-2.*float(k);vec4 q=uBQ[k];p+=qr(q,m.xyz)+uBT[k].xyz*w;if(i==0)q0=q;r+=q*(dot(q,q0)<0.?-w:w);}
 r=normalize(r);p+=qr(r,aD)+uBO;int j=int(aW.z+.5);vN=qr(r,aN);if(j<4)p+=vN*aW.w*uBend[j];vP=p;vR=aR;vX=aX;vA=qr(r,uAX[j]);vW=vec3(aW.x,aW.y*uBend[j],aW.z);gl_Position=uVP*vec4(p,1.);}`;
  const skinFS=()=>Water.COMMON+Water.CAPS+SELF+Water.OVER+`in vec3 vP,vN,vR,vA,vW;in vec4 vX;out vec4 o;
void main(){vec3 n=normalize(vN),V=normalize(uCam-vP);if(!gl_FrontFacing){o=vec4(over(grade(uDeep*.05),vP),1.);return;}
 float e=vX.x,aw=max(fwidth(e),2e-4),suit=smoothstep(-aw,aw,e),head=vX.z>1.5?0.:clamp(vX.z,0.,1.),eye=step(1.5,vX.z),gl=1.,ao=vX.y;vec3 h=vR-vec3(${HC.map(v=>v.toFixed(4)).join(',')});float az=abs(h.z);
 // skin: tanned, redder over nose, cheeks and knuckles
 float mt=texture(uN,vR.xy*2.1+vR.z*1.7).r-.5,mf=texture(uN,vR.zy*7.+vR.x*5.).b-.5;vec3 skin=vec3(.385,.205,.122)*(1.+mt*.35+mf*.16);
 if(head>.01){
  float ck=exp(-sq((az-.040)/.022)-sq((h.y+.050)/.020))+exp(-sq(az/.013)-sq((h.y+.048)/.016));skin=mix(skin,skin*vec3(1.08,.90,.86),ck*.55*head);
  // stubble: sideburn, jaw, chin, lip, thinning down the neck
  float cl=-.074+max(az-.026,0.)*1.05,bd=smoothstep(cl+.010,cl-.010,h.y)*smoothstep(-.020,.015,h.x+az*.35)*smoothstep(-.165,-.118,h.y),mo=smoothstep(.034,.022,az)*smoothstep(-.061,-.067,h.y);bd=max(bd,mo*step(.06,h.x));
  float lp=1.-smoothstep(.75,1.15,length(vec2(az/.026,(h.y+.0835)/.0075)));bd*=1.-lp;float gr=texture(uN,vec2(h.z*31.+h.x*23.,h.y*37.)).b;skin*=mix(vec3(1.),vec3(.40,.37,.38),clamp(bd*(.86+(gr-.5)*1.1),0.,1.)*head);skin=mix(skin,vec3(.235,.090,.068),lp*.62*step(.06,h.x)*head);
  // brows and lids
  float bw=1.-smoothstep(.5,1.35,length(vec2((az-.034)/.021,(h.y-.0125+.18*(az-.030))/.0055)));skin*=1.-.68*bw*step(.05,h.x)*head;float ld=1.-smoothstep(.4,1.4,length(vec2((az-.030)/.018,(h.y+.012)/.011)));skin*=1.-.30*ld*step(.05,h.x)*head;
  float sc=smoothstep(-.004,.006,vX.w)*head;skin=mix(skin,vec3(.020,.013,.009),sc);gl=mix(1.,.3,sc);}
 if(eye>.5){vec3 d=normalize(vR-vec3(.111,.752,sign(vR.z)*.030));skin=mix(vec3(.42,.38,.35),vec3(.045,.028,.018),smoothstep(.80,.86,d.x));ao*=.8;}
 skin*=mix(1.,.45,smoothstep(-.016,-.001,e)*(1.-suit));
 // suit: plain black neoprene, smooth all over, with soft creases where he folds
 float px=fwidth(vW.x),fd=smoothstep(.45,.18,px/.034)*suit,wv=vW.y*fd,ph=vW.x/.034*6.2832+(texture(uN,vR.zy*1.9+vW.z*.23).r-.5)*9.;if(wv>.01){n=normalize(n-normalize(vA)*cos(ph)*wv*.20);}
 float ft=texture(uN,vR.yz*3.1+vR.x*2.3).r-.5,fb=texture(uN,vR.xy*9.+vR.z*7.).b-.5,pad=smoothstep(-.002,.002,vX.w)*(1.-head)*suit;
 vec3 base=mix(vec3(.0070,.0072,.0086),vec3(.0082,.0085,.0098),pad);base*=1.-.12*wv*(.5+.5*sin(ph));float tp=smoothstep(.0045,.0060,e)*smoothstep(.0105,.0090,e);base=mix(base,vec3(.022,.023,.026),tp*.5);
 base=mix(skin,base,suit);
 float sh=self(vP+n*.030,uSun,7.),oc=self(vP+n*.022,n,1.5);ao*=mix(.42,1.,oc);
 float up=n.y*.5+.5,nl=dot(n,uSun);vec3 amb=mix(mix(uFace,uSea,.35)*.48,mix(uSkyLow,uSkyTop,.5)*.98,smoothstep(.08,1.,up))+uSkyLow*.22*max(n.z,0.),wr=clamp((nl+vec3(.24,.12,.08))/(1.+vec3(.24,.12,.08)),0.,1.);
 vec3 c=base*(amb*ao+uSunC*mix(wr,vec3(max(nl,0.)),suit)*mix(.10,1.,sh)*.92);
 float nv=clamp(dot(n,V),0.,1.);vec3 R=reflect(-V,n),H=normalize(uSun+V);float nh=max(dot(n,H),0.),fr=pow(1.-nv,5.),wet=.75+ft*.9+fb*.5;vec3 env=mix(mix(uFace,uSea,.4)*.55,skyc(max(R.y,0.)),smoothstep(-.35,.45,R.y))*mix(.35,1.,ao);
 // suit: one broad wet sheen that follows his shape, no grain, no beads, no sparkle. skin: just the water
 vec3 su=uSunC*sh*(pow(nh,7.)*.018+pow(nh,20.)*.085)+env*(.0060+fr*.20+pow(1.-nv,2.5)*.026);
 vec3 sn=uSunC*sh*(pow(nh,26.)*.050+pow(nh,150.)*.30*max(wet,0.))+env*(.020+fr*.34);
 c+=mix(sn*gl,su,suit);if(eye>.5)c+=uSunC*sh*pow(nh,300.)*.8;
 o=vec4(over(grade(c),vP),1.);}`;
  const hairVS=()=>Water.COMMON+QR+`uniform mat4 uVP;uniform vec4 uHQ;uniform vec3 uHC,uSw,uDr;in vec3 aP,aN,aT;in vec4 aU;out vec3 vP,vN,vT;out vec4 vU;
void main(){float t=aU.x;vec3 d=(qr(vec4(-uHQ.xyz,uHQ.w),uSw)*(.55+.9*aU.z)+uDr*(.6+.8*fract(aU.z*7.3)))*t*(.35+.65*t),l=aP+d,c=vec3(-.004,.002,0.),r=vec3(.108,.106,.082),e=(l-c)/r;float m=length(e);if(m<1.&&t>.1)l=c+e/max(m,.2)*r;
 vP=uHC+qr(uHQ,l);vN=qr(uHQ,aN);vT=qr(uHQ,normalize(aT+d*t*4.));vU=aU;gl_Position=uVP*vec4(vP,1.);}`;
  const hairFS=()=>Water.COMMON+Water.CAPS+SELF+Water.OVER+`in vec3 vP,vN,vT;in vec4 vU;out vec4 o;uniform float uA2C;
void main(){float t=vU.x,ph=vU.z;vec3 V=normalize(uCam-vP),n=normalize(vN),T=normalize(vT);if(dot(n,V)<0.)n=-n;
 float s1=texture(uN,vec2(vU.y*.21+ph*7.3,t*.10+ph*3.1)).b,s2=texture(uN,vec2(vU.y*.55+ph*5.1,t*.16+ph*1.7)).b,cut=smoothstep(.0,.30,s2+(1.-abs(vU.y))*.35-(t-.42)*1.05);if(uA2C<.5?cut<.5:cut<.02)discard;
 vec3 base=mix(vec3(.0062,.0041,.0029),vec3(.0215,.0130,.0080),smoothstep(.15,1.,t)*(.30+.80*fract(ph*3.7)))*(.45+1.1*s1);float ao=mix(.30,1.,smoothstep(0.,.55,t))*mix(.55,1.,self(vP+n*.02+vec3(0.,.02,0.),vec3(0.,1.,0.),2.));
 float sh=self(vP+n*.03,uSun,6.),tl=dot(T,uSun),sl=sqrt(max(1.-tl*tl,0.));vec3 H=normalize(uSun+V),H2=normalize(vec3(uSun.x*.3,1.,.25)+V);float th=dot(normalize(T+n*(s1-.5)*.5),H),t2=dot(normalize(T+n*(s2-.5)*.4),H2),sp=sqrt(max(1.-th*th,0.)),sq2=sqrt(max(1.-t2*t2,0.));
 vec3 amb=mix(mix(uFace,uSea,.35)*.45,mix(uSkyLow,uSkyTop,.5),smoothstep(-.4,1.,n.y));vec3 c=base*(amb*ao+uSunC*sh*(sl*.45+max(dot(n,uSun),0.)*.5)*ao);
 c+=uSunC*sh*ao*(pow(sp,120.)*.15*s1+pow(sp,18.)*base*.9)*step(0.,dot(n,uSun)+.4)+mix(uSkyLow,uSkyTop,.4)*ao*pow(sq2,60.)*.021*(.4+1.2*s2)*max(n.y+.35,0.);
 // light coming through the thin ends
 c+=uSunC*sh*base*pow(max(dot(-V,uSun),0.),3.)*t*1.6;
 o=vec4(over(grade(c),vP),uA2C<.5?1.:cut);}`;
  // where each sole presses on the deck, heel to ball, for the shadow under it
  const FA=new Float32Array(6),FB=new Float32Array(6);
  function feet(J,F){const u=Q.rot(F.bq,up);let i=0;for(const s of['L','R']){const y=YAW[s],t=Q.rot(F.bq,[Math.sin(y),0,Math.cos(y)]),b=V.mad(J[s+'A'],u,-.066);FA.set(V.mad(b,t,-.035),i);FB.set(V.mad(b,t,.150),i);i+=3}return{uFA:FA,uFB:FB}}
  let gl,Ps,Ph,Ms,Mh,Tx;
  function init(g){gl=g;Ps=GL.prog(skinVS(),skinFS(),'surfer');Ph=GL.prog(hairVS(),hairFS(),'hair');const f=(n,d)=>({n,data:d});
    Ms=GL.mesh(Ps,{aR:f(3,G.aR),aD:f(3,G.aD),aN:f(3,G.aN),aX:f(4,G.aX),aW:f(4,G.aW)},G.I);Mh=GL.mesh(Ph,{aP:f(3,G.hP),aN:f(3,G.hN),aT:f(3,G.hT),aU:f(4,G.hU)},G.hI);
    Tx=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,Tx);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,G.TW,G.TH,0,gl.RGBA,gl.FLOAT,G.tex);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v)}
  function draw(base,cu,r,time,ms){
    const{J,F}=r;pose(J,F,r.o||{});bends(J,F);const O=J.hips,hc=V.add(J.NK,Q.rot(F.qn,V.sub(HC,NK)));hair(hc,time);
    GL.bind(13,Tx);Ps.use({...base,...cu,uW:13,uBQ:BQ,uBT:rel(O),uBO:O,uAX:AXF,uBend:BEND});gl.bindVertexArray(Ms.vao);gl.drawElements(gl.TRIANGLES,Ms.count,Ms.type,0);
    const g=Q.rot(Q.conj(F.qn),[0,-1,0]),d=[g[0]*.020,(g[1]+1)*.020,g[2]*.020];if(ms)gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);Ph.use({...base,...cu,uHQ:F.qn,uHC:hc,uSw:swing(),uDr:d,uA2C:ms?1:0});gl.bindVertexArray(Mh.vao);gl.drawElements(gl.TRIANGLES,Mh.count,Mh.type,0);gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE)}
  // bone offsets measured from his hips, so nothing shakes far down the beach
  const RT=new Float32Array(NB*4),AXF=new Float32Array(21);
  function rel(O){for(let i=0;i<NB;i++){const o=i*4;for(let c=0;c<3;c++)RT[o+c]=BT[o+c]-O[c]}AXF.set(AX);return RT}
  return{NB,BQ,BT,BEND,AX,HC,NK,load,init,draw,feet,setup,pose,bends,hair,swing,get mesh(){return G},get ready(){return!!G}};
})();
