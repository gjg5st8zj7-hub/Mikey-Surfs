// The sea, the wave, the thrown lip and the whitewater. Everything here is measured against the reference footage:
// smooth dark face, ripples drawn up into streaks, a pale falling lip, and whitewater that is a real volume of cloud, lit and shadowed.
const Water=(()=>{
  const F1=n=>Number.isInteger(n)?n+'.':String(n);
  // ---------------------------------------------------------------- shared by every shader
  const COMMON=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp sampler3D;
uniform vec3 uCam,uSun,uSkyTop,uSkyLow,uSea,uSeaHi,uDeep,uFace,uGlow,uFoamHi,uFoamLo,uFoamTint,uSunC,uHill;uniform vec3 uRamp[5];uniform vec4 uGrade;
uniform vec3 uRt;uniform float uTime,uGlowAmt,uGlint,uMid,uHaze;uniform sampler2D uN,uG,uRip,uSeaT,uFm;
float sq(float x){return x*x;}
vec3 skyc(float h){vec3 c=mix(uSkyLow,uSkyTop,smoothstep(0.,.34,h));return c;}
vec3 grade(vec3 c){c*=uGrade.w;float l=dot(c,vec3(.24,.68,.08));c=mix(vec3(l),c,mix(uGrade.z,1.,step(.5,uGrade.x)));c=max(c,0.);c=c*(1.+c*.12)/(1.+c*.22);c=pow(c,vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),(uGrade.y-1.)*2.4);
 if(uGrade.x>.5)c=vec3(dot(c,vec3(.3,.6,.1)));return c;}
vec3 ramp(float h){h=clamp(h,0.,1.)*4.;vec3 c=mix(uRamp[0],uRamp[1],smoothstep(0.,1.,h));c=mix(c,uRamp[2],smoothstep(1.,2.,h));c=mix(c,uRamp[3],smoothstep(2.,3.,h));return mix(c,uRamp[4],smoothstep(3.,4.,h));}
// foam skin: cov 1 is a closed sheet, lower opens round holes in it until only strands and scraps are left. x opacity, y thickness
vec2 lace(vec2 q,float cov,float g){vec2 w=(vec2(textureLod(uN,q*.53,1.).r,textureLod(uN,q*.53+.41,1.).r)-.5)*.30+(vec2(texture(uN,q*2.1).r,texture(uN,q*2.1+.27).r)-.5)*.085;vec4 a=texture(uFm,q+w),b=texture(uFm,q*3.3+w*2.6+.37);
 float v=min(a.r*2.2,a.g*1.9+.62)+(b.r-.42)*.55+(b.b-.45)*.30+(a.a-.5)*.60+g,th=mix(1.95,-.40,pow(clamp(cov,0.,1.),.70)),k=clamp((v-th)*.85,0.,1.);return vec2(smoothstep(0.,.10,k)*(.38+.62*smoothstep(.02,.34,k))*smoothstep(0.,.06,cov),k);}
vec4 rip(vec2 q){vec4 t=texture(uRip,q);return vec4((t.rg-.5)*6.,(t.b-.5)*5.67,t.a*9.01);}
`;
  const SEA=`// open sea on the way to the horizon, seen from a low tripod. Wavelets keep their real size nearby and a constant size on the picture far away.
vec3 seaAt(vec3 p){vec2 fz=vec2(uRt.z,-uRt.x);float d=max(dot(p.xz-uCam.xz,fz),1.),X=dot(p.xz,uRt.xz),h=max(uCam.y-p.y,.4),th=h/d,t0=h/300.,v=th<t0?th*36.:t0*36.+.150*h*log(th/t0);v+=uTime*.0035;
 float ld=log2(max(d,300.)/300.)*1.5,k=floor(ld),fr=smoothstep(0.,1.,fract(ld));vec2 a=vec2(0.);float big=0.;
 for(int i=0;i<2;i++){float kk=k+float(i),sc=300.*exp2(kk/1.5),wt=i==0?1.-fr:fr;vec2 u=vec2(X/(sc*(.055+.040*min(kk,1.)))+kk*.37,-v+kk*.313);a+=wt*texture(uSeaT,u,-.5).rg;big+=wt*texture(uSeaT,vec2(X/(sc*.40)+kk*.71,-v*.34+kk*.17)).g;}
 float far=smoothstep(250.,1600.,d),w=a.r*.62+a.g*.16+big*.22;w=.5+(w-.53)*mix(1.65,1.05,far);
 float pat=texture(uN,vec2(X*.0021,v*.9)).r-.5;w+=pat*.34;
 // the next swells of the set, standing up behind this one
 float ph=(p.z+14.+3.*sin(p.x*.021)+2.*sin(p.x*.053+1.))/86.,sw=exp(-sq((fract(ph)-.10)/.055))*step(ph,0.)*exp2(ph*.35);w-=sw*.20;
 vec3 c=mix(uSea*.50,uSea,smoothstep(.16,.53,w));c=mix(c,uSeaHi,smoothstep(.50,.86,w));
 float gl=smoothstep(.70,.98,a.r+(pat+.1)*.35);c+=uSunC*uGlint*gl*.55*(1.-far*.5);
 float capf=smoothstep(.70,.78,texture(uN,vec2(X*.0052,v*2.6)).r)*smoothstep(.60,.80,a.r);c=mix(c,uFoamHi,capf*.55*(1.-far)*uFoamTint.r);
 c=mix(c,uSkyLow*.97,smoothstep(300.,4200.,d)*uHaze);return c;}
`;
  const SURF=`uniform sampler2D uTA,uTB;uniform float uCurl,uHollow;uniform vec2 uLine;const float S0=${F1(Wave.S0)},DS=${Wave.DS.toFixed(5)},NS=${F1(Wave.NS)},NU=${F1(Wave.NU)},NF=${F1(Wave.NF)},NC=${F1(Wave.NC)},NB=${F1(Wave.NB)};
float wob(float x){return .045*sin(x*.137+1.3)+.030*sin(x*.291+.4);}
vec4 tb(float s,float r){s=max(s<0.?s*uLine.x:s,S0);vec2 u=vec2((r+.5)/NU,((s-S0)/DS+.5)/NS);vec4 a=textureLod(uTA,u,0.);return uHollow>0.?mix(a,textureLod(uTB,u,0.),uHollow):a;}
vec3 at(float s,float r,out vec4 t){t=tb(s,r);float x=s+uCurl;return vec3(x,t.y*(1.+wob(x))*uLine.y,t.x);}
float f2r(float f){return f<=0.?NF+f*NF/3.27:f>=1.?NF+NC-1.+(f-1.)*NB/6.:NF+f*(NC-1.);}
float crestH(float s){float g=s<0.?exp(-sq(max(0.,-s-2.2)/11.5)):1.-.75*smoothstep(5.,16.,s)-.25*smoothstep(16.,34.,s);return 2.72*uLine.y*(1.+.42*g*uHollow);}
float r2f(float r){return r<=NF?(r-NF)*3.27/NF:r>=NF+NC-1.?1.+(r-NF-NC+1.)*6./NB:(r-NF)/(NC-1.);}
`;
  const CAPS=`uniform vec4 uCA[14],uCB[14];uniform float uNCap;uniform vec3 uSurfer;
float capShade(vec3 ro,vec3 rd,vec4 A,vec4 B,float k){vec3 ba=B.xyz-A.xyz,oa=ro-A.xyz;float oad=dot(oa,rd),dba=dot(rd,ba),bb=dot(ba,ba)+1e-6,ob=dot(oa,ba);vec2 th=vec2(-oad*bb+dba*ob,ob-oad*dba)/max(bb-dba*dba,1e-5);th.x=max(th.x,.0001);th.y=clamp(th.y,0.,1.);float d=length(A.xyz+ba*th.y-(ro+rd*th.x))-A.w;float s=clamp(k*d/th.x+.5,0.,1.);return s*s*(3.-2.*s);}
float bodyShade(vec3 p,vec3 d,float k){vec3 o=uSurfer+vec3(0.,.65,0.)-p;float t=max(dot(o,d),0.);if(length(o-d*t)>1.30+t*.6/k)return 1.;float s=1.;int n=int(uNCap);for(int i=0;i<14;i++){if(i>=n)break;s=min(s,capShade(p,d,uCA[i],uCB[i],k));}return s;}
`;
  // foam that stands in front of the surfer is mixed over him from the finished cloud picture
  const OVER=`uniform sampler2D uVol,uVolD;uniform vec2 uRes;
vec3 over(vec3 c,vec3 p){vec2 u=gl_FragCoord.xy/uRes;vec4 v=texture(uVol,u);if(v.a<.01)return c;vec4 q=texture(uVolD,u);float d=(q.r+q.g/255.)*220.,k=smoothstep(-.10,.34,distance(p,uCam)-d);return c*(1.-v.a*k)+v.rgb*k;}
`;
  const quadVS=`#version 300 es
in vec2 aP;out vec2 vU;void main(){vU=aP*.5+.5;gl_Position=vec4(aP,0.,1.);}`;

  // ---------------------------------------------------------------- sky, hills and the water out to the horizon
  const skyVS=`#version 300 es
in vec2 aP;out vec3 vR;uniform vec3 uR,uU,uF;uniform vec2 uT;void main(){vR=uF+uR*aP.x*uT.x+uU*aP.y*uT.y;gl_Position=vec4(aP,.99999,1.);}`;
  const skyFS=COMMON+SEA+`in vec3 vR;out vec4 o;
float ridge(float x){return texture(uN,vec2(x*.9,.37)).r*.62+texture(uN,vec2(x*3.1,.11)).r*.24+texture(uN,vec2(x*9.,.71)).b*.05;}
void main(){vec3 r=normalize(vR);vec3 c;float hz=r.y;
 if(hz>0.){c=skyc(hz*2.);float cl=texture(uN,vec2(r.x*1.1+uTime*.0004,hz*5.)).r*.7+texture(uN,vec2(r.x*3.7,hz*17.)).r*.3;c=mix(c,c*1.06+.012,smoothstep(.40,.72,cl)*.7);float h=(ridge(r.x+.2)-.34)*.030*smoothstep(-.02,.09,r.x+.03);c=mix(c,mix(uHill,uSkyLow,.62),smoothstep(-.0002,.0010,h-hz)*.7);
  float sd=max(dot(r,uSun),0.);c+=uSunC*(pow(sd,18.)*.10+pow(sd,300.)*.35)*uGlint;}
 else{c=seaAt(uCam+r*(uCam.y/max(-hz,1e-4)));c=mix(c,uSkyLow,smoothstep(-.00055,.0,hz)*.55);}
 o=vec4(grade(c),1.);}`;

  // ---------------------------------------------------------------- the wave surface
  const waveVS=COMMON+SURF+`in vec2 aG;out vec3 vP,vNr;out vec4 vT;out float vH;uniform mat4 uVP;
void main(){float s=aG.x,r=aG.y;vec4 t,q;vec3 p=at(s,r,t);if(r<.5)p.z=70.;float e=.12;vec3 a=at(s,min(r+1.,NU-1.),q)-at(s,max(r-1.,0.),q),b=at(s-e,r,q)-at(s+e,r,q);vNr=normalize(cross(a,b)+1e-6);
 float f=r2f(r);vT=vec4(f,s,r<.5?t.z-54.:t.z,t.w);
 // a crest is never a ruled line: small lumps ride along the top and over the back
 float cr=smoothstep(.86,1.,f)*(1.-smoothstep(1.9,3.4,f))*(1.-smoothstep(.02,.12,t.w));if(cr>0.){float x=p.x;float l=textureLod(uRip,vec2(x*.115,uTime*.018+f*.05),1.).b-.5,l2=textureLod(uRip,vec2(x*.42+.3,uTime*.05+f*.11),1.).b-.5;float bk=smoothstep(1.02,1.35,f);p.y+=cr*(l*.13+l2*.085)*(1.-.55*bk);p.z+=cr*l2*.12;}
 vP=p;vH=crestH(s);gl_Position=uVP*vec4(p,1.);}`;
  const waveFS=COMMON+SEA+CAPS+`in vec3 vP,vNr;in vec4 vT;in float vH;out vec4 o;uniform sampler2D uVol,uVolD;uniform vec2 uRes;uniform float uFlow,uLace,uPass,uHollow,uCurl,uSheet,uLines,uSec;uniform vec4 uCk[7];
// where the foam has got to: height on the wall it reaches down to, s metres behind the curl
float toe(float s){return mix(2.75,-.35,smoothstep(mix(-1.9,3.4,uHollow),mix(4.0,5.0,uHollow),s));}
void main(){float f=vT.x,s=vT.y,w=vT.z,tau=vT.w;vec3 V=normalize(uCam-vP),N0=normalize(vNr);
 float back=smoothstep(1.0,1.05,f)*(1.-smoothstep(.0,.045,tau)),front=1.-back,sheet=smoothstep(.0,.03,tau)*uHollow,up=smoothstep(.02,.42,f)*front,fl=1.-smoothstep(-.10,.34,f);
 float dist=length(uCam-vP);vec3 tx=normalize(vec3(1.,0.,0.)-N0*N0.x),ty=cross(N0,tx);
 // ripples: a wind chop on the flats that the wave stretches into long streaks as it draws the water up
 vec2 qf=vec2(vP.x,w-uFlow*1.35),qu=vec2(vP.x,w-uFlow*1.15);
 qu.x+=(texture(uN,vec2(vP.x*.11,qu.y*.07)).r-.5)*.55;float grp=smoothstep(.30,.68,texture(uN,qu*vec2(.13,.035)+.3).r);
 vec4 a=vec4(0.),c=a,d=a,e=a,b=rip(vec2(qf.x*.52+qf.y*.21,qf.y*.55-qf.x*.12)+uTime*vec2(.011,-.017)),g=rip(vec2(vP.x*.062,w*.10-uFlow*.05)+.4);if(up<.97){a=rip(qf*vec2(.19,.17));c=rip(qf*vec2(1.35,1.15)+uTime*.02);}vec4 k=vec4(0.);if(up>.03){d=rip(qu*vec2(.34,.050)+.21);e=rip(qu*vec2(.98,.125)+.63);k=rip(vec2(vP.x*.115+w*.03+uTime*.006,w*.31-uFlow*.27)+.17);}
 vec2 sl=(a.xy*vec2(.040,.046)+b.xy*vec2(.034,.038)+c.xy*vec2(.024,.026))*mix(1.,.26,up);float vr=(a.w-dot(a.xy,a.xy))*.0028+(b.w-dot(b.xy,b.xy))*.0023+(c.w-dot(c.xy,c.xy))*.0010;
 float str=mix(.55,1.,1.-smoothstep(.35,.95,f))*mix(.22,1.2,grp)*uLines*mix(.30,1.,smoothstep(.12,.62,dot(N0,V)));sl+=(vec2(d.x*.100,d.y*.020)+vec2(e.x*.085,e.y*.016))*str*up*(1.-sheet)*(1.-.62*uHollow*smoothstep(-5.,-.5,s))+g.xy*vec2(.034,.050)*(.35+.65*up)+k.xy*vec2(.020,.056)*up*(1.-sheet)*(1.-.55*smoothstep(.55,.95,f));vr=max(vr,0.)*mix(1.,.15,up)+.0006;
 vec3 n=normalize(N0-tx*sl.x-ty*sl.y);float ndv=max(dot(n,V),0.);ndv=max(ndv,.035+sqrt(vr)*.9);
 float fr=.02+.98*pow(1.-ndv,5.);vec3 R=reflect(-V,n);if(R.y<0.)R.y*=-.35;
 float hollow=uHollow*smoothstep(-4.,1.2,s)*(1.-smoothstep(9.,14.,s)),H=vH,h=vP.y/H;
 // ---- what lights the water from inside: the footage's own colours from trough to crest
 float soft=(texture(uN,qu*vec2(.075,.055)).r-.5)+(texture(uN,qu*vec2(.19,.085)+.4).r-.5)*.5,ln=d.z*.55+e.z*.45,thick=smoothstep(.55,1.02,h+soft*.10);
 vec3 body=ramp(h+soft*.13+.02*g.z);body*=1.+soft*.22*up+(ln*.075-.10*smoothstep(.5,2.,abs(ln)))*up*str*(1.-smoothstep(.75,1.,f))+k.z*.040*up+g.z*.035;
 float curl=smoothstep(-9.,-.5,s);body=mix(body,uGlow,thick*thick*uGlowAmt*mix(.45,1.,curl)*(1.-hollow*.65)*front*(1.-.55*smoothstep(.97,1.,f)));
 body*=mix(1.,.66,hollow*smoothstep(.10,.55,f)*(1.-smoothstep(.72,.95,f)));body=mix(body,uGlow*.62,hollow*smoothstep(.8,5.5,s)*smoothstep(0.,.35,f)*.55);body=mix(body,mix(uFoamLo,uFoamHi,.30)*mix(vec3(1.),uFoamTint,.6),hollow*smoothstep(2.7,5.6,s+soft*1.4)*smoothstep(-.05,.2,f)*.92);
 body*=.90+.16*clamp(dot(n,uSun),0.,1.)+.06*n.y;
 // ---- what it reflects: the sky, or the wall of the wave standing over the flat water
 vec3 R2=reflect(-V,normalize(N0-tx*sl.x*.40-ty*sl.y*.50));R2.y=abs(R2.y);float rz=max(-R2.z,.03),dz=max(vP.z+1.05,.0),hit=vP.y+R2.y/rz*dz,xh=vP.x+R2.x/rz*dz-uCurl,wide=.50+4.*sqrt(vr);
 float cov=(1.-smoothstep(H*(1.-wide*.55),H*(1.+wide),hit))*smoothstep(.02,-.10,R2.z)*fl;
 vec3 wall=ramp(hit/H)*.92+uSkyLow*.02;wall=mix(wall,mix(uFoamLo,uFoamHi,.34),mix(smoothstep(-.6,1.1,hit-toe(xh)+smoothstep(5.,9.,xh)*2.),1.,uHollow)*smoothstep(-3.5,4.5,xh-uHollow*4.6+a.z*.6+b.z*.5)*.85);
 vec3 refl=skyc(clamp(R.y,0.,1.)*1.1);refl=mix(refl,wall,cov);refl*=mix(1.,.30,hollow*smoothstep(.02,.40,f)*(1.-sheet));
 vec3 sg=normalize(uSun+V);float nh=max(dot(n,sg),0.),gv=.0035+vr*1.4,gls=exp(-(1.-nh*nh)/max(nh*nh*gv*2.,1e-4))/(gv*42.);refl+=uSunC*uGlint*min(gls,9.)*smoothstep(-.05,.1,uSun.y)*(1.-hollow*.7);
 float sh=1.,rs=1.;if(distance(vP,uSurfer)<7.){sh=bodyShade(vP+n*.02,uSun,6.);rs=bodyShade(vP+n*.02,normalize(R+vec3(0.,.02,0.)),4.);}
 body*=mix(.55,1.,sh);vec3 col=mix(body,refl*mix(.22,1.,rs),clamp(fr*(1.-sheet*.6),0.,1.));col*=mix(1.,rs,.16*up);
 // ---- over the back it is open sea again
 if(back>0.){float bb=1.-smoothstep(2.4,4.2,f-3.2*smoothstep(4.,10.,s)*uHollow);float brk=smoothstep(mix(-1.,1.2,uHollow),mix(1.5,4.2,uHollow),s+(b.z+a.z)*.35)*bb;vec3 sb=mix(seaAt(vP),mix(ramp(.62)*1.1,refl,clamp(.40+.07*b.z+.05*c.z+.04*g.z,.1,.8)),bb*smoothstep(-26.,-3.,s));sb=mix(sb,mix(uFoamLo,uFoamHi,clamp(.56+.10*b.z+.08*c.z,0.,1.)),max(brk*.85,uHollow*smoothstep(3.6,5.6,s)*bb));col=mix(col,sb,back);}
 // ---- foam on the surface
 float gr=texture(uN,qf*vec2(.66,.46)).r,foam=0.,ft=.6;
 if(front>0.&&sheet<.99){vec2 wq=vec2(vP.x,w-uFlow*mix(1.35,1.15,up)),F=vec2(0.);
  // old lace drifting in: torn ropes with clear water between them
  if(uLace>0.&&f<.52&&hollow<.98){float pa=smoothstep(.52,.74,texture(uN,wq*vec2(.030,.040)+.13).r+(texture(uFm,wq*.06).a-.5)*.45);F=lace(wq*vec2(.120,mix(.26,.100,up)),uLace*pa*(1.-.92*smoothstep(.12,.50,f))*(1.-hollow),0.);foam=F.x*.90;ft=F.y;}
  // water that has just been through the curl is still full of bubbles, torn into streaks as it is drawn up again
  float nf=vP.y-toe(s+.7)-(texture(uN,qu*vec2(.21,.12)).r-.5)*2.2,ws=smoothstep(-.9,.9,nf)*smoothstep(-2.8,-.4,s)*(1.-uHollow*smoothstep(.02,.12,f)*(1.-smoothstep(11.,14.,s)));
  if(ws>.03){F=lace(wq*vec2(.30,.135)+.6,ws*.86,0.);if(F.x>foam){foam=F.x;ft=F.y;}}
  // the edge of the whitewater runs out over the flats as a thin sheet
  float zf=vP.z-mix(1.2,3.5,smoothstep(3.,15.,s))-(texture(uN,vec2(vP.x*.13,uTime*.10)).r-.5)*2.2,rim=smoothstep(1.4,-.6,zf)*fl*smoothstep(mix(1.6,4.6,uHollow),mix(5.,7.5,uHollow),s);if(rim>.03){F=lace(wq*vec2(.24,.22)+.2,rim*.9,0.);if(F.x>foam){foam=F.x;ft=F.y;}}
  // crest just before it goes: a thin torn line of white that comes and goes
  if(f>.86){float edge=smoothstep(-17.,-2.,s)*(1.-smoothstep(-.2,1.2,s)*uHollow),cb=(1.-f)*4.4,cw=texture(uN,vec2(vP.x*.060,uTime*.05)).r*.55+texture(uN,vec2(vP.x*.37,uTime*.16+.4)).r*.45,wd=(.05+.34*smoothstep(.36,.72,cw))*edge,n1=texture(uN,vec2(vP.x*.95,cb*1.7-uTime*.40)).r,n2=texture(uN,vec2(vP.x*3.1+.2,cb*4.6-uTime*.9)).r,n3=texture(uN,vec2(vP.x*7.3,cb*9.+.6-uTime*1.3)).r,cs=n1*.40+n2*.36+n3*.24,ce=smoothstep(.40,.56,cs+.20*edge+(cw-.5)*.5-.42*smoothstep(0.,1.,cb/max(wd,.02)))*smoothstep(-.40,-.04,cb)*smoothstep(0.,.25,edge);if(ce*.92>foam){foam=ce*.92;ft=clamp(.62+(n2-.5)*1.6,0.,1.);}}
  // a section about to go: the lip whitens all the way along, and torn threads run down from it and thin out
  if(uSec>.01&&f>.62){float cd=(1.-f)*4.4,zn=uSec*smoothstep(-30.,-20.,s)*(1.-smoothstep(-1.6,.6,s)),bg=texture(uN,vec2(vP.x*.041,uTime*.035+.2)).r*.58+texture(uN,vec2(vP.x*.173+.3,uTime*.10)).r*.42,rc=zn*(.10+.42*smoothstep(.42,.66,bg)),wx=vP.x+(texture(uN,vec2(vP.x*.29,cd*.22+uTime*.05)).r-.5)*.36+cd*.10;
   float t1=texture(uN,vec2(wx*.61,cd*.13-uTime*.12)).r,t2=texture(uN,vec2(wx*1.83+.37,cd*.41-uTime*.28)).r,t3=texture(uN,vec2(wx*5.3+.11,cd*1.6-uTime*.70)).r,hl=texture(uFm,vec2(wx*.47,cd*.36-uTime*.20)).a,kk=cd/max(rc,.04),ct=smoothstep(0.,.12,t1*.40+t2*.36+t3*.24-(.29+.27*kk)-(hl-.5)*.16)*min(zn*1.3,1.)*smoothstep(-.35,-.03,cd);if(ct*.95>foam){foam=ct*.95;ft=clamp(.68+(t2-.5)*1.4+(t3-.5)*1.1-.22*kk,0.,1.);}}
  // pieces of it that have gone already: soft white tongues sliding down the face, torn at the edges, with clear wall in between
  if(f>.40&&f<1.02)for(int i=0;i<7;i++){vec4 k=uCk[i];if(k.z<.03||abs(vP.x-k.x)>2.6)continue;float cd=max((1.-f)*4.4,0.),q=cd/k.z,fl2=cd-k.z,
    a1=texture(uN,vec2(vP.x*.23+k.w*9.,fl2*.17+uTime*.05)).r,a2=texture(uN,vec2(vP.x*.71+cd*.19+k.w*5.,fl2*.43-vP.x*.11-uTime*.12)).r,rg=texture(uN,vec2(vP.x*.37+k.w*3.,k.w)).r*.55+a2*.45,
    hw=k.y*(.82+.34*smoothstep(0.,.4,q)-.30*smoothstep(.6,1.1,q)),e=abs(vP.x-k.x-(a1-.5)*.55-cd*.10)/hw,n=a1*.5+a2*.5,
    bd=(1.-smoothstep(.55,1.30,e+(n-.5)*1.1))*(1.-smoothstep(.62,1.10,q+(rg-.5)*.85))*smoothstep(0.,.35,k.z);if(bd<.02)continue;
    vec2 F2=lace(vec2(vP.x*.34+k.w*7.,fl2*.21+k.w*3.),bd*1.06,(n-.5)*.4);if(F2.x*.97>foam){foam=F2.x*.97;ft=clamp(F2.y*.62+.34+(n-.5)*1.1-.10*q,0.,1.);}}
  // shore side: the flat white leftovers of the wave before this one
  if(uSheet>0.&&vP.z>.5){float zz=vP.z,xx=vP.x+uTime*.3,ed=4.4+(texture(uFm,vec2(xx*.011,uTime*.004+zz*.006)).a-.5)*7.;float cv=smoothstep(-1.,3.4,zz-ed+(texture(uFm,vec2(xx*.030,zz*.085)).a-.5)*7.);F=lace(vec2(xx*.125,zz*.040+uTime*.006),cv*uSheet,(texture(uN,vec2(xx*.40,zz*.075)).r-.5)*.5);foam*=1.-smoothstep(3.,8.,zz);if(F.x>foam){foam=F.x;ft=clamp(F.y*.75+(texture(uN,vec2(xx*.27,zz*.06+.3)).r-.5)*1.5+(texture(uN,vec2(xx*.85,zz*.17+.6)).r-.5)*1.0,0.,1.);}}}
 vec3 fc=mix(uFoamLo,uFoamHi,clamp(.34+ft*.42+(gr-.5)*.55+(clamp(dot(N0,uSun),0.,1.)-.4)*.30,0.,1.))*mix(.62,1.,sh);
 col=mix(col,fc,clamp(foam,0.,1.)*mix(.70,.97,ft));
 // ---- the falling lip: aerated water, streaked along its fall, bright where light comes through it
 float al=1.;if(sheet>0.){if(f<1.&&sheet>.6&&dot(N0,V)<-.03)discard;float te=clamp((s+.95)/6.75,.045,${Wave.FALL.toFixed(3)}),ea=te-tau,k=tau/${Wave.FALL.toFixed(3)},rel=uTime-tau;bool outer=f>=1.;
  float wv=(texture(uN,vec2(vP.x*.21,rel*.4)).r-.5)*.5,s1=texture(uN,vec2(vP.x*.21+wv,rel*.55)).r,s2=texture(uN,vec2(vP.x*.62+wv,rel*1.05+.3)).r,s3=texture(uN,vec2(vP.x*1.9+wv*2.,rel*2.6+.7)).g,sk=s1*.50+s2*.36+(s3-.12)*.18;
  float milk=clamp(.20+k*.90+(sk-.50)*1.35+smoothstep(2.2,4.6,s)*.32,0.,1.);vec3 thru=mix(uGlow*1.05,mix(uFoamTint*uSkyLow,uFoamHi,.35),milk*.85);
  float lit=clamp(.5+.5*dot(N0,uSun),0.,1.);vec3 wc=mix(uFoamLo,uFoamHi,clamp(.30+lit*.58+(sk-.5)*.75,0.,1.));vec3 cc=mix(thru,wc,smoothstep(.28,.98,milk)*(outer?.92:.42));if(!outer)cc*=.80+.16*k;
  // the leading edge glitters and comes apart into beads
  float eb=ea*(3.+9.8*tau),rag=texture(uN,vec2(vP.x*.41+eb*.21,rel*.8+eb*.35)).r*.50+texture(uN,vec2(vP.x*1.45-eb*.6,rel*2.1+eb*1.1)+.3).r*.32+texture(uFm,vec2(vP.x*1.05-eb*.5,rel*2.3+eb*1.1)+.3).g*.18,young=smoothstep(.05,.34,te),ed=smoothstep(.26,.0,eb)*young;cc=mix(cc,uFoamHi*1.06,ed*smoothstep(.34,.62,rag+ed*.14)*.85);
  float tr=mix(1.,smoothstep(.0,.10,eb-(.52-rag)*.22*young+.015),young);
  // where it lands there is no edge, only splash
  float land=smoothstep(.80,1.02,k+(rag-.4)*.22),old=smoothstep(5.9,7.7,s+(s1-.5)*1.2+k*.5);al=tr*(1.-land*smoothstep(${(Wave.FALL-.24).toFixed(3)},${(Wave.FALL-.03).toFixed(3)},te))*(1.-(outer?old:0.));if(!outer)al=mix(al,1.,smoothstep(5.2,6.,s));cc=mix(cc,mix(uFoamLo,uFoamHi,.72),max(land,old*.8));cc*=mix(.6,1.,sh);vec3 c0=mix(ramp(.9),skyc(.25),.16+.10*sk)*(.86+.3*sk);c0=mix(c0,mix(uFoamLo,uFoamHi,.70+.4*(sk-.5)),smoothstep(3.2,5.6,s));cc=mix(c0,cc,smoothstep(.02,.34,tau));col=mix(col,cc,sheet);}
 if(uHollow>0.&&s>1.2&&s<14.&&!(f>=1.&&tau>.03)){float q=f+soft*.05,rg=(texture(uN,vec2(vP.x*.62+w*.030,w*.036-uTime*.05)).r-.5)*1.1+(texture(uN,vec2(vP.x*2.1+w*.09,w*.066-uTime*.12)+.3).r-.5)*.7,deep=uHollow*smoothstep(1.7,4.4,s+soft*1.4)*(1.-smoothstep(9.,14.,s))*smoothstep(-.12,.08,f);
  vec3 tw=ramp(.34)*.82,te2=mix(uGlow,mix(uFoamLo,uFoamHi,.55),.42),tn=mix(tw,mix(ramp(.86),uGlow,.45),smoothstep(.44,.80,q));tn=mix(tn,te2,smoothstep(.70,1.,q));tn=mix(mix(uFoamLo,uFoamHi,.42),tn,smoothstep(.02,.32,q+rg*.12));tn*=1.+rg*.42;
  tn=mix(tn,mix(uGlow*.8,mix(uFoamLo,uFoamHi,.42),.66)*(1.+rg*.10),smoothstep(3.6,8.2,s+rg*.8));col=mix(col,tn,deep);}
 col=mix(col,uSkyLow,smoothstep(60.,260.,dist)*uHaze*.6);
 if(uPass<.5){if(al<.97)discard;o=vec4(grade(col),1.);}else{if(al>=.97||al<.02)discard;vec2 u=gl_FragCoord.xy/uRes;vec4 v=texture(uVol,u),q=texture(uVolD,u);al*=1.-v.a*smoothstep(-.10,.34,dist-(q.r+q.g/255.)*220.);o=vec4(grade(col)*al,al);}}`;

  // ---------------------------------------------------------------- whitewater: a cloud of lit foam, marched through at reduced size
  const VS0=-6,VL=48,VN=97;                 // the cloud is described every half metre behind the curl
  const volVS=skyVS.replace('.99999','0.');
  const volFS=COMMON+`in vec3 vR;layout(location=0) out vec4 o;layout(location=1) out vec4 oD;uniform sampler2D uShape,uDepth;uniform sampler3D uN3;uniform vec3 uF;uniform float uCurl,uShore,uMist,uHollow;uniform vec2 uZ,uScl;uniform vec4 uMe;
float gA;
float sdf(vec3 p){float u=(p.x+.8*sin(p.y*1.9+p.x*.30+uTime*.6)+.34*sin(p.z*1.1-p.y*3.1+p.x*.55)-uCurl-(${F1(VS0)}))/${F1(VL)}*${((VN-1)/VN).toFixed(5)}+${(.5/VN).toFixed(5)};vec4 c=textureLod(uShape,vec2(u,.16667),0.),t=textureLod(uShape,vec2(u,.5),0.),b=textureLod(uShape,vec2(u,.83333),0.);
 vec2 q=p.yz,ba=t.xy-c.xy,pa=q-c.xy;float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-3),0.,1.),d=length(pa-ba*h)-mix(c.z,t.z,h);float e=length((q-b.xy)*vec2(1.,b.w))-b.z;float hh=max(.5-abs(d-e),0.)/.5;d=min(d,e)-hh*hh*.125;gA=mix(mix(c.w,t.w,h),min(b.z*.80,.95),smoothstep(-.35,.45,length(pa-ba*h)-mix(c.z,t.z,h)-e));
 if(uHollow>.05){float sx=p.x-uCurl;if(sx<9.){float te=(${F1(Wave.JET.v)}+sqrt(max(${F1(+(Wave.JET.v*Wave.JET.v).toFixed(4))}+${F1(2*Wave.JET.g)}*(${F1(Wave.JET.y)}-p.y),0.)))/${F1(Wave.JET.g)},zs=${F1(Wave.JET.z)}+${F1(Wave.JET.u)}*te;d=max(d,(zs-p.z)*.8-smoothstep(6.6,9.,sx)*4.-(1.-uHollow)*5.);}}
 if(uShore>0.){float zc=13.2+.8*sin(p.x*.11+uTime*.13)+.5*sin(p.x*.37-uTime*.2),r=uShore*(.60+.13*sin(p.x*.23+uTime*.31)+.09*sin(p.x*.71));float g=length(vec2((p.y+.05)*1.05,(p.z-zc)*.55))-r;if(g<d){d=g;gA=.42;}}
 // in the foam he rides the front of it: from the thighs up nothing stands between him and the beach
 if(uMe.w>.02){vec3 q=p-uMe.xyz,l=normalize(uCam-uMe.xyz);float h=max(dot(q,l),-.15);vec3 e=q-l*h;d=max(d,uMe.w-length(e*vec3(1.,e.y<0.?1.25:.92,1.)));}
 return d;}
