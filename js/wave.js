// The wave. Cross-sections are drawn as control points at a few stages of breaking, then blended along the peel.
// s = metres from the curl (negative = open face ahead, positive = already broken). f = 0 trough .. 1 lip.
const Wave=(()=>{
  const H=2.7;
  // each stage: 14 points (z toward the beach, y up) from the flats, through trough and face, over the lip and down the back
  const S=[
  //  s     flat        flat      pre-trough   trough       low face     mid face      upper        under lip    lip tip      lip top      crest        back         back        far
  [-48,[[16,0],[9,.00],[5.4,0.014],[3.4,0.056],[1.3,0.266],[-.6,0.560],[-2.3,0.826],[-3.6,0.994],[-4.5,1.064],[-5.4,1.078],[-6.4,1.050],[-10,0.714],[-17,0.196],[-28,0]]],
  [-30,[[16,0],[9,-0.008],[4.6,-0.008],[2.7,0.031],[.9,0.312],[-.7,0.764],[-1.9,1.209],[-2.7,1.498],[-3.3,1.607],[-4.0,1.630],[-4.9,1.576],[-8.6,0.975],[-16,0.234],[-28,0]]],
  [-16,[[16,0],[9,-0.018],[4.0,-0.044],[2.0,-0.026],[.55,0.315],[-.65,0.927],[-1.42,1.575],[-1.92,1.977],[-2.25,2.135],[-2.75,2.179],[-3.6,2.117],[-7.2,1.242],[-15,0.280],[-28,0]]],
  [-8, [[16,0],[9,-0.019],[3.6,-0.077],[1.65,-0.067],[.35,0.307],[-.68,1.018],[-1.25,1.786],[-1.50,2.285],[-1.66,2.496],[-2.05,2.563],[-2.9,2.477],[-6.4,1.440],[-14,0.326],[-28,0]]],
  [-3, [[16,0],[9,-.02],[3.4,-.10],[1.5,-.10],[.24,.29],[-.72,1.04],[-1.20,1.88],[-1.28,2.42],[-1.22,2.68],[-1.62,2.78],[-2.5,2.68],[-5.9,1.54],[-13.5,.35],[-28,0]]],
  [0,  [[16,0],[9,-.02],[3.3,-.10],[1.4,-.10],[.18,.28],[-.78,1.02],[-1.26,1.88],[-1.16,2.46],[-.72,2.62],[-1.05,2.80],[-2.1,2.74],[-5.5,1.56],[-13,.35],[-28,0]]],
  [2.4,[[16,0],[9,-.02],[3.3,-.08],[1.4,-.08],[.14,.27],[-.86,1.00],[-1.36,1.84],[-1.18,2.42],[-.28,2.38],[-.30,2.66],[-1.6,2.74],[-5.1,1.56],[-13,.35],[-28,0]]],
  [5,  [[16,0],[9,-.01],[3.6,-.05],[1.6,-.04],[.20,.28],[-.88,.98],[-1.36,1.74],[-1.20,2.22],[-.40,2.20],[-.50,2.42],[-1.7,2.48],[-5.1,1.48],[-13,.34],[-28,0]]],
  [12, [[16,0],[9,0],[4.4,0],[2.2,.02],[.7,.34],[-.5,.86],[-1.2,1.30],[-1.4,1.60],[-1.2,1.72],[-1.5,1.80],[-2.6,1.78],[-5.6,1.16],[-13,.28],[-28,0]]],
  [34, [[16,0],[9,0],[5,.02],[3,.06],[1.3,.32],[0,.66],[-1.0,.94],[-1.7,1.08],[-2.2,1.14],[-2.8,1.16],[-3.8,1.12],[-7,.74],[-14,.2],[-28,0]]]
  ];
  // the hollow version of the pocket: the face is scooped out behind him and the lip leaves the crest as a thrown sheet of water, so its section is simply the path the water falls along
  // in the clips that section stands about twice his height, so the wave also jacks up as it gets there: KH is how much taller each part of the line becomes
  const HF={'-3.2':[[1.50,-.10],[.28,.36],[-.78,1.42],[-1.38,2.66],[-1.46,3.20]],0:[[1.58,-.14],[.27,.34],[-.80,1.36],[-1.52,2.58],[-1.52,3.26]],2:[[1.66,-.16],[.30,.32],[-.84,1.28],[-1.70,2.48],[-1.66,3.24]],5:[[1.90,-.13],[.42,.29],[-1.00,1.20],[-2.00,2.34],[-1.84,3.10]],14:[[2.2,0],[.6,.32],[-.7,.92],[-1.4,1.46],[-1.45,1.80]]};
  // behind the curl the tube opens out into the wall, which hides its depth, and the whole line of the wave lags a little where the water is shallow
  const scoop=s=>-1.45*sstep(2.0,7.0,s)*(1-sstep(8,14,s)),bend=s=>-.8*sstep(3.4,11,s)*(1-sstep(15,34,s));
  const KH=s=>1+.42*(s<0?Math.exp(-Math.pow(Math.max(0,-s-2.2)/11.5,2)):1-.75*sstep(5,16,s)-.25*sstep(16,34,s));
  const JET={u:3.20,v:.55,g:9.8,z:-1.04,y:3.74,peel:6.75,s0:-.95,e0:.22,e1:.045},FALL=(JET.v+Math.sqrt(JET.v*JET.v+2*JET.g*(JET.y+.02)))/JET.g; // seconds from crest to trough
  const jetEnd=s=>clamp((s-JET.s0)/JET.peel,.045,FALL), sag=s=>1.25*sstep(2.8,10,s);
  const S0=-48,S1=34,NS=329,DS=(S1-S0)/(NS-1),NF=18,NC=64,NB=44,NU=NF+NC+NB,SPL=.72;       // u rows: flats, face, back
  const pch=(x,y,q)=>{ // monotone cubic through (x,y)
    const n=x.length;let i=0;while(i<n-2&&q>x[i+1])i++;const h=x[i+1]-x[i],d=(y[i+1]-y[i])/h,dp=i>0?(y[i]-y[i-1])/(x[i]-x[i-1]):d,dn=i<n-2?(y[i+2]-y[i+1])/(x[i+2]-x[i+1]):d;
    const m0=dp*d<=0?0:2*dp*d/(dp+d),m1=dn*d<=0?0:2*dn*d/(dn+d),t=clamp((q-x[i])/h,0,1),t2=t*t,t3=t2*t;return y[i]*(2*t3-3*t2+1)+h*m0*(t3-2*t2+t)+y[i+1]*(3*t2-2*t3)+h*m1*(t3-t2)};
  const cat=(p,i,t,k)=>{const a=p[Math.max(0,i-1)][k],b=p[i][k],c=p[i+1][k],d=p[Math.min(p.length-1,i+2)][k];return .5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t)};
  const curve=(P,i0,i1)=>{const o=[];for(let a=i0;a<i1;a++)for(let q=0;q<24;q++)o.push([cat(P,a,q/24,0),cat(P,a,q/24,1),0]);o.push([P[i1][0],P[i1][1],0]);return o};
  // four numbers a point: z, y, metres along the surface from the trough, seconds since it left the crest
  function build(hollow){
    const tab=new Float32Array(NS*NU*4),L=new Float32Array(NS),xs=S.map(a=>a[0]),hk=Object.keys(HF).map(Number).sort((a,b)=>a-b);
    for(let i=0;i<NS;i++){
      const s=S0+i*DS,pts=[],k=hollow?sstep(-3.2,-.9,s)*(1-sstep(8,14,s)):0,kh=hollow?KH(s):1;
      for(let k=0;k<14;k++){const g=c=>pch(xs,S.map(a=>a[1][k][c]),s);const y=g(1);pts.push([g(0),y>0?y*kh:y])}const bz=hollow?bend(s):0;
      const col=new Float32Array(NU*4),alt=new Float32Array(NU*4);
      const seg=(P,o,off,n,inc,pw,w0,sg)=>{ // spread a curve over n rows by its length
        const D=[0];for(let a=1;a<P.length;a++)D.push(D[a-1]+Math.hypot(P[a][0]-P[a-1][0],P[a][1]-P[a-1][1]));const T=D[D.length-1];let c=0;
        for(let r=0;r<n;r++){const q0=inc===2?r/(n-1):(r+(inc?1:0))/n,d=T*(pw?Math.pow(q0,pw):q0);while(c<D.length-2&&D[c+1]<d)c++;const w=clamp((d-D[c])/(D[c+1]-D[c]||1),0,1),q=(off+r)*4;for(const[a,b]of[[0,0],[1,1],[3,2]])o[q+a]=lerp(P[c][b],P[c+1][b],w);o[q+2]=w0+sg*d}
        return T};
      const F=curve(pts,0,3);let Lf=seg(F,col,0,NF,0,0,0,1);for(let r=0;r<NF;r++)col[r*4+2]-=Lf;
      L[i]=seg(curve(pts,3,8),col,NF,NC,2,0,0,1);seg(curve(pts,8,13),col,NF+NC,NB,1,2.1,L[i],1);
      if(k>0){
        const lo=[];for(let j=0;j<5;j++)lo.push([pch(hk,hk.map(h=>HF[h][j][0]),s),pch(hk,hk.map(h=>HF[h][j][1]),s)]);const hb=1-sag(s)/JET.y;for(const q of lo)if(q[1]>0)q[1]*=lerp(1,hb,sstep(.3,2.2,q[1]));{const d=scoop(s);[.35,.75,1,.95,.45].forEach((w,j)=>{lo[j][0]+=d*w})}
        const te=jetEnd(s),sc=1-.42*sstep(6,14,s),jet=(t,side)=>{const vy=JET.v-JET.g*t,l=Math.hypot(JET.u,vy),nz=-vy/l,ny=JET.u/l,cap=.055,e=lerp(JET.e0,JET.e1,Math.pow(clamp(t/FALL,0,1),.8))*(t>te-cap?Math.sqrt(Math.max(0,1-Math.pow((t-te+cap)/cap,2))):1)*side;return[JET.z+JET.u*t+nz*e,(JET.y-sag(s)*(1-Math.pow(clamp(t/FALL,0,1),2))+JET.v*t-.5*JET.g*t*t+ny*e)*lerp(1,sc,sstep(7,11,s)),t]};
        const g0=curve(pts,0,2),A0=[pts[0],pts[1],pts[2],lo[0]],fl=curve(A0,0,3);const lf=seg(fl,alt,0,NF,0,0,0,1);for(let r=0;r<NF;r++)alt[r*4+2]-=lf;
        const n1=Math.round((NC-1)*SPL)+1,inn=jet(0,-1),low=[...lo,inn],ghost=jet(.10,-1);low.push(ghost);const l1=seg(curve(low,0,5),alt,NF,n1,2,1.5,0,1);
        for(let r=n1;r<NC;r++){const t=te*(r-n1+1)/(NC-n1),p=jet(t,-1),q=(NF+r)*4;alt[q]=p[0];alt[q+1]=p[1];alt[q+2]=alt[q-2]+Math.hypot(p[0]-alt[q-4],p[1]-alt[q-3]);alt[q+3]=t}
        const nj=Math.round(NB*.42);let w=alt[(NF+NC-1)*4+2];for(let r=0;r<nj;r++){const t=te*(1-Math.pow((r+1)/nj,1)),p=jet(t,1),q=(NF+NC+r)*4;alt[q]=p[0];alt[q+1]=p[1];alt[q+3]=t;w+=Math.hypot(p[0]-alt[q-4],p[1]-alt[q-3]);alt[q+2]=w}
        const o0=jet(0,1),bk=[jet(.08,1),o0,[lerp(o0[0],pts[10][0],.55),Math.min(o0[1]*.985,pts[10][1]*.95*hb)],...pts.slice(11).map(q=>[q[0],q[1]*lerp(hb,1,sstep(1.2,0,q[1]))])],nb=NB-nj;seg(curve(bk,1,bk.length-1),alt,NF+NC+nj,nb,1,1.9,w,1);
        for(let r=0;r<NU*4;r++)col[r]=lerp(col[r],alt[r],k);L[i]=lerp(L[i],l1/SPL,k)}
      if(bz)for(let r=0;r<NU;r++)col[r*4]+=bz*(r<NF?r/NF:1);
      tab.set(col,i*NU*4)}
    return{tab,L};
  }
  const A=build(false),B=build(true);
  // small swell variation along the wall so no two sections are the same
  const wob=x=>.045*Math.sin(x*.137+1.3)+.030*Math.sin(x*.291+.4);
  // line: the wall ahead of the curl, stretched (under 1, lined up a long way) or drawn in (over 1, a short fat shoulder). tall: all of it a little higher or lower
  const st={curl:0,hollow:0,line:1,tall:1,H},far=s=>s<0?s*st.line:s;
  function row(s,r,out){ // table lookup at fractional column s, row r
    const a=clamp((s-S0)/DS,0,NS-1.001),i=a|0,u=a-i;r=clamp(r,0,NU-1.001);const j=r|0,v=r-j,h=st.hollow,at=(t,i,j,c)=>t[(i*NU+j)*4+c];
    const g=(t,c)=>(at(t,i,j,c)*(1-u)+at(t,i+1,j,c)*u)*(1-v)+(at(t,i,j+1,c)*(1-u)+at(t,i+1,j+1,c)*u)*v;
    let z=g(A.tab,0),y=g(A.tab,1);if(h>0){z+=(g(B.tab,0)-z)*h;y+=(g(B.tab,1)-y)*h}out[0]=z;out[1]=y;return out}
  const f2r=f=>f<=0?NF+f*NF/3.27:f>=1?NF+NC-1+(f-1)*NB/6:NF+f*(NC-1);     // f<0 out on the flats, f>1 over the back; one unit is about 4.4 m
  const T=[0,0];
  const pos=(x,f)=>{row(far(x-st.curl),f2r(f),T);const k=(1+wob(x))*st.tall;return[x,T[1]*k,T[0]]};
  const faceLen=x=>{const a=clamp((far(x-st.curl)-S0)/DS,0,NS-1.001),i=a|0,u=a-i;return(lerp(A.L[i],A.L[i+1],u)*(1-st.hollow)+lerp(B.L[i],B.L[i+1],u)*st.hollow)*(.3+.7*st.tall)};
  function frame(x,f){ // surface point with tangent up the face (up), tangent toward the shoulder (ahead) and normal
    const e=.03,p=pos(x,f),a=pos(x,f-e),b=pos(x,f+e),l=pos(x-.25,f),r=pos(x+.25,f),up=V.norm(V.sub(b,a)),al=V.norm(V.sub(l,r));let n=V.norm(V.cross(up,al));return{p,up,ahead:V.norm(V.sub(al,V.mul(up,V.dot(al,up)))),n}}
  return{H,S0,S1,NS,DS,NU,NF,NC,NB,JET,FALL,KH,bend,jetEnd,SPL,A,B,st,pos,frame,faceLen,wob,f2r,row};
})();
