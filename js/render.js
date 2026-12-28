// Everything that is drawn, in order: sky and sea, the wave, whitewater, wake, board, body, spray, then the film it is printed on.
const Render=(()=>{
  const lin=h=>{const n=parseInt(h.slice(1),16);return[(n>>16)/255,(n>>8&255)/255,(n&255)/255].map(v=>Math.pow(v,2.2))};
  // four film stocks. Every water, foam and sky colour is sampled from the clip that look comes from; ramp runs from trough to crest.
  const STOCKS={
    backlit:{label:'Backlit',skyTop:'#cbc4ba',skyLow:'#d3cdc1',sea:'#8f9294',seaHi:'#bdbbb2',deep:'#35321f',face:'#4d4d2a',ramp:['#605340','#483f29','#403c21','#636236','#98986a'],glow:'#adab79',foamHi:'#f3e8d6',foamLo:'#8e8471',foamTint:'#e2dfc6',sun:'#ffe9bf',hill:'#b7b0ab',sunDir:[-.42,.50,-.76],glowAmt:.60,glint:.10,grade:[0,1.05,1.0,1.0],mid:.30,lace:.0,haze:.42,sheet:.85,shore:.72,mist:.36,lines:.75,grain:.030,soft:.45},
    cold:{label:'Cold green',skyTop:'#959ea6',skyLow:'#b3b9be',sea:'#838d92',seaHi:'#adb6ba',deep:'#26332f',face:'#1c382c',ramp:['#2f3c3a','#21322c','#1b3026','#22382d','#33513f'],glow:'#44614f',foamHi:'#eceef1',foamLo:'#7d868c',foamTint:'#c4dede',sun:'#f3f5f6',hill:'#9da3a7',sunDir:[.32,.80,.42],glowAmt:.42,glint:.02,grade:[0,1.05,1.0,1.0],mid:.20,lace:.34,haze:.30,sheet:.95,shore:0,mist:.32,lines:.55,grain:.028,soft:.45},
    teal:{label:'Teal print',skyTop:'#9caaaa',skyLow:'#abb9b9',sea:'#8f9c9c',seaHi:'#bac7c7',deep:'#12292b',face:'#1b4143',ramp:['#4b5657','#394445','#303b3b','#374344','#55696a'],glow:'#7d9293',foamHi:'#ffffff',foamLo:'#8c9e9e',foamTint:'#dceaea',sun:'#f0ffff',hill:'#86cdce',sunDir:[.25,.72,.52],glowAmt:.40,glint:.10,grade:[1,1.08,0,1.0],mid:.26,lace:.22,haze:.30,sheet:.9,shore:1.25,mist:.30,lines:.7,grain:.034,soft:.45},
    dusk:{label:'Last light',skyTop:'#5e5f63',skyLow:'#6a696a',sea:'#66676a',seaHi:'#878480',deep:'#2a2c2a',face:'#3f433d',ramp:['#55585a','#4a4e4b','#3c403b','#393d36','#4d5246'],glow:'#8c8c70',foamHi:'#f2cda3',foamLo:'#716e73',foamTint:'#c3c4c2',sun:'#ffc88c',hill:'#6b696c',sunDir:[.80,.36,.42],glowAmt:.38,glint:.05,grade:[0,1.06,1.0,1.0],mid:.17,lace:.0,haze:.30,sheet:.0,shore:0,mist:.46,lines:1,grain:.034,soft:.5}
  };
  const{COMMON,SURF,CAPS,OVER}=Water;
  // --- wake ribbon
  const ribVS=COMMON+`in vec3 aP;in vec3 aU;uniform mat4 uVP;out vec3 vU;out vec3 vP;void main(){vU=aU;vP=aP;vec4 p=uVP*vec4(aP,1.);p.z-=.0006*p.w;gl_Position=p;}`;
  const ribFS=COMMON+`in vec3 vU,vP;out vec4 o;uniform float uFlow;void main(){vec2 q=vec2(vP.x,vU.y);float ed=1.-abs(vU.x),r=texture(uN,q*vec2(.19,.23)).r,g=texture(uN,q*vec2(.62,.70)).r,h=texture(uN,q*vec2(2.3,2.5)).r,cv=vU.z*smoothstep(-.05,.62,ed+(r-.5)*1.3+(g-.5)*.6);vec4 a=texture(uFm,q*vec2(.27,.30)+(r-.5)*.12),b=texture(uFm,q*vec2(.86,.95)+.4+(g-.5)*.08);
 float d=cv*1.55-1.+(min(a.r*2.2,b.r*1.9+.35)-.75)*.62+(g-.5)*.9+(h-.5)*.55,k=smoothstep(-.30,.75,d)*.80*smoothstep(0.,.10,cv);if(k<.01)discard;vec3 c=mix(uFoamLo,uFoamHi,clamp(.42+.45*d+.5*(h-.5),0.,1.));o=vec4(grade(c)*k,k);}`;
  // --- spray fan: a thrown sheet of water, streaked along the direction it was thrown
  const fanVS=COMMON+`in vec3 aP;in vec4 aU;uniform mat4 uVP;out vec4 vU;out vec3 vP;void main(){vU=aU;vP=aP;gl_Position=uVP*vec4(aP,1.);}`;
  const fanFS=COMMON+`in vec4 vU;in vec3 vP;out vec4 o;uniform sampler2D uDepth;uniform vec3 uZ;float zl(float z){return 2.*uZ.x*uZ.y/(uZ.y+uZ.x-(2.*z-1.)*(uZ.y-uZ.x));}void main(){float h=vU.y,al=vU.z,ag=vU.w;float a=texture(uN,vec2(vU.x*.55,h*.13-ag*.10)).g,b=texture(uN,vec2(vU.x*1.7,h*.36-ag*.22)+.3).g,f=texture(uN,vec2(vU.x*4.6,h*1.9-ag*.3)).b,l=texture(uN,vec2(vU.x*.16,h*.09)+.5).r;
 float d=a*.42+b*.34+f*.28+(l-.5)*.45,br=ag*ag*.62+h*h*.40-.06;float k=smoothstep(br-.04,br+.34,d)*smoothstep(1.02,.76,h+(b-.5)*.34)*smoothstep(-.10,.24,h+(a-.5)*.45+.34-ag*1.25)*smoothstep(.0,.13,h+(b-.5)*.10+ag*-.10+.02)*al;if(uZ.z>.5)k*=smoothstep(0.,.42,zl(texelFetch(uDepth,ivec2(gl_FragCoord.xy),0).r)-zl(gl_FragCoord.z)+(b-.5)*.16);if(k<.012)discard; // it melts into the face where it falls back on it, instead of being cut off there
 float t=.34+(a-.5)*.75+(b-.5)*.55+(f-.5)*.35+h*.30+.12*(1.-ag);vec3 c=mix(uFoamLo,uFoamHi,clamp(t+.12,0.,1.));o=vec4(grade(c)*k,k);}`;
  // --- board
  const brdVS=COMMON+`in vec3 aP,aN;in vec3 aUV;uniform mat4 uVP,uM;out vec3 vP,vN,vUV;void main(){vec4 p=uM*vec4(aP,1.);vP=p.xyz;vN=mat3(uM)*aN;vUV=aUV;gl_Position=uVP*p;}`;
  const brdFS=COMMON+CAPS+OVER+`in vec3 vP,vN,vUV;out vec4 o;uniform sampler2D uArt;uniform float uWet;uniform vec3 uFA[2],uFB[2];
float foot(vec3 p){float k=1.;for(int i=0;i<2;i++){vec3 b=uFB[i]-uFA[i],a=p-uFA[i];float h=clamp(dot(a,b)/max(dot(b,b),1e-6),0.,1.),d=length(a-b*h);k*=1.-.62*smoothstep(.088,.022,d);}return k;}
void main(){vec3 n=normalize(vN),V=normalize(uCam-vP);vec3 a=vUV.z<1.5?pow(texture(uArt,vec2(vUV.x*.5+(vUV.z>.5?.5:0.),vUV.y)).rgb,vec3(2.2)):vec3(.045);
 float sun=clamp(dot(n,uSun),0.,1.),sh=bodyShade(vP+n*.012,uSun,9.),ao=bodyShade(vP+n*.01,n,1.6)*foot(vP);vec3 amb=mix(mix(uFace,uSea,.5)*.55+.05,mix(uSkyLow,uSkyTop,.4)*.85+.06,n.y*.5+.5);sh*=foot(vP);vec3 c=a*((amb+mix(uSkyLow,uFoamHi,.5)*.34*max(n.z,0.))*mix(.30,1.,ao)+uSunC*sun*sh*.62);
 float fr=.03+.97*pow(1.-clamp(dot(n,V),0.,1.),5.);vec3 R=reflect(-V,n);c=mix(c,skyc(max(R.y,0.)),fr*.55);c+=uSunC*pow(max(dot(R,uSun),0.),90.)*.45*sh;o=vec4(over(grade(c),vP),1.);}`;
  // --- spray
  const parVS=COMMON+`in vec2 aQ;in vec4 iA,iB,iC;uniform mat4 uVP;uniform vec3 uRgt,uUp;out vec2 vQ;out vec4 vC;out vec2 vH;void main(){vec3 v=iB.xyz;float k=iC.y;vec2 pv=vec2(dot(v,uRgt),dot(v,uUp));float sp=length(pv);vec2 ax=sp>.01?pv/sp:vec2(0.,1.);vec2 q=aQ;float st=k<.5?1.+min(sp*.20,2.6):1.+min(sp*.10,.9);vec2 s=k<.5||k>1.5?vec2(ax*q.y*st+vec2(-ax.y,ax.x)*q.x):mat2(cos(iC.x*6.28+iC.z*.6),sin(iC.x*6.28+iC.z*.6),-sin(iC.x*6.28+iC.z*.6),cos(iC.x*6.28+iC.z*.6))*q;vec3 p=iA.xyz+(uRgt*s.x+uUp*s.y)*iA.w;vQ=q;vC=vec4(iB.w,iC.x,k,iC.w);gl_Position=uVP*vec4(p,1.);vH=vec2(1.,iA.w);if(k>.5){vec3 q3=iA.xyz+normalize(uCam-iA.xyz)*iA.w*1.1;vec4 b=uVP*vec4(q3,1.);gl_Position.z=b.z/b.w*gl_Position.w;
 // height above the water where this puff stands, so it melts into the surface instead of being sliced by it
 float t=max(.24-q3.z,0.),h=q3.z>.24?mix(.29,-.08,smoothstep(.24,1.5,q3.z)):.29+.45*t+.45*t*t;vH.x=(p.y-min(h,iA.y+iA.w*.4))/(.10+.55*iA.w);}}`;
  const parFS=COMMON+`in vec2 vQ;in vec4 vC;in vec2 vH;out vec4 o;void main(){float r=length(vQ),a;vec3 c;if(vC.z<.5){a=smoothstep(1.,.25,r)*vC.x;c=mix(uFoamHi,uFoamLo,.10+vC.w*.35);}else{vec2 sd=vC.yy*vec2(7.3,3.9);float big=smoothstep(.10,.50,vH.y),t1=texture(uN,vQ*.17+sd).r-.5,t2=texture(uN,vQ*.45+sd*1.7).r-.5,t3=texture(uN,vQ*1.25+sd*.6).r-.5,gr=texture(uN,vQ*mix(1.6,3.2,big)+sd*2.3).r-.5;
  float e=.80-r+t1*2.0+t2*1.05+t3*.55,th=mix(-.05,.34,big);a=smoothstep(th,th+mix(.42,.70,big),e)*smoothstep(1.,.55,r+t2*.35)*clamp(.85+gr*mix(1.2,2.6,big)+t3,0.,1.)*smoothstep(.0,1.,vH.x)*vC.x*(vC.z<1.5?.45:1.);
  float li=clamp(.5+dot(normalize(vec3(vQ*.55-vec2(t1,t2)*1.1,.85)),normalize(vec3(uSun.x*.5,.85,.25)))*.46,0.,1.);c=mix(uFoamLo*.92,uFoamHi,clamp((vC.z<1.5?uMid+.15:max(uMid,.45))+(li-.5)*.85+t3*.7+gr*.5+(.5-vC.w)*.16,0.,1.));}
 if(a<.004)discard;o=vec4(grade(c)*a,a);}`;

  let ms=null,flat=null,vol=null,q1=null,q2=null,samples=4,cloud=.5,tried=false;
  let gl,P={},Me={},TX={},stock='backlit',S={},cnv;
  function boardMesh(){const p=[],n=[],u=[],I=[];const NX=54,NR=22,L=.90,out=x=>{const t=x/L,nose=Math.pow(clamp(1-Math.pow(Math.max(0,t+.10)/1.10,2.05),0,1),.74),tail=t<0?1-.40*Math.pow(-t,2.5):1;return .2425*(t>-.10?nose:1)*tail},rock=x=>x>0?.115*Math.pow(x/L,2.7):.048*Math.pow(-x/L,2.2),thk=x=>.030*(1-.62*Math.pow(Math.abs(x/L),2.6));
    for(const side of[0,1]){const b=p.length/3;for(let i=0;i<=NX;i++){const x=-L+2*L*(.5-.5*Math.cos(Math.PI*i/NX))*.9995+.0002,w=Math.max(out(x),.002),y0=rock(x),h=thk(x);for(let k=0;k<=NR;k++){const a=(k/NR*2-1),z=Math.sin(a*Math.PI/2)*w,e=Math.sqrt(Math.max(0,1-Math.pow(Math.abs(z/w),side?2.6:4.2)));const y=side?y0-h*.95*e+(.004*Math.cos(z/w*3.1))*e*(x<.3?1:0):y0+h*.85*e;p.push(x,y,z);u.push(z/.56+.5,(x+L)/(2*L),side);n.push(0,0,0)}}
      const m=NR+1;for(let i=0;i<NX;i++)for(let k=0;k<NR;k++){const a=b+i*m+k,c=a+m;side?I.push(a,a+1,c,c,a+1,c+1):I.push(a,c,a+1,a+1,c,c+1)}}
    for(const[fx,fz,cant,h]of[[-.60,.150,.12,.112],[-.60,-.150,-.12,.112],[-.795,0,0,.108]])for(const s of[1,-1]){const b=p.length/3,y=rock(fx)-.022;for(const[a,d]of[[.055,0],[-.055,0],[-.085,h],[-.050,h*.75],[.0,h*.5]]){p.push(fx+a+(fz?0:0),y-d,fz+cant*d+s*.003*(1-d/h));u.push(0,0,2);n.push(0,0,0)}s>0?I.push(b,b+1,b+4,b+1,b+3,b+4,b+1,b+2,b+3):I.push(b,b+4,b+1,b+1,b+4,b+3,b+1,b+3,b+2)}
    for(let i=0;i<I.length;i+=3){const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3,e1=[p[b]-p[a],p[b+1]-p[a+1],p[b+2]-p[a+2]],e2=[p[c]-p[a],p[c+1]-p[a+1],p[c+2]-p[a+2]],q=V.cross(e1,e2);for(const j of[a,b,c]){n[j]+=q[0];n[j+1]+=q[1];n[j+2]+=q[2]}}
    for(const side of[0,1]){let m=0;for(let i=0;i<n.length/3;i++)if(u[i*3+2]===side)m+=n[i*3+1];if(side?m>0:m<0)for(let i=0;i<n.length/3;i++)if(u[i*3+2]===side){n[i*3]*=-1;n[i*3+1]*=-1;n[i*3+2]*=-1}}
    for(let i=0;i<n.length;i+=3){const l=Math.hypot(n[i],n[i+1],n[i+2])||1;n[i]/=l;n[i+1]/=l;n[i+2]/=l}return{p:new Float32Array(p),n:new Float32Array(n),u:new Float32Array(u),I:new Uint32Array(I)}}
  function boardArt(){ // left half deck, right half bottom; hand-drawn, no logos
    const c=document.createElement('canvas');c.width=1024;c.height=1024;const x=c.getContext('2d'),R=(s=>()=>{s=(s*16807)%2147483647;return s/2147483647})(77);x.fillStyle='#f3f1ea';x.fillRect(0,0,1024,1024);
    const Y=m=>(m+.9)/1.8*1024,X=(z,s)=>(z/.56+.5)*512+s*512;
    x.fillStyle='rgba(196,188,166,.40)';for(let i=0;i<420;i++){const m=-.40+R()*.95,z=(R()-.5)*.34;x.beginPath();x.arc(X(z,0),Y(m),3+R()*8,0,7);x.fill()}
    x.strokeStyle='rgba(120,112,96,.55)';x.lineWidth=4;for(const s of[0,1]){x.beginPath();x.moveTo(X(0,s),0);x.lineTo(X(0,s),1024);x.stroke()}
    x.fillStyle='#1d1f22';x.beginPath();x.roundRect(X(-.165,0),Y(-.868),X(.165,0)-X(-.165,0),Y(-.52)-Y(-.868),22);x.fill();x.strokeStyle='#3a3d42';x.lineWidth=4;for(let i=0;i<12;i++){x.beginPath();x.moveTo(X(-.15,0),Y(-.85+i*.028));x.lineTo(X(.15,0),Y(-.85+i*.028));x.stroke()}
    // paint-pen scrawl under the front foot, a slash and a zigzag up the nose
    x.strokeStyle='#121316';x.lineCap='round';x.lineJoin='round';for(let i=0;i<34;i++){x.lineWidth=5+R()*8;const m=-.06+R()*.42,z=-.16+R()*.32;x.beginPath();x.moveTo(X(z,0),Y(m));let a=R()*6.28;for(let k=0,px=X(z,0),py=Y(m);k<7;k++){a+=(R()-.5)*2.4;px+=Math.cos(a)*19;py+=Math.sin(a)*17;x.lineTo(px,py)}x.stroke()}
    x.lineWidth=17;x.beginPath();x.moveTo(X(-.105,0),Y(.50));x.lineTo(X(-.035,0),Y(.62));x.lineTo(X(.03,0),Y(.50));x.lineTo(X(.095,0),Y(.62));x.stroke();x.fillStyle='#d9482a';x.fillRect(X(-.11,0),Y(.415),X(.11,0)-X(-.11,0),32);
    x.fillStyle='#121316';x.beginPath();x.moveTo(X(-.13,1),Y(.30));x.lineTo(X(.13,1),Y(.21));x.lineTo(X(.13,1),Y(.35));x.lineTo(X(-.13,1),Y(.44));x.fill();x.fillStyle='#d9482a';x.fillRect(X(-.13,1),Y(.06),X(.13,1)-X(-.13,1),46);x.strokeStyle='#121316';x.lineWidth=17;x.beginPath();x.moveTo(X(-.105,1),Y(.50));x.lineTo(X(-.035,1),Y(.62));x.lineTo(X(.03,1),Y(.50));x.lineTo(X(.095,1),Y(.62));x.stroke();return c}

  const MAXP=6000,PD=new Float32Array(MAXP*12),MAXR=420,RD=new Float32Array(MAXR*5*6),MAXF=520,FH=14,FD=new Float32Array(MAXF*FH*7);
  function init(canvas){cnv=canvas;gl=GL.init(canvas);if(!gl)return false;ms=flat=vol=q1=q2=null;tried=false;const W=Water,tri=()=>({aP:{n:2,data:new Float32Array([-1,-1,3,-1,-1,3])}});
    [TX.n,TX.g]=GL.noiseTex();TX.rip=GL.rippleTex();TX.sea=GL.seaTex();TX.fm=GL.foamTex();TX.bil=GL.billowTex(64);TX.a=GL.texH(Wave.NU,Wave.NS,Wave.A.tab);TX.b=GL.texH(Wave.NU,Wave.NS,Wave.B.tab);TX.shape=GL.texH(W.VN,3,W.setShape(0,0,0));TX.art=GL.texCanvas(boardArt());
    P.sky=GL.prog(W.skyVS,W.skyFS,'sky');P.wave=GL.prog(W.waveVS,W.waveFS,'wave');P.vol=GL.prog(W.volVS,W.volFS,'whitewater');P.up=GL.prog(W.quadVS,W.volUpFS,'lay');P.mist=GL.prog(W.mistVS,W.mistFS,'mist');P.ds=GL.prog(W.quadVS,W.dsFS,'half');P.bl=GL.prog(W.quadVS,W.blFS,'blur');P.out=GL.prog(W.quadVS,W.outFS,'film');
    P.rib=GL.prog(ribVS,ribFS,'wake');P.brd=GL.prog(brdVS,brdFS,'board');Body.init(gl);P.par=GL.prog(parVS,parFS,'spray');P.fan=GL.prog(fanVS,fanFS,'fan');
    for(const k of['sky','vol','up','ds','bl','out'])Me[k]=GL.mesh(P[k],tri());
    // columns crowd together where the lip is thrown and spread out along the shoulder
    const xs=[];for(let x=Wave.S0;x<Wave.S1-.01;x+=x<-18?.7:x<-6?.28:x<-3.5?.14:x<8?.075:x<13?.16:.6)xs.push(x);xs.push(Wave.S1);const wg=new Float32Array(xs.length*Wave.NU*2);let k=0;for(const x of xs)for(let j=0;j<Wave.NU;j++){wg[k++]=x;wg[k++]=j}Me.wave=GL.mesh(P.wave,{aG:{n:2,data:wg}},GL.grid(xs.length,Wave.NU));
    {let a=0,b=0;xs.forEach((x,i)=>{if(x<-3.4)a=i;if(x<9)b=i});const J=[],n0=Wave.NF+Math.floor(Wave.NC*.70),n1=Wave.NF+Wave.NC+Math.ceil(Wave.NB*.46);for(let i=b;i>=a;i--)for(let j=n0;j<n1;j++){const p=i*Wave.NU+j,q=p+Wave.NU;J.push(p,q,p+1,p+1,q,q+1)}Me.lip=GL.mesh(P.wave,{aG:{n:2,data:wg}},new Uint32Array(J))}
    const fg=(nx,ny)=>{const a=new Float32Array(nx*ny*2);let k=0;for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){a[k++]=i/(nx-1);a[k++]=j/(ny-1)}return a};Me.mist=GL.mesh(P.mist,{aG:{n:2,data:fg(150,10)}},GL.grid(150,10));
    const b=boardMesh();Me.brd=GL.mesh(P.brd,{aP:{n:3,data:b.p},aN:{n:3,data:b.n},aUV:{n:3,data:b.u}},b.I);
    Me.par=GL.mesh(P.par,{aQ:{n:2,data:new Float32Array([-1,-1,1,-1,-1,1,1,1])}},null,{bytes:PD.byteLength,stride:48,layout:[['iA',4,0],['iB',4,16],['iC',4,32]]});
    const ri=GL.grid(MAXR,5);Me.rib=GL.mesh(P.rib,{aP:{n:3,data:RD,stride:24,off:0,dyn:1}},ri);{gl.bindVertexArray(Me.rib.vao);const l=P.rib.attr('aU');gl.bindBuffer(gl.ARRAY_BUFFER,Me.rib.bufs.aP);if(l>=0){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,3,gl.FLOAT,false,24,12)}gl.bindVertexArray(null)}
    Me.fan=GL.mesh(P.fan,{aP:{n:3,data:FD,stride:28,off:0,dyn:1}},GL.grid(MAXF,FH));gl.bindVertexArray(Me.fan.vao);{const l=P.fan.attr('aU');gl.bindBuffer(gl.ARRAY_BUFFER,Me.fan.bufs.aP);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,4,gl.FLOAT,false,28,12)}gl.bindVertexArray(null);
    setStock(stock);return true}
  function setStock(n){stock=n;const s=STOCKS[n];S={uSkyTop:lin(s.skyTop),uSkyLow:lin(s.skyLow),uSea:lin(s.sea),uSeaHi:lin(s.seaHi),uDeep:lin(s.deep),uFace:lin(s.face),uGlow:lin(s.glow),uFoamHi:lin(s.foamHi),uFoamLo:lin(s.foamLo),uFoamTint:lin(s.foamTint),uRamp:s.ramp.flatMap(lin),uHaze:s.haze,uSheet:s.sheet,uShore:s.shore,uMist:s.mist,uLines:s.lines,uGrain:s.grain,uSoft:s.soft,uSunC:lin(s.sun),uHill:lin(s.hill),uSun:V.norm(s.sunDir),uGlowAmt:s.glowAmt,uGlint:s.glint,uMid:s.mid,uGrade:s.grade,uLace:s.lace}}
  let fixed=null; // a size of its own, for a still or a video
  function resize(scale){const w=fixed?fixed[0]:Math.max(2,Math.round(cnv.clientWidth*scale)),h=fixed?fixed[1]:Math.max(2,Math.round(cnv.clientHeight*scale));if(cnv.width!==w||cnv.height!==h){cnv.width=w;cnv.height=h}return w/h}
  function targets(){const w=cnv.width,h=cnv.height,vw=Math.max(2,Math.round(w*cloud)),vh=Math.max(2,Math.round(h*cloud));if(!ms||ms.w!==w||ms.h!==h){[ms,flat,q1,q2].forEach(GL.drop);const n=Math.min(samples,gl.getParameter(gl.MAX_SAMPLES));ms=GL.target(w,h,{samples:n,depth:1});flat=GL.target(w,h,{depth:1});const a=Math.max(2,w>>2),b=Math.max(2,h>>2);q1=GL.target(a,b);q2=GL.target(a,b)}
    if(!vol||vol.w!==vw||vol.h!==vh){GL.drop(vol);vol=GL.target(vw,vh,{n:2})}}
  const FAR=new Float32Array(6).fill(1e4),CK=new Float32Array(28);
  const chunks=(L,x)=>{CK.fill(0);if(L){const q=L.filter(c=>c.t>=0).sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x));for(let i=0;i<7&&i<q.length;i++){const c=q[i];CK.set([c.x,c.w,c.L*(c.a>.2?1:c.a*5),c.seed+(c.a<1?0:0)],i*4)}}return CK};
  const into=t=>{gl.bindFramebuffer(gl.FRAMEBUFFER,t?t.fbo:null);gl.viewport(0,0,t?t.w:cnv.width,t?t.h:cnv.height)},full=(p,m,o)=>{P[p].use(o);gl.bindVertexArray(Me[m].vao);gl.drawArrays(gl.TRIANGLES,0,3)};
  // f: {cam:{eye,at,fov}, time, flow, curl, hollow, rig:{J,F}, board:{m}, parts:n, ribs:n, studio}
  function frame(f){
    const asp=cnv.width/cnv.height,near=f.cam.near||4,far=f.cam.far||900,view=M.look(f.cam.eye,f.cam.at,[0,1,0]),VP=M.mul(M.persp(f.cam.fov,asp,near,far),view),rt=[view[0],view[4],view[8]],up=[view[1],view[5],view[9]],fw=[-view[2],-view[6],-view[10]],tf=Math.tan(f.cam.fov/2);
    targets();into(ms);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    GL.bind(0,TX.n);GL.bind(1,TX.g);GL.bind(2,TX.a);GL.bind(3,TX.b);GL.bind(4,TX.art);GL.bind(5,TX.rip);GL.bind(6,TX.sea);GL.bind(12,TX.fm);GL.bind(7,TX.bil,1);GL.bind(8,TX.shape);GL.bind(9,flat.depth);GL.bind(10,vol.tex[0]);GL.bind(11,vol.tex[1]);
    const base={...S,uVP:VP,uCam:f.cam.eye,uTime:f.time,uFlow:f.flow,uN:0,uG:1,uTA:2,uTB:3,uArt:4,uRip:5,uSeaT:6,uFm:12,uN3:7,uShape:8,uDepth:9,uVol:10,uVolD:11,uRes:[cnv.width,cnv.height],uCurl:f.curl,uHollow:f.hollow,uLine:[f.line??1,f.tall??1],uRt:V.norm([rt[0],0,rt[2]])};
    const caps=f.caps,cu=caps?{uCA:caps.a,uCB:caps.b,uNCap:caps.n,uSurfer:caps.c}:{uNCap:0,uSurfer:[0,-99,0]},ray={uR:rt,uU:up,uF:fw,uT:[tf*asp,tf]};
    gl.depthMask(false);full('sky','sky',{...base,...ray});gl.depthMask(true);
    if(!f.studio){
      P.wave.use({...base,...cu,uPass:0,uSec:f.feather||0,uCk:chunks(f.chunks,f.cam.eye[0])});gl.bindVertexArray(Me.wave.vao);gl.drawElements(gl.TRIANGLES,Me.wave.count,Me.wave.type,0);
      gl.enable(gl.BLEND);gl.depthMask(false);
      if(f.ribs>1){P.rib.use(base);gl.bindVertexArray(Me.rib.vao);gl.bindBuffer(gl.ARRAY_BUFFER,Me.rib.bufs.aP);gl.bufferSubData(gl.ARRAY_BUFFER,0,RD,0,f.ribs*30);gl.drawElements(gl.TRIANGLES,(f.ribs-1)*24,Me.rib.type,0)}
      // the whitewater is worked out at reduced size against the depth of what is already there, then laid back over it
      gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);if(!tried){while(gl.getError());}GL.blit(ms,flat,gl.DEPTH_BUFFER_BIT);if(!tried){tried=true;if(gl.getError()&&samples){samples=0;GL.drop(ms);ms=null;return frame(f)}}GL.subH(TX.shape,Water.VN,3,Water.setShape(f.curl,f.hollow,f.time));into(vol);GL.bind(8,TX.shape);GL.bind(9,flat.depth);GL.bind(10,null);GL.bind(11,null);gl.clearBufferfv(gl.COLOR,0,[0,0,0,0]);gl.clearBufferfv(gl.COLOR,1,[1,0,0,1]);
      full('vol','vol',{...base,...ray,uMe:f.me||[0,0,0,0],uZ:[near,far],uScl:[cnv.width/vol.w,cnv.height/vol.h]});into(ms);GL.bind(9,null);GL.bind(10,vol.tex[0]);GL.bind(11,vol.tex[1]);gl.enable(gl.BLEND);full('up','up',{uVol:10,uPx:[1/vol.w,1/vol.h]});gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND)}
    else{into(vol);gl.clearBufferfv(gl.COLOR,0,[0,0,0,0]);into(ms)}
    if(f.board){P.brd.use({...base,...cu,uNCap:Math.min(cu.uNCap,10),uSurfer:[f.board[12],f.board[13],f.board[14]],uM:f.board,...(f.rig?Body.feet(f.rig.J,f.rig.F):{uFA:FAR,uFB:FAR})});gl.bindVertexArray(Me.brd.vao);gl.drawElements(gl.TRIANGLES,Me.brd.count,Me.brd.type,0)}
    if(f.rig)Body.draw({...base},cu,f.rig,f.time,samples>0);
    gl.enable(gl.BLEND);gl.depthMask(false);
    if(!f.studio){if(f.hollow>.02){P.wave.use({...base,...cu,uPass:1,uSec:0});gl.bindVertexArray(Me.lip.vao);gl.drawElements(gl.TRIANGLES,Me.lip.count,Me.lip.type,0)}
      P.mist.use(base);gl.bindVertexArray(Me.mist.vao);gl.drawElements(gl.TRIANGLES,Me.mist.count,Me.mist.type,0)}
    if(f.fans>1){GL.bind(9,flat.depth);P.fan.use({...base,uZ:[near,far,f.studio?0:1]});gl.bindVertexArray(Me.fan.vao);gl.bindBuffer(gl.ARRAY_BUFFER,Me.fan.bufs.aP);gl.bufferSubData(gl.ARRAY_BUFFER,0,FD,0,f.fans*FH*7);gl.drawElements(gl.TRIANGLES,(f.fans-1)*(FH-1)*6,Me.fan.type,0)}
    if(f.parts){P.par.use({...base,uRgt:rt,uUp:up});gl.bindVertexArray(Me.par.vao);gl.bindBuffer(gl.ARRAY_BUFFER,Me.par.bufs._inst);gl.bufferSubData(gl.ARRAY_BUFFER,0,PD,0,f.parts*12);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,f.parts)}
    gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);GL.blit(ms,flat,gl.COLOR_BUFFER_BIT);
    into(q1);GL.bind(0,flat.tex[0]);full('ds','ds',{uN:0,uPx:[1/cnv.width,1/cnv.height]});for(const[a,b,d]of[[q1,q2,[1/q1.w,0]],[q2,q1,[0,1/q1.h]],[q1,q2,[2/q1.w,0]],[q2,q1,[0,2/q1.h]]]){into(b);GL.bind(0,a.tex[0]);full('bl','bl',{uN:0,uPx:d})}
    into(null);GL.bind(0,flat.tex[0]);GL.bind(1,q1.tex[0]);full('out','out',{uN:0,uB:1,uPx:[1/cnv.width,1/cnv.height],uTime:f.time,uDuo:S.uGrade[0],uGrain:S.uGrain,uSoft:S.uSoft});
    gl.depthMask(true);gl.bindVertexArray(null)}
  return{init,frame,resize,fix:v=>{fixed=v},setStock,STOCKS,PD,MAXP,RD,MAXR,FD,MAXF,FH,set cloud(v){cloud=v},get cloud(){return cloud},set samples(v){if(v!==samples){samples=v;GL.drop(ms);ms=null}},get stock(){return stock}};
})();