float edge(vec3 p){float s=p.x-uCurl;return smoothstep(-6.,-1.,s)*smoothstep(42.,30.,s)*smoothstep(6.8,5.2,p.y);}
vec3 dr1(vec3 p){return vec3(p.x+uTime*.55,p.y-uTime*.50,p.z-uTime*.42)/4.7;}
float lumps(vec3 p,float lod){return textureLod(uN3,dr1(p),lod).r;}
void main(){vec3 rd=normalize(vR),ro=uCam;ivec2 px=ivec2(gl_FragCoord.xy*uScl);float z=texelFetch(uDepth,min(px,textureSize(uDepth,0)-1),0).r,zv=2.*uZ.x*uZ.y/(uZ.y+uZ.x-(2.*z-1.)*(uZ.y-uZ.x)),tE=zv/dot(rd,uF);
 vec3 lo=vec3(uCurl+${F1(VS0)},-.35,-7.),hi=vec3(uCurl+${F1(VS0+VL)},6.9,uShore>0.?17.:9.),iv=1./(rd+vec3(1e-6)),a=(lo-ro)*iv,b=(hi-ro)*iv,mn=min(a,b),mx=max(a,b);if(uShore>0.){mn.x=min(mn.x,-1e3);mx.x=max(mx.x,1e3);}
 float t=max(max(mn.x,mn.y),max(mn.z,0.)),t1=min(min(mx.x,mx.y),min(mx.z,tE));o=vec4(0.);oD=vec4(1.,0.,0.,1.);if(t>=t1)discard;
 float jit=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))),T=1.,fd=-1.;vec3 C=vec3(0.);t+=jit*.10;vec3 L=normalize(uSun+vec3(0.,.12,0.));
 for(int i=0;i<76;i++){if(t>t1||T<.03)break;vec3 p=ro+rd*t;float d=sdf(p),A=gA;if(d>.06){float st=min(max(d*.82,.07),t1-t+.01),md=exp(-d*1.55)*(.30+.70*smoothstep(1.2,3.4,p.y))*edge(p);if(md>.02){float h=textureLod(uN3,vec3(p.x+uTime*.9,p.y-uTime*.55,p.z+uTime*1.3)/7.5,0.).b;md*=smoothstep(.34,.74,h)*uMist;float al=1.-exp(-md*st);C+=T*al*mix(uFoamLo,uFoamHi,.62);T*=1.-al;}t+=st;continue;}
  float n=lumps(p,0.),m=textureLod(uN3,vec3(p.x+uTime*.3,p.y-uTime*.8,p.z)/1.62+.37,0.).g;float g=d+A*(.80-n)*1.75+min(A,.30)*(.60-m)*.85;
  if(g>.10){float st=max(g*.55,.055),al=1.-exp(-.55*edge(p)*uMist*st);C+=T*al*mix(uFoamLo,uFoamHi,.62);T*=1.-al;t+=st;continue;}
  float fi=textureLod(uN3,vec3(p.x,p.y-uTime*1.1,p.z)/.58,0.).a;g+=(.55-fi)*.10;float soft=mix(.12,.34,smoothstep(1.0,3.4,p.y)),den=clamp(.45-g/soft,0.,1.),ds=mix(.105,.060,den);den*=smoothstep(0.,.30,tE-t);
  if(den>.004){// light: how far the foam stands between this point and the sun, near and further off, and how deep in a fold it sits
   vec3 q=p+L*.42;float g1=sdf(q)+gA*(.80-lumps(q,1.5))*1.75,g2=sdf(p+L*1.1)+gA*.45,nl=clamp((g1-g)/.42,-1.,1.);
   float lit=smoothstep(-1.05,.95,nl)*mix(.45,1.,smoothstep(-1.1,.45,g2)),fold=smoothstep(.22,.66,n)*.58+smoothstep(.22,.74,m)*.42,skyv=smoothstep(-.3,2.9,p.y);
   float v=uMid+lit*.56+(fold-.5)*.48+(skyv-.5)*.20;vec3 c=mix(uFoamLo,uFoamHi,clamp(v,0.,1.));c=mix(c,c*uFoamTint,(1.-smoothstep(.25,.80,v))*.75);
   float al=1.-exp(-den*den*mix(26.,13.,smoothstep(1.2,3.2,p.y))*ds);C+=T*al*c;T*=1.-al;if(fd<0.&&T<.72)fd=t;}
  t+=mix(.105,.060,den);}
 float al=1.-T;if(al<.012)discard;if(al>.97){C/=al;al=1.;}vec3 col=C/max(al,1e-3);o=vec4(grade(col)*al,al);float q=clamp((fd<0.?t:fd)/220.,0.,.9999)*255.;oD=vec4(floor(q)/255.,fract(q),0.,1.);}`;
  // the shape of that cloud: three moving parts per slice. Row 0 the crest end, row 1 the toe on the face, row 2 the burst above them.
  const shape=new Float32Array(VN*3*4);
  const key=(K,s,i)=>{let a=0;while(a<K.length-2&&s>K[a+1][0])a++;const p=K[a],q=K[a+1],t=clamp((s-p[0])/(q[0]-p[0]),0,1);return lerp(p[i],q[i],t*t*(3-2*t))};
  //            s     crest y  z    r     toe y  z    r    burst y  z   r
  const BAR=[[-6,3.8,-1.0,-.9,3.8,-1.0,-.9,3.8,-1.0,-.9],[-1,3.85,-1.0,-.40,3.80,-.95,-.40,3.8,-1.0,-.9],[1,3.8,-.90,-.36,3.4,-.20,-.36,3.6,-.8,-.9],[2.8,3.6,-.70,-.32,2.5,.55,-.28,3.0,-.3,-.8],[4.3,3.3,-.60,-.30,.40,2.00,-.05,.50,2.15,-.25],[4.8,3.2,-.60,-.25,.24,2.15,.34,.55,2.20,.30],[5.2,3.5,-.80,-.02,.24,2.35,.66,.95,2.20,.80],[5.9,3.45,-.70,.46,.28,2.80,.68,1.75,1.90,1.30],[6.8,3.2,-.55,.72,.32,3.10,.76,2.50,1.45,1.68],[8.2,3.15,-.50,.86,.36,3.75,.80,3.05,1.20,1.74],[10.5,3.25,-.45,.88,.36,4.75,.76,3.05,1.12,1.56],[14,2.70,-.85,.84,.34,6.10,.74,2.45,1.40,1.46],[21,2.10,-1.05,.70,.28,7.00,.62,1.75,1.60,1.20],[42,1.05,-1.2,.45,.16,6.0,.40,.9,1.0,.65]];
  const P0=[0,0,0];
  function setShape(curl,hollow,time){for(let i=0;i<VN;i++){const s=VS0+VL*i/(VN-1),x=s+curl,o=i*4,h=hollow,n1=.5*Math.sin(x*.41+1.1)+.3*Math.sin(x*.93+time*.21)+.2*Math.sin(x*1.9+.7),n2=.6*Math.sin(x*.23+2.2)+.4*Math.sin(x*.61+.4+time*.13);
      // crumbling wave: the foam starts as a bead on the lip and slides down the face while the curl runs on
      const ss=s+.45*n1,ft=lerp(1,-.10,sstep(-1.7,3.9,ss)),c=Wave.pos(x,.965),t=Wave.pos(x,ft),g=sstep(-2.2,3.0,ss),fade=1-.42*sstep(12,40,s),run=1.7*sstep(3.6,14,s);
      const a=[c[1]+.06*g,c[2]+.10*g,lerp(-.12,.44,g)*fade,t[1]+lerp(-.02,.16,g),t[2]+lerp(.02,.10,g)+run,lerp(-.12,.46,sstep(-2.0,3.6,ss))*fade,lerp(c[1],t[1],.40)+.20*n2*g+.10,lerp(c[2],t[2],.42)+run*.45+.12,lerp(-.25,.92,sstep(-.6,6.5,ss))*fade*(1+.16*n2)];
      const b=[];for(let k=1;k<10;k++)b.push(key(BAR,s,k));const up=1+.17*n2*sstep(5,8,s);b[0]*=up;b[6]*=up;b[8]*=1+.10*n1*sstep(5,8,s);b[4]+=.55*n1*sstep(4,9,s);{const z=Wave.bend(s);b[1]+=z;b[4]+=z;b[7]+=z}
      const v=a.map((q,k)=>lerp(q,b[k],h)),amp=r=>clamp(r*.92,.02,.62);
      shape.set([v[0],v[1],v[2],amp(v[2])],o);shape.set([v[3],v[4],v[5],amp(v[5])],o+VN*4);shape.set([v[6],v[7],v[8],.86],o+VN*8)}return shape}
  const volUpFS=`#version 300 es
precision highp float;in vec2 vU;uniform sampler2D uVol;uniform vec2 uPx;out vec4 o;void main(){vec4 c=texture(uVol,vU)*.36;c+=(texture(uVol,vU+uPx*vec2(.9,.35))+texture(uVol,vU+uPx*vec2(-.35,.9))+texture(uVol,vU-uPx*vec2(.9,.35))+texture(uVol,vU-uPx*vec2(-.35,.9)))*.16;if(c.a<.004)discard;o=c;}`;

  // ---------------------------------------------------------------- spindrift: the offshore wind lifting the top of the wave
  const mistVS=COMMON+SURF+`in vec2 aG;uniform mat4 uVP;out vec4 vM;out vec3 vP;
void main(){float s=mix(-16.,mix(5.,8.5,uHollow),aG.x),v=aG.y;vec4 t;vec3 p=at(s,NF+NC-1.+NB*(.10+.32*uHollow),t);float x=p.x,g=textureLod(uN,vec2(x*.031,uTime*.02),0.).r,g2=textureLod(uN,vec2(x*.10+.4,uTime*.045),0.).r,gust=smoothstep(.34,.70,g*.62+g2*.38);float ht=(.30+1.55*smoothstep(-9.,-.5,s))*(.55+1.15*gust);
 p+=vec3(.55,.55,-1.15)*ht*v-vec3(0.,.12,0.)*(1.-v);p.y+=ht*.22*v*(1.-v);vP=p;vM=vec4(x,v,ht,(1.-uHollow)*smoothstep(-16.,-4.,s)*(1.-smoothstep(mix(1.5,5.,uHollow),mix(5.,8.5,uHollow),s))*(.45+.55*gust));gl_Position=uVP*vec4(p,1.);}`;
  const mistFS=COMMON+`in vec4 vM;in vec3 vP;out vec4 o;void main(){float x=vM.x-vM.y*vM.z*.55,v=vM.y,h=v*vM.z;float w=(texture(uN,vec2(x*.11,h*.16-uTime*.15)).r-.5)*.5,a=texture(uN,vec2(x*.16+w,h*.20-uTime*.26)).r,b=texture(uN,vec2(x*.47+w*1.6,h*.42-uTime*.52)+.3).r,c=texture(uN,vec2(x*2.6,h*1.9-uTime*1.5)).b;
 float d=a*.50+b*.38+c*.12,k=smoothstep(.24+v*.30,.84+v*.10,d)*sq(1.-v)*smoothstep(0.,.10,v)*vM.w*.80;k=max(k,smoothstep(.62,.74,c*.6+b*.4)*exp(-h*5.)*smoothstep(0.,.03,v)*vM.w*.55);if(k<.006)discard;vec3 q=mix(uFoamLo,uFoamHi,.72+.3*(d-.5));o=vec4(grade(q)*k,k);}`;

  // ---------------------------------------------------------------- the last pass: lens, film and print
  const dsFS=`#version 300 es
precision highp float;in vec2 vU;uniform sampler2D uN;uniform vec2 uPx;out vec4 o;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++)c+=texture(uN,vU+uPx*(vec2(i&1,i>>1)*2.-1.)).rgb;o=vec4(c*.25,1.);}`;
  const blFS=`#version 300 es
precision highp float;in vec2 vU;uniform sampler2D uN;uniform vec2 uPx;out vec4 o;void main(){vec3 c=texture(uN,vU).rgb*.227;c+=(texture(uN,vU+uPx*1.385).rgb+texture(uN,vU-uPx*1.385).rgb)*.316;c+=(texture(uN,vU+uPx*3.231).rgb+texture(uN,vU-uPx*3.231).rgb)*.0703;o=vec4(c,1.);}`;
  const outFS=`#version 300 es
precision highp float;in vec2 vU;uniform sampler2D uN,uB;uniform vec2 uPx;uniform float uTime,uDuo,uGrain,uSoft;out vec4 o;
float hs(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec3 c=texture(uN,vU).rgb,s=(texture(uN,vU+uPx*vec2(.7,.7)).rgb+texture(uN,vU+uPx*vec2(-.7,.7)).rgb+texture(uN,vU+uPx*vec2(.7,-.7)).rgb+texture(uN,vU-uPx*.7).rgb)*.25;c=mix(c,s,uSoft);vec3 b=texture(uB,vU).rgb;c=1.-(1.-c)*(1.-max(b-.62,0.)*.34);c=mix(c,b,.045);
 vec2 q=vU-.5;c*=1.-dot(q,q)*.20;float n=hs(gl_FragCoord.xy+fract(uTime*7.13)*vec2(517.,313.))-.5+(hs(floor(gl_FragCoord.xy*.5)+fract(uTime*5.7)*vec2(211.,97.))-.5)*.8,l=dot(c,vec3(.3,.6,.1));c+=n*uGrain*(1.-.55*l)*mix(.30,1.,smoothstep(.05,.27,l));
 if(uDuo>.5){float g=dot(c,vec3(.3,.6,.1));c=mix(mix(mix(vec3(.050,.092,.098),vec3(.200,.385,.400),smoothstep(0.,.46,g)),vec3(.385,.755,.765),smoothstep(.34,.68,g)),vec3(.80,.99,.995),smoothstep(.60,1.,g));}
 o=vec4(c,1.);}`;
  return{COMMON,SURF,CAPS,OVER,quadVS,skyVS,skyFS,waveVS,waveFS,volVS,volFS,volUpFS,mistVS,mistFS,dsFS,blFS,outFS,setShape,VN};
})();
