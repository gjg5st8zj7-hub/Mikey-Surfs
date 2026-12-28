// The ride. Heading phi is measured on the wave face: 0 = down the line, +90 = straight up, -90 = straight at the beach, -180 = back at the curl.
// Turns are not canned animations fired by a button: each one is a stretch of captured surfing whose own heading curve drives the board,
// so the timing between eyes, shoulders, hips and rail stays the way it was filmed. Where you press picks the turn and how long you hold decides how far round it goes; neither ever bends a turn out of shape:
// to come out early, or go further, he crosses over to another filmed turn at the moment the two of them look most alike.
const Sim=(()=>{
  const GR=9.8;let CL={};
  // stretches of footage (seconds in the source clip). a..p = rising (toe side), falling = heel side
  const BT=[{c:'carve',a:.46,p:1.33},{c:'greenA',a:.03,p:.50,cap:58},{c:'snap',a:6.52,p:7.28},{c:'layback',a:2.32,p:2.98},{c:'air2',a:54.02,p:54.45},
    {c:'hack',a:115.32,p:115.87,cap:46},{c:'blow',a:132.32,p:132.78,cap:72},
    {c:'blow',a:132.32,p:132.58,e:.36,then:{c:'floater',a:108.80,p:109.24,cap:71}},{c:'blow',a:132.32,p:132.56,e:.36,then:{c:'vee',a:102.10,p:102.46,cap:100}},
    {c:'blow',a:132.32,p:132.54,e:.36,then:{c:'ring',a:137.42,p:137.66,cap:84}},
    {c:'blast',a:78.44,p:79.26,cap:74},{c:'slob2',a:84.70,p:85.62,cap:68},
    {c:'dA',a:20.56,p:21.30,cap:86},{c:'dB',a:118.50,p:119.44,cap:84},{c:'dC',a:24.98,p:25.76,cap:78},
    {c:'sE',a:2.76,p:3.50,cap:82},{c:'n5',a:4.16,p:5.07,cap:70},{c:'n6',a:.33,p:.93,cap:62},{c:'blow',a:132.32,p:132.56,e:.36,then:{c:'n4',a:8.24,p:8.66,cap:84}},{c:'n1',a:13.72,p:14.57,cap:60},{c:'n3',a:32.62,p:33.42,cap:80},{c:'n2',a:1.90,p:2.52,cap:60},{c:'n7',a:3.98,p:4.80,cap:84},
    {c:'n5',a:4.16,p:5.07,cap:70,e:.50},{c:'n6',a:.33,p:.93,cap:62,e:.48}]; // the ones in the last two rows were filmed on the way into the newer moves, the final pair as low on the wave as he really began them. In the row above those, the last three are what a full drop was filmed running into: folded right over, hips the highest thing on him
  const SET={deep:[0,2,3,6,10,11,12,13,14,15,16,20,22],mid:[0,2,11,14,17],high:[1,5],air:[11,4,19,21],low:[4,1]}; // out in the trough he lays it right over with a hand in the water; from half way up it is a flatter, quicker line
  const LEAD={snap:[2],layback:[3],air:[4],blow:[6],float:[7],vee:[8],clock:[8,6],drop:[8,6,2],ring:[9],blast:[10],slobR:[11],n1:[19],n2:[21],n3:[20],n4:[18],n7:[22]}; // the bottom turn each one is loaded from
  const TOP={carve:{c:'carve',a:1.33,b:2.33,plant:[1.45,2.12]},rail:{c:'greenA',a:.50,b:1.36,plant:[.62,1.28]},check:{c:'check',a:1.77,b:2.36},mid:{c:'mid',a:4.10,b:5.05,plant:[4.35,4.65]},wrap:{c:'wrap',a:2.56,b:3.90,plant:[2.80,3.62]},
    hack:{c:'hack',a:115.87,b:116.90,plant:[116.02,116.50],drag:4.6,path:[[115.80,-.80],[115.93,-.62],[116.10,-.40],[116.30,-.26],[116.50,-.36],[116.70,-.72],[116.87,-1.0],[117.0,-1.1]]},
    gouge:{c:'gouge',a:104.12,b:105.30,plant:[104.25,105.05],drag:3.8,path:[[103.93,-.36],[104.10,-.44],[104.27,-.60],[104.43,-.58],[104.60,-.60],[104.77,-.70],[104.93,-.82],[105.10,-.95],[105.30,-1.10]]},
    // the big one off the back of a drop: in a ball at the lip, front arm thrown straight up, and he lays the whole board over behind it
    fan:{c:'dB',a:119.46,b:120.36,plant:[120.04,120.34]},
    // the back arm goes straight up over his head and he lays the whole thing over under it. One comes round on the open wall and runs back down; the other meets the foam, sinks onto it with a hand down and is carried round.
    // own: the same film running on as the way home. next: when it hands over, and to which filmed recovery. sk: metres from the curl
    n5:{c:'n5',a:5.07,b:6.12,plant:[5.30,5.62],drag:5.2,crest:5.60,path:[[4.93,-1.75],[5.07,-1.43],[5.17,-1.10],[5.27,-.78],[5.37,-.55],[5.47,-.46],[5.60,-.36],[5.73,-.40],[5.87,-.42],[6.0,-.58],[6.13,-.81],[6.27,-1.15],[6.40,-1.42],[6.53,-1.62],[6.67,-1.84],[6.80,-2.0]],
      own:{p:6.62,next:[6.44,'mid',5.53,6.33]}},
    n6:{c:'n6',a:.93,b:2.10,plant:[1.16,1.50],drag:4.4,crest:1.80,path:[[.80,-1.80],[.93,-1.48],[1.03,-1.22],[1.13,-.98],[1.27,-.67],[1.40,-.46],[1.53,-.34],[1.67,-.27],[1.80,-.25],[1.93,-.28],[2.07,-.30],[2.20,-.38],[2.33,-.40],[2.47,-.42],[2.60,-.54],[2.80,-.78],[3.0,-1.14],[3.20,-1.42],[3.40,-1.68],[3.60,-1.9]],
      own:{p:3.30,foam:1,sk:[[2.07,-1.25],[2.20,-.75],[2.33,-.35],[2.60,.15],[2.80,.10],[3.0,-.15],[3.20,-.6]],next:[3.12,'carve',.44,.72]}}};
  // the filmed ways out of a top turn. a: first moment he can drop into one, b: the moment it is furthest round, p: where it leaves him
  const WAYS=[{key:'check',c:'check',a:1.80,b:2.36,p:3.17},{key:'rail',c:'greenA',a:.95,b:1.42,p:2.20,plant:[.62,1.28]},{key:'mid',c:'mid',a:4.35,b:5.05,p:6.33,plant:[4.35,4.65]}]; // always on a rail: the flat pivot out of a snap belongs to the snap alone
  const REC={c:'greenA',a:1.36,p:2.20},OUT={c:'wrap',a:4.38,p:5.22}; // coming out of a turn, and out of one that has gone past it, with the legs unwinding underneath him
  // out of the snap he slides backwards, stands in it, then lets the nose come round; out of the layback he keeps the spin going the whole way
  const OUTS={snap:{c:'snap',a:7.90,b:9.22,free:8.98,plant:[7.95,8.18]},layback:{c:'layback',a:3.50,b:4.74,free:4.24,plant:[3.48,3.80]}};
  const FLY={
    snap:{c:'snap',a:7.28,b:7.90,h:78,T:.70,f1:.40,dx:1.5,rate:1,plant:[7.44,7.72],spray:1.0,name:'Tail-high snap'},
    layback:{c:'layback',a:2.98,b:3.50,h:66,T:.66,f1:.42,dx:1.1,rate:1,plant:[3.12,3.50],spray:1.15,name:'Layback reverse'},
    // airs. k: how much of his climbing speed leaves the lip with him (lo..hi, m/s), vx vs: how fast he travels while he is up, head: which way the board points when it touches
    air:{c:'air2',a:54.45,b:55.43,T:1.12,f1:.30,rate:1,spray:.55,h:62,air:{k:1,lo:4.3,hi:6.6,vx:3.65,vs:.30,head:104,sk:-1.6},name:'Air reverse'},
    slobR:{c:'slob2',a:85.64,b:86.68,T:1.04,f1:.26,rate:1,spray:.8,h:64,air:{k:1,lo:4.3,hi:6.6,vx:3.45,vs:.32,head:138,sk:-1.2},grab:[['L',85.92,86.37]],name:'Slob air reverse'},
    // two more airs, both off a section that is coming down in front of him. They land in it, and the same film goes on until he is out. then: that second half. yl: how high over the crest he is when he touches
    n1:{c:'n1',a:14.57,b:15.45,T:.90,rate:1,spray:.8,h:60,shut:1,air:{k:1,lo:4.0,hi:6.0,vx:3.7,vs:.30,sk:.35},grab:[['L',14.84,15.20]],then:['n1x',15.45],name:'Straight air'},
    n2:{c:'n2',a:2.52,b:3.55,T:1.05,rate:1,spray:.7,h:60,shut:1,air:{k:1.06,lo:4.6,hi:7.0,vx:3.7,vs:.30,sk:.25},grab:[['R',2.80,3.42]],then:['n2x',3.55],name:'Big air reverse'},
    n1x:{c:'n1',keep:1,ground:1,foam:1,bury:[15.52,16.34,.92],a:15.45,aMax:15.45,b:16.84,free:16.30,end:16.84,pin:[-.30,0,0],hit:[0,0],spray:0,sk:[[15.45,.35],[15.8,.95],[16.15,.85],[16.5,.05],[16.84,-.85]],path:[[15.30,.45],[15.45,.15],[15.55,-.14],[15.70,-.46],[15.90,-.84],[16.10,-.98],[16.30,-1.10],[16.50,-1.24],[16.70,-1.40],[16.90,-1.55]]},
    n2x:{c:'n2',keep:1,ground:1,foam:1,bury:[3.74,4.42,.95],a:3.55,aMax:3.55,b:4.50,free:99,end:4.50,pin:[-.30,0,0],hit:[0,0],spray:0,sk:[[3.55,.25],[3.8,.80],[4.1,.80],[4.35,.05],[4.5,-.45]],path:[[3.40,1.05],[3.55,.58],[3.67,.22],[3.80,-.17],[3.93,-.54],[4.10,-.88],[4.30,-1.10],[4.50,-1.28],[4.70,-1.4]]},
    // these stay on the lip or in the foam the whole time, so they follow the filmed height of his hips against the crest: path is [clip second, metres above the crest]
    vee:{c:'vee',h:86,e:.72,a:102.37,aMax:102.52,b:103.36,free:103.10,end:103.80,pin:[-.30,0,0],sk:[[102.37,-2.4],[102.65,-1.5],[103.0,-1.2],[103.36,-1.4]],hit:[102.44,102.78],spray:1.05,name:'Pocket snap',path:[[102.37,-.80],[102.50,-.32],[102.67,.02],[102.80,.24],[102.93,.27],[103.07,.24],[103.23,.18],[103.37,.05],[103.50,-.10]]},
    clock:{c:'clock',h:84,e:.58,a:99.46,aMax:99.60,b:100.66,free:100.45,end:101.10,pin:[-.32,0,0],sk:[[99.46,-2.6],[99.8,-1.5],[100.2,-1.1],[100.66,-1.4]],hit:[99.58,99.90],spray:1.25,name:'Vertical snap',path:[[99.43,-1.20],[99.63,-.73],[99.83,-.27],[100.0,-.20],[100.2,-.27],[100.4,-.62],[100.57,-.90],[100.77,-1.18],[100.93,-1.36]]},
    drop:{c:'drop',h:86,e:.66,low:.98,a:105.76,aMax:105.90,b:107.12,free:107.02,end:107.50,pin:[-.25,0,0],sk:[[105.76,-2.3],[106.05,-1.1],[106.4,-.6],[106.8,-.7],[107.12,-1.1]],hit:[105.84,106.14],spray:1.35,name:'Tail drift and drop',path:[[105.67,-1.55],[105.87,-.75],[106.07,-.42],[106.23,-.44],[106.43,-.60],[106.63,-.95],[106.80,-1.42],[106.97,-1.98],[107.13,-2.24],[107.30,-2.30]]},
    blow:{c:'blow',h:72,e:.85,a:132.78,aMax:132.84,b:134.36,free:134.15,end:134.60,pin:[-.30,0,0],sk:[[132.78,-2.2],[133.1,-.9],[133.45,.2],[133.9,.4],[134.36,-.4]],hit:[132.80,133.12],slide:[133.30,134.40],plant:[[132.88,133.10],[133.22,133.62]],plantR:[133.24,133.60],spray:1.35,name:'Tail blow',path:[[132.77,-.40],[132.93,-.10],[133.13,.06],[133.30,.04],[133.50,-.15],[133.67,-.32],[133.83,-.62],[134.03,-.98],[134.20,-1.15],[134.40,-1.36]]},
    float:{c:'floater',h:70,e:.56,a:109.24,aMax:109.36,b:110.92,free:110.80,end:111.20,pin:[-.18,-.04,0],sk:[[109.24,-2.2],[109.6,-.6],[110.0,.9],[110.4,1.3],[110.92,-.5]],hit:[109.24,109.60],slide:[109.6,110.9],spray:.7,name:'Floater',path:[[109.10,-1.60],[109.24,-1.30],[109.37,-.95],[109.63,-.12],[109.90,.26],[110.13,.36],[110.40,.38],[110.67,.26],[110.93,.06],[111.20,-.10]]},
    ring:{c:'ring',h:78,e:.66,a:137.60,aMax:137.70,b:138.48,free:199,end:138.48,next:['blow',133.52],pin:[-.30,0,0],sk:[[137.6,-2.3],[137.87,-1.5],[138.1,-.8],[138.48,0]],hit:[137.72,138.14],plantR:[137.80,138.02],spray:1.45,name:'Full layback',path:[[137.45,-1.10],[137.60,-.72],[137.73,-.50],[137.87,-.26],[138.0,-.11],[138.13,-.11],[138.30,-.28],[138.48,-.55],[138.7,-.62]]},
    blast:{c:'blast',e:.80,a:79.16,aMax:79.27,b:80.66,free:80.50,end:80.66,h:62,pin:[-.30,0,0],sk:[[79.16,-2.6],[79.45,-1.5],[79.8,-.6],[80.1,.2],[80.4,.5],[80.66,.1]],hit:[79.24,79.62],slide:[80.02,80.60],plant:[79.34,79.68],grab:[['R',79.55,79.94]],spray:1.6,name:'Tail throw 360',path:[[79.03,-.95],[79.10,-.88],[79.20,-.60],[79.28,-.22],[79.37,-.02],[79.47,.12],[79.60,.20],[79.73,.22],[79.87,.14],[79.97,-.02],[80.07,-.24],[80.17,-.56],[80.27,-.76],[80.43,-.86],[80.60,-.92],[80.70,-.95]]},
    // straight up at a section that is closing. The board goes right over the top of him, his front hand on the wave and the back one on the rail; he comes down backwards, is buried, and spins the rest of the way round inside it
    n3:{c:'n3',keep:1,h:86,e:.62,shut:1,foam:1,bury:[34.46,35.00,.95],a:33.36,aMax:33.50,b:35.10,free:99,end:35.10,pin:[-.30,0,0],sk:[[33.2,-1.7],[33.55,-1.0],[33.9,-.6],[34.3,.15],[34.6,.85],[34.85,.75],[35.1,-.35]],hit:[33.46,33.84],thud:34.30,plant:[33.70,33.98],grab:[['R',33.80,34.20]],spray:1.6,name:'Section hit',path:[[33.20,-1.50],[33.33,-1.22],[33.43,-.92],[33.53,-.48],[33.63,-.09],[33.73,.24],[33.83,.42],[33.93,.51],[34.03,.57],[34.13,.61],[34.23,.58],[34.33,.42],[34.43,.18],[34.60,-.30],[34.80,-.72],[35.0,-1.05],[35.2,-1.3]]},
    // straight up in the pocket, both arms over his head as it comes round, and then he just sits there on the lip and rides it all the way down
    n4:{c:'n4',h:88,e:.60,foam:1,bury:[10.14,10.50,.60],a:8.58,aMax:8.72,b:10.55,free:9.90,end:10.55,home:['carve',.44,.72],pin:[-.30,0,0],sk:[[8.6,-2.2],[8.9,-1.7],[9.2,-1.35],[9.6,-1.15],[9.9,-.80],[10.2,-.35],[10.55,-.45]],hit:[8.74,9.06],thud:9.12,slide:[9.15,10.1],spray:1.2,name:'Lip ride',path:[[8.45,-2.10],[8.58,-1.72],[8.70,-1.34],[8.80,-.95],[8.90,-.52],[9.0,-.22],[9.10,-.02],[9.20,.05],[9.35,.05],[9.50,.06],[9.65,.08],[9.80,.02],[9.95,-.10],[10.10,-.36],[10.25,-.76],[10.40,-1.12],[10.60,-1.46],[10.80,-1.75]]},
    // the quick one: a single sharp turn with the back arm coming over his head, down low with the back knee in, and he never stops running
    n7:{c:'n7',keep:1,h:84,e:.62,a:4.70,aMax:4.84,b:6.22,free:5.70,end:6.22,pin:[-.26,0,0],sk:[[4.6,-2.6],[5.0,-2.2],[5.5,-2.0],[5.9,-2.5],[6.22,-3.1]],hit:[4.84,5.12],spray:.95,name:'Quick snap',path:[[4.60,-1.44],[4.70,-1.28],[4.80,-1.02],[4.87,-.88],[4.93,-.76],[5.0,-.60],[5.07,-.46],[5.13,-.32],[5.20,-.17],[5.27,-.06],[5.33,.02],[5.40,.05],[5.47,.02],[5.53,-.03],[5.60,-.07],[5.67,-.13],[5.73,-.22],[5.83,-.36],[5.93,-.48],[6.03,-.58],[6.17,-.60],[6.30,-.58]]},
    // on the open face, straight from trim: he starts wherever he is and only loosely follows the filmed height and place
    slide:{c:'slide',a:59.80,aMax:59.80,b:61.31,free:60.98,end:61.31,pin:[-.10,0,0],dk:.8,sr:.6,sk:[[59.7,-2.4],[60.3,-1.9],[60.8,-1.9],[61.2,-2.4]],hit:[0,0],slide:[59.98,61.02],spray:.6,name:'360 slide',path:[[59.70,-.05],[59.90,-.10],[60.10,-.06],[60.30,-.42],[60.50,-.60],[60.73,-.70],[60.93,-.69],[61.13,-.64],[61.33,-.60]]},
    launch:{c:'launch',a:55.36,aMax:55.36,b:57.04,free:56.80,end:57.40,pin:[-.10,0,0],sk:[[55.36,-.4],[55.7,.3],[56.3,.6],[56.8,.4],[57.04,0]],from:1,front:.10,hit:[55.30,55.70],slide:[56.20,57.1],plantR:[56.32,56.80],spray:1.5,name:'Foam launch',path:[[55.20,1.55],[55.40,2.02],[55.60,2.46],[55.80,2.36],[56.0,2.02],[56.20,1.94],[56.40,1.70],[56.60,1.62],[56.80,1.48],[57.1,1.38]]}};
  // ---- Space hits the lip, Shift goes above it. What comes out is decided there, by how he got there.
  // Read off the film for every turn, each from 0 to 1. climb: how fast he was going up when he met the lip. deep: how far down into the trough the bottom turn went.
  // fast: speed along the face. wall: how steep it stands there and how close the curl is.
  const NEED={check:[.08,.12,.10,.40],rail:[.22,.40,.55,.22],hack:[.36,.40,.62,.38],gouge:[.26,.22,.92,.10],carve:[.58,.72,.42,.52],fan:[.80,.95,.85,.55],float:[.30,.70,.60,1.25],
    vee:[.84,.60,.40,1],clock:[.66,.82,.50,.90],blow:[.46,.92,.50,.78],ring:[.54,.60,.52,.74],layback:[.62,1,.60,.62],snap:[.80,1,.60,.80],drop:[.96,.80,.80,.88],blast:[1,1,.92,.80],
    n5:[.62,.84,.62,.48],n6:[.46,.72,.50,.92],n7:[.64,.52,.80,.52],n4:[.90,.66,.48,1.06],n3:[.84,.84,.60,.92]};
  // and what is in front of him. A section standing up or already throwing just ahead is what two of them were made for; the carve into the foam needs the foam to be near
  const flatOne=A=>A.sect>.7?.12:0,MEET={hack:flatOne,gouge:flatOne,rail:flatOne,check:flatOne,carve:flatOne,n3:A=>A.sect>.5?-.06:.70,n6:()=>.6*sstep(-3.2,-5.4,st.x-st.curl),n5:A=>A.sect>.7?.20:0,n7:A=>A.sect>.5?.10:0};
  const section=()=>{let v=st.warned?.6:st.part==='fast'&&st.partT>.4?.75:0;for(const c of st.chunks||[]){const d=st.x-c.x;if(c.t>=0&&c.t<1.6&&d>-1&&d<6)v=1}return st.pure?0:v};
  const LAID={hack:1,gouge:1,blow:1,ring:1,layback:1,blast:1,n5:1,n6:1},FROM={fan:-.42,check:-.50,rail:-.78,hack:-.72,gouge:-.50,carve:-.34,n5:-1.12,n6:-1.05}; // thrown back at the foam on one hand rather than turned over the lip; and how far below the crest the open-face ones begin
  const used={};let count=0;const did=k=>{used[k]=++count};
  // the new ones belong to an ordinary section: while one is throwing over he has the barrel and the three older turns
  const calm=()=>st.hollow<.28&&st.hollowT<=0;
  const buried=()=>st.x-st.curl>1.2,can=k=>FLY[k]&&buried()?false:k==='float'?calm()&&st.x-st.curl>-7.5:k==='hack'||k==='gouge'?calm():k==='launch'?calm()&&(st.mode==='fly'||st.f>.22):FLY[k]&&FLY[k].path?calm():true;
  const fresh=arr=>{const a=arr.filter(can).sort((p,q)=>(used[p]||0)-(used[q]||0)),old=a.filter(k=>!used[k]),b=old.length?old:a.slice(0,Math.max(1,Math.ceil(a.length*.5)));return b[(Math.random()*b.length)|0]};
  const lead=k=>BT[pick(LEAD[k]||[2])]||BT[2];
  const slope=x=>{const n=Wave.frame(x,.8).n;return Math.atan2(Math.hypot(n[0],n[2]),n[1])/DEG},below=()=>{const h=st.rig.J.hips;return h[1]-crest(h[0])};
  const approach=()=>({climb:sstep(1.6,5.4,st.up||0),deep:sstep(.55,-.15,st.turn&&st.turn.btm!==undefined?st.turn.btm:st.f),fast:sstep(5,8.2,st.S),wall:.5*sstep(52,70,slope(st.x))+.5*sstep(-9,-2,st.x-st.curl),sect:section(),S:st.S,up:st.up||0});
  // the filmed turn whose way in was most like this one; not the one he has just done, if another fits about as well. The arrow he holds leans the choice, it does not make it.
  // where he would join a filmed turn if he has already begun one of his own: the moment its board points the way ours does
  const joinT=k=>{const F=FLY[k];if(!F)return findT(TOP[k].c,TOP[k].a,TOP[k].b,st.phi,-1);let t=F.a;while(t<(F.aMax||F.a)+.12&&sample(F.c,t).phi>st.phi+6)t+=.0167;return t};
  function choose(A,q,late){const now=late&&st.turn?shot(st.turn.c,st.turn.t):null,back=q.phi!==null&&q.phi<-120,down=q.phi!==null&&!back&&q.phi<-28,sq=v=>v*v;let B=null;
    for(const k in NEED){if(k==='float'&&!(q.pump||A.wall>.9&&A.climb<.6)||!can(k))continue;const n=NEED[k],ago=count-(used[k]??-99);
      const j=1.2*sq(A.climb-n[0])+.9*sq(A.deep-n[1])+.8*sq(A.fast-n[2])+sq(A.wall-n[3])+(ago<1?.30:ago<2?.16:ago<3?.08:ago<5?.03:ago>26?-.13:ago>14?-.07:0)+(back&&!LAID[k]?.30:down&&LAID[k]?.22:0)-(q.pump&&k==='float'?1.2:0)+(MEET[k]?MEET[k](A):0)+(now?.9*unlike(now,shot((FLY[k]||TOP[k]).c,joinT(k))):0);if(!B||j<B.j)B={k,j}}
    return B&&B.k}
  // round in the air, with the grab or without it, and nothing at all without the speed
  // four of them: the two with the grab off a section when there is one, the bigger one only with the speed for it, and never the one he has just done
  function chooseAir(A){if(!(A.up>3.2&&A.S>4.6)||buried())return null;let B=null;for(const k of['slobR','air','n2','n1']){const ago=count-(used[k]??-99),turns=['slobR','air','n2','n1'].filter(q=>(used[q]||0)>(used[k]||0)).length,far=used[k]?0:-.10,j=far-.16*turns+(ago<1?1.2:0)+(k==='n1'?A.sect>.5?-.20:.16:k==='n2'?(A.sect>.5?-.14:0)+.8*sstep(4.4,3.5,A.up)+.4*sstep(6.6,5.2,A.S):A.sect>.5?.10:0)+.10*Math.random();if(!B||j<B.j)B={k,j}}return B.k}
  function decide(late){const q=st.ask,A=late&&st.app&&st.t-st.appT<.40?st.app:approach();let k=null;st.ask=null;if(q.air){k=chooseAir(A,q);if(!k)ev.push({k:'slow'})}k=k||choose(A,q,late);st.hitP=clamp(.40*A.climb+.32*A.deep+.28*A.fast,0,1);st.last={k,A,late:!!late,air:q.air};if(!k)return;
    if(FLY[k]){if(late)launch(k);else{st.armed=k;st.armT=.6}}else if(late)hit(k);else st.plan=k}
  // the ones that stay on the face: the same filmed turns the arrows give, taken as far round as he arrived hard enough for
  function hit(k){const was=st.turn;st.plan=null;if(!(was&&was.kind==='top'&&was.key===k)){st.nextTop=k;goDown(k==='hack'||k==='gouge'?-200:-110,true);const N=st.turn;if(N&&N!==was&&N.kind==='top'&&!N.kept){N.t-=st.dt*N.r;N.pc=sample(N.c,N.t).phi}}const T=st.turn;if(!T||T.kind!=='top')return; // the steering still has this same moment to step
    T.auto=true;T.let=false;T.plan=null;T.hit=1;if(k!=='carve')T.apex=undefined;T.Da=k==='check'?-64:k==='hack'||k==='gouge'?-154:k==='rail'?-88-34*st.hitP:-92-88*st.hitP}
  // he has asked for something: hold on to it until he is at the lip, or take it now if he has only just begun to turn
  function answer(dt){const q=st.ask,T=st.turn;if(!q||st.mode!=='ride')return;
    if(T&&T.kind==='bt'){q.life=Math.max(q.life,.3);if(st.phi>14&&(below()>-.86||st.f>.70||T.hold>0))decide()}
    else if(T&&T.kind==='top'&&!T.way&&st.t-T.t0<.30&&st.phi>-24&&st.f>.52)decide(true);
    else if((q.life-=dt)<=0)st.ask=null}
  const segT=(s,k)=>s[k]-CL[s.c].t0;
  const st={};let ev=[];
  function reset(o={}){Object.assign(st,{t:0,x:0,f:.86,S:6.4,phi:-52,L:0,kap:1,mode:'ride',turn:null,src:null,out:null,prev:null,off:null,offV:null,offT:0,offW:9,curlV:6.7,curl:7.5,hollow:0,hollowT:0,
    armed:null,armT:0,ask:null,plan:null,app:null,appT:-9,up:0,hitP:.6,near:0,ownBT:false,last:null,grip:{L:0,R:0},tb:null,inTube:false,drive:0,bO:null,bOq:null,pO:null,bw:null,hand:0,landing:0,life:1,hv:null,lastHip:null,balV:null,lastP:null,off:null,out:null,prev:null,mode:'ride',setW:0,nextBT:null,nextTop:null,bal:null,tapQ:null,holdT:0,nO:null,vx0:null,edge:.10,foamL:0,foamV:0,lastWay:'',push:0,pushV:0,carry:0,pw:0,pk:0,pumpEnd:-9,asWas:null,dt:1/60,trimRate:.9,gl:null,glWas:-1,eye:0,gz:null,pump:0,crouch:0,crV:0,lastV:null,bq:null,bp:null,pOff:[0,0,0],pOffV:[0,0,0],vel:[0,0,0],been:[],onlyPump:null,secIn:10+4*Math.random(),secOn:0,secGo:0,feather:0,quick:0,sections:true,barrels:false,part:null,partT:0,partNext:'fast',warned:0,chunks:[],ckX:null,warnT:0,freeT:0,dnKey:0,overIt:0,twice:false,peel:6.75,fat:0,inFoam:0,caught:0,lost:0,hitIn:0,dropWas:null,lastDrop:'',roll:0,wTurn:0,power:0,send:0,look:0,flow:.35,combo:0,lastTop:'',bt:0,air:0,tube:0,name:'',nameT:0,dist:0,fMem:.5,sinceTurn:9,outAt:-9,plantL:0,plantR:0,lastKind:''},o);Wave.st.curl=st.curl;Wave.st.hollow=0;Wave.st.line=Wave.st.tall=1;ev=[];st.gl={i:0,u:.3,t:0,hold:3};st.src=trimSrc();compose(1/60)}
  const init=c=>{CL=c;cutWays()};
  const sample=(c,t)=>Rig.at(CL[c],t-CL[c].t0);
  function findT(c,a,b,phi,dir){ // first moment in [a,b] whose heading matches phi, moving in direction dir
    let best=a,bd=1e9;for(let t=a;t<=b;t+=.0167){const p=sample(c,t).phi,d=Math.abs(p-phi);if(d<bd-.4){bd=d;best=t}}return best}
  const cw=f=>f<0?3.3:lerp(3.1,1.7,sstep(0,1,f));        // water drawn up the face, m/s
  const wPerF=x=>Math.max(3.6,Math.min(5.4,Wave.faceLen(x)));

  // ---- motion sources
  // Nothing pressed. He was filmed simply standing there on a running board four times: front leg nearly straight and soft, back leg long behind him, both arms hanging, chin up, looking where he is going.
  // Each is held a good while and then traded for another, no faster than weight moves from one foot to the other. The fifth is lower: he has seen something ahead and has gone quiet for it.
  // u goes 0 to 1 across the stretch and 1 to 2 back again; len is how many real seconds one way takes. S: the speed it suits
  const GLIDE=[{c:'gH',a:26.12,b:26.62,len:1.5,S:7.5},{c:'gC',a:7.14,b:7.50,len:1.4,S:7},{c:'gc',a:3.12,b:3.86,len:1.7,S:8.6},{c:'gG',a:19.42,b:19.96,len:1.5,S:6.5},{c:'sE',a:1.95,b:2.58,len:1.3,S:8,near:1}];
  const glideT=(G,h=0)=>{const g=GLIDE[G.i],q=(G.u+h/g.len)%2,v=q<1?q:2-q;return lerp(g.a,g.b,v*v*(3-2*v))};
  const trimSrc=()=>({k:'trim',rate:()=>1,get(h=0){return sample(GLIDE[st.gl.i].c,glideT(st.gl,h)).pose}});
  // the standing moment that looks and moves most like this one, and where in its stretch that is
  const uOf=(g,t)=>{let v=clamp((t-g.a)/(g.b-g.a),0,1),lo=0,hi=1;for(let i=0;i<14;i++){const m=(lo+hi)/2;m*m*(3-2*m)<v?lo=m:hi=m}return lo};
  function standAt(f,not=-1){let b=null;GLIDE.forEach((g,i)=>{if(i===not||!CL[g.c]||g.near&&!(st.eye>.5))return;for(const q of cut(g.c,g.a,g.b)){const J=unlike(f,q)+.012*Math.abs(st.S-g.S)+(i===st.glWas?.05:0)-(g.near?.30:0);if(!b||J<b.J)b={J,i,t:q.t}}});return b}
  function stand(b,w){st.glWas=b.i;st.gl={i:b.i,u:uOf(GLIDE[b.i],b.t),t:0,hold:2.4+1.8*Math.random()};setSrc(trimSrc(),w)}
  const standNow=w=>{const now=nowAs(),b=standAt(now);stand(b,Math.min(w,soften(now.x,shot(GLIDE[b.i].c,b.t).x)))};
  function standing(dt){const G=st.gl;if(st.src.k!=='trim'||!G)return;G.u=(G.u+dt/GLIDE[G.i].len)%2;G.t+=dt;const near=st.eye>.5&&GLIDE.some(g=>g.near&&CL[g.c]);
    if(near!==!!GLIDE[G.i].near&&G.t>.25){const b=standAt(shot(GLIDE[G.i].c,glideT(G)),G.i);if(!!GLIDE[b.i].near===near)return stand(b,5)}
    if(!near&&G.t>G.hold)stand(standAt(shot(GLIDE[G.i].c,glideT(G)),G.i),3.2)}
  // in the barrel: fold under the lip, stand up in there with the front hand low, then fold again and drive out
  const tubeT=(h=0)=>{const b=st.tb||{t:12.9,r:0};let t=b.t+h*b.r;if(b.ph==='hold'){const L=1.95,q=(t-12.86)%(2*L);t=12.86+(q<L?q:2*L-q)}return clamp(t,12.55,16.2)};
  const covered=()=>st.src.k==='tube'&&!st.turn&&st.tb&&(st.tb.ph!=='out'||st.tb.t<15.72);
  const tubeSrc=()=>({k:'tube',rate:()=>st.tb?st.tb.r:0,get(h=0){return sample('tube',tubeT(h)).pose}});
  function tube(dt){const s=st.x-st.curl,b=st.tb;if(!b){if(st.src.k==='tube'&&!st.turn)standNow(7);return}
    b.t+=dt*b.r;if(b.ph==='in'&&b.t>12.86){b.ph='hold';b.r=.8}
    if(b.ph!=='out'&&(!st.inTube||st.drive>.12)){b.ph='out';b.t=15.12;b.r=1.15;st.outAt=st.t;setSrc(tubeSrc(),9)}
    if(b.ph==='out'&&b.t>16.15){st.tb=null;standNow(6)}}
  // coming down the face he folds into the set position of the turn he is about to make, so the turn starts already loaded
  const loadSrc=b=>({k:'load',rate:()=>0,get(){return sample(b.c,b.a+.05).pose}});
  // keep x between two limits without a corner at either end
  const softIn=(x,lo,hi,e)=>{const a=lo+.5*(x-lo+Math.sqrt((x-lo)*(x-lo)+e*e));return hi-.5*(hi-a+Math.sqrt((hi-a)*(hi-a)+e*e))};
  // a floor he sinks toward but never slams into
  const soft=(y,lo)=>lo+.5*(y-lo+Math.sqrt((y-lo)*(y-lo)+.0064));
  // Balance. The poses are stored relative to the board, but a surfer balances against gravity and the pull of the turn, not against his board.
  // When this wave tips the board differently from the one he was filmed on, swing the body about the feet until it leans the way it did then,
  // allowing only for the difference in heading. His feet stay on this board; everything above them keeps the filmed attitude.
  const E50=[0,Math.sin(50*DEG),-Math.cos(50*DEG)],N50=[0,Math.cos(50*DEG),Math.sin(50*DEG)],headOf=q=>{const F=Q.rot(q,[1,0,0]);return Math.atan2(V.dot(F,E50),-F[0])};
  const LEAN={pump:.90,drop:.92,bt:.55,top:.95,recover:.85,rebound:1,slide:.8,out:.95};
  function balance(P,Pcap,dt){const qc=Rig.q4(Pcap,3);let dh=headOf(st.bq)-headOf(qc);dh=Math.atan2(Math.sin(dh),Math.cos(dh));
    // small differences turn him on the face, big ones turn him about the vertical, so down stays down
    // between turns the chest stays quiet: it keeps pointing down the line as filmed while the board swings about underneath, and only follows when the heading really changes
    // on the way out of a turn the filmed board has been turned to our heading in the plane of the face, and he stays with it
    const flat=!st.turn||st.turn.kind==='pump'||st.turn.kind==='drop',ax=flat?[0,1,0]:V.norm(V.lerp(N50,[0,1,0],st.turn.way?0:sstep(.3,1,Math.abs(dh))));if(flat){const a=Q.rot(qc,[1,0,0]),b=Q.rot(st.bq,[1,0,0]);dh=Math.atan2(b[2],b[0])-Math.atan2(a[2],a[0]);dh=Math.atan2(Math.sin(dh),Math.cos(dh));dh*=sstep(.45,1.25,Math.abs(dh))}
    const v=Q.toVec(Q.mul(Q.mul(Q.axis(ax,-dh),qc),Q.conj(st.bq))),l=Math.hypot(...v),k=l>.95?.95/l:1;st.bal=st.bal||[0,0,0];st.balV=st.balV||[0,0,0];const g=st.turn?(LEAN[st.turn.kind]??.6):.86;st.balW=damp(st.balW??g,g,9,dt);const wb=lerp(8.5,18,sstep(.05,.50,st.t-st.pumpEnd)); // standing tall out of a pump, the board goes over first and he follows it down
    for(let i=0;i<3;i++){st.balV[i]+=((v[i]*k*st.balW-st.bal[i])*wb*wb-2*wb*st.balV[i])*dt;st.bal[i]+=st.balV[i]*dt}
    lean(P)}
  function lean(P){const m=[-.2175,.10,-.03],h=[P[0],P[1],P[2]],C=Q.mul(Q.mul(Q.conj(st.bq),Q.fromVec(st.bal)),st.bq),o=V.add(m,Q.rot(C,V.sub(h,m)));o[1]=soft(o[1],.23);
    // never further from either foot than the legs are long
    for(const f of[[.15,.10,-.05],[-.585,.10,-.01]]){const d=V.sub(o,f),L=V.len(d);if(L>.90){const q=V.mad(f,d,.90/L);o[0]=q[0];o[1]=q[1];o[2]=q[2]}}
    P[0]=o[0];P[1]=o[1];P[2]=o[2];const q=Q.mul(C,Rig.q4(P,7));Rig.setQ(P,7,q)}
  const clipSrc=(c,o)=>({k:'clip',c,o,rate:()=>o.r||1,get(h=0){return sample(c,o.t+h).pose}});
  // turning speeds of two attitudes that are d apart, turned into the speed at which d itself has to change (sg 1: d applied on the right, -1: on the left)
  const jinv=(d,w,sg)=>{const t=V.len(d);if(t<1e-4)return w;const c=1/(t*t)-Math.cos(t/2)/Math.sin(t/2)/(2*t),a=V.cross(d,w),b=V.cross(d,a);return[0,1,2].map(i=>w[i]+sg*.5*a[i]+c*b[i])};
  function setSrc(s,w=11){if(st.out){const tg=s.get();st.off=Rig.diff(st.out,tg);const v=st.prev?Rig.diff(st.out,st.prev):new Float64Array(Rig.D),h=.012,u=Rig.diff(s.get(h),tg),k=st.prev?1/st.pdt:0,r=s.rate()/h;for(let i=0;i<v.length;i++){v[i]*=k;u[i]*=r}
    for(let j=3;j<21;j+=3){const d=[st.off[j],st.off[j+1],st.off[j+2]],g=Q.rot(Q.fromVec(V.mul(d,-1)),[u[j],u[j+1],u[j+2]]),q=jinv(d,[v[j]-g[0],v[j+1]-g[1],v[j+2]-g[2]],1);for(let i=0;i<3;i++){v[j+i]=q[i];u[j+i]=0}}
    for(let i=0;i<v.length;i++)v[i]=clamp(v[i]-u[i],i<3?-6:-16,i<3?6:16);
    // the first frames of a carried motion may not run away: keep the speed only where it points back toward the new pose or stays small
    st.offV=v;st.offT=0;st.offW=w}st.src=s;st.hand=1}

  // ---- how one filmed turn joins another. Every moment is kept as he stands on the wave with the heading taken out: where each joint is, how the board sits under him, and how fast all of it is moving.
  const JN=['HD','NK','hips','LS','RS','LE','RE','LW','RW','LK','RK'],JW=[1.2,1,1.6,1,1,.7,.7,.45,.45,1,1,.35,.5].map(v=>v/10.95),TAU=.075;let reel={};
  function film(c){if(reel[c])return reel[c];const K=CL[c],n=Math.floor(K.dur*60),F=[];
    for(let i=0;i<=n;i++){const t=K.t0+i/60,s=sample(c,t),qb=Rig.q4(s.pose,3),q=Q.mul(Q.axis(N50,headOf(qb)),qb),J=Rig.solve([0,0,0],q,s.pose).J;F.push({c,t,phi:s.phi,x:Float32Array.from([...JN.flatMap(j=>J[j]),...Q.rot(q,[.8,0,0]),...Q.rot(q,[0,0,.5])])})}
    F.forEach((f,i)=>{const a=F[Math.max(0,i-1)],b=F[Math.min(n,i+1)],h=b.t-a.t;f.v=f.x.map((v,k)=>(b.x[k]-a.x[k])/h);f.w=(b.phi-a.phi)/h});return reel[c]=F}
  const cut=(c,a,b)=>film(c).filter(f=>f.t>=a-.001&&f.t<=b+.001),shot=(c,t)=>{const F=film(c);return F[clamp(Math.round((t-F[0].t)*60),0,F.length-1)]};
  const apart=(a,b)=>{let s=0;for(let j=0,k=0;j<13;j++,k+=3){const x=a[k]-b[k],y=a[k+1]-b[k+1],z=a[k+2]-b[k+2];s+=JW[j]*(x*x+y*y+z*z)}return Math.sqrt(s)};
  const unlike=(f,q)=>apart(f.x,q.x)+.03*apart(f.v,q.v),like=(f,o)=>f.d?f.d[o.i]:unlike(f,o.q);
  function cutWays(){reel={};for(const W of WAYS){const lo=sample(W.c,W.b).phi,end=Math.max(...cut(W.c,W.b,W.p).map(f=>f.phi));W.F=cut(W.c,W.a,W.p-.30).map(q=>{const fall=q.t<W.b-.03,low=fall?lo:q.phi;return{W,q,fall,low,rem:low-q.phi,avail:end-low}})}
    // compared once, here, so that nothing has to be worked out in the middle of a turn
    const all=WAYS.flatMap(W=>W.F);all.forEach((o,i)=>{o.i=i});for(const k in TOP){const g=TOP[k];for(const f of cut(g.c,g.a-.1,g.b+(k==='check'?.45:0)))f.d=Float32Array.from(all,o=>unlike(f,o.q))}
    for(const b of BT){film(b.c);if(b.then)film(b.then.c)}film('line');for(const g of GLIDE)if(CL[g.c])film(g.c);cutPumps()}
  // ---- pumping. Stretches of him getting down the line between turns, each kept whole for at least one full pump and joined to the next at a moment where the two look and move alike.
  // lead: how far ahead of the curl he was when he did it (m), S: how fast he was going, f: how high on the face it settles, go: what the stroke is worth (m/s2), min: the shortest he keeps at one before changing, w0: where its heading averages out
  const PUMP={
    wA:{lead:[2.2,10],S:[5,10],f:.50,go:1.75,min:.80},                 // the weave: folds as the board comes round to the beach, drops on it, stands up along the bottom
    wE:{lead:[3.5,16],S:[7.4,13],f:.60,go:1.55,min:1.0},                   // the high line: tall, a long glide with the back arm trailing, then he sits down and sets the nose
    hB:{lead:[1.6,10],S:[3,7.6],f:.46,go:2.2,kS:.16,min:.80,hop:[51.32,51.72,.07]},  // back on the tail with the back arm leading, the nose pops, then he lunges on it
    hM:{lead:[.2,3.6],S:[4,8.6],f:.38,go:2.2,kS:.12,min:.65,hop:[80.06,80.40,.05]}, // quick steps just ahead of the foam
    fM:{lead:[-9,.5],S:[0,13],f:.36,go:2.4,min:.70,hop:[29.38,29.70,.20],at:[-.5,.62]}, // up on the foam: stretches, snatches the board out of it and lands further on
    hi:{lead:[-1.4,6],S:[5.5,13],f:.80,go:1.8,min:.55,at:[.60,1.1]}};      // right at the top with the foam at his heels: over it in a crouch, then up tall and along
  // from the bottom straight back up to the high line, filmed running on into wE: folded over with the hands down in the trough, both arms open and the front leg goes long, and he is tall by the time he is up there. h: how much of the climb was behind him
  const UP={c:'uE',next:'wE',a:21.72,b:22.74,on:22.50,h:[[21.72,0],[21.90,.01],[22.05,.05],[22.20,.16],[22.30,.28],[22.40,.43],[22.50,.60],[22.60,.77],[22.70,.91],[22.78,1]]};let UF=[];
  let PF=[];
  function cutPumps(){PF=[];film(UP.c);UF=cut(UP.c,UP.a,22.10);PUMP.uE={lead:[.5,14],S:[7,13],f:.70,go:1.5,min:9,up:1,at:[-.4,.44]};for(const c in PUMP){const P=PUMP[c],F=film(c),h=F.map(f=>sample(c,f.t).pose[1]);P.a=F[0].t;P.b=F[F.length-1].t;P.w0=P.up?0:F.reduce((a,f)=>a+f.phi,0)/F.length;
      // where the push is: the legs straightening
      let k=0;P.pow=h.map((v,i)=>{const n=F.length-1,q=Math.max(0,h[Math.min(n,i+4)]-h[Math.max(0,i-4)]);k+=q;return q});k/=F.length;P.pow=P.pow.map(v=>.25+.75*v/k);
      if(!P.up)F.forEach((f,i)=>{if(i%2===0&&f.t<=P.b-(P.min+.42)*(P.r||1))PF.push(f)})}} // picked up early enough to see at least one whole pump of it
  // what each kind would cost him right here: nothing inside the range it was filmed in, more the further outside it
  function fits(){const L=st.curl-st.x,S=st.S,o={},out=(v,[a,b],k)=>{const d=v<a?a-v:v>b?v-b:0;return d*k};for(const c in PUMP){const P=PUMP[c];o[c]=out(L,P.lead,L<.4?.22:.085)+out(S,P.S,P.kS||.075)+(P.at?out(st.f,P.at,.9):0)}return o}
  // from any of these moments (each {f, wait}) into the pump that suits the place and picks up most nearly where he is
  function joinPump(from,o={}){const K=o.only?null:fits();let B=null;for(const{f,wait}of from)for(const q of PF){if(o.only?q.c!==o.only:0)continue;if(f.c===q.c&&Math.abs(f.t-q.t)<.40)continue;
      let base=.10*wait+(K?K[q.c]:0)+(q.c===f.c&&!o.only?.09:0)+.0010*Math.abs(f.phi-q.phi);for(const r of st.been||[])if(r.c===q.c&&Math.abs(r.t-q.t)<.45)base+=.16*Math.exp(-(st.t-r.at)/5);if(B&&base>=B.J)continue;const J=base+unlike(f,q);if(!B||J<B.J)B={J,at:f.t,q}}return B}
  // While the key is held he goes from one straight into the next. Every way of doing that was ridden once beforehand, and these are the ones where neither the body nor the board jumps: which film and when he leaves it, which one and where he picks it up, and what the join costs
  const LINKS='fM30.17fM29.17:36 fM30.37fM29.37:38 fM30.07hB50.90:48 fM29.90hB51.80:50 fM30.23hB51.07:56 fM29.90hB50.87:56 fM29.77hM79.00:28 fM29.83hM79.20:34 fM29.87hM79.53:39 fM30.07hM79.17:42 fM30.17hi18.03:21 fM30.17hi18.27:31 fM30.07uE21.82:38 fM29.92uE21.72:42 fM30.32uE21.72:45 fM30.22uE21.92:55 fM29.87wA82.93:27 fM30.07wA82.63:28 fM30.27wA82.63:38 fM30.03wE23.03:56 fM29.77wE23.50:57 hB52.20fM29.40:25 hB52.57fM29.47:27 hB52.00fM29.10:37 hB52.37fM29.43:38 hB52.17hB51.10:40 hB51.57hB50.57:53 hB52.43hM79.23:18 hB51.87hM79.80:25 hB52.50hM79.03:25 hB52.33hM79.03:26 hB52.27hM79.23:30 hB52.20hi17.97:36 hB52.60hi18.10:37 hB52.60hi18.33:41 hB52.20hi18.30:41 hB51.10hi18.30:43 hB51.10hi18.07:46 hB52.37hi17.97:46 hB52.78uE22.08:22 hB52.62uE21.93:38 hB52.02uE21.83:39 hB51.80uE21.72:41 hB52.50wA82.87:23 hB52.30wA82.73:23 hB51.17wA83.67:33 hB52.03wA83.40:34 hB51.10wE23.47:32 hB52.50wE23.47:35 hB51.27wE23.53:36 hB52.27wE23.40:41 hB52.57wE23.17:43 hM80.03fM29.40:37 hM79.97fM29.13:41 hM80.50hB51.57:24 hM80.33hB51.50:31 hM79.50hB51.63:31 hM80.17hB51.30:35 hM80.07hM79.00:28 hM80.47hM79.47:30 hM80.67hM79.53:40 hM80.00hi17.97:42 hM79.98uE21.72:42 hM79.83uE21.72:50 hM79.98uE21.92:57 hM79.68uE21.72:63 hM80.00wA82.60:28 hM79.60wA82.93:31 hM80.03wA82.80:41 hM80.10wE23.47:40 hM80.00wE23.10:50 hi19.10fM29.47:40 hi19.30fM29.47:43 hi18.67fM29.37:46 hi18.93fM29.37:46 hi18.50fM29.20:49 hi18.93hB51.00:37 hi19.10hB51.03:45 hi18.63hM79.17:43 hi18.47hM79.10:50 hi18.80hM79.17:51 hi19.13hi18.13:39 hi19.30hi18.13:47 hi18.88uE22.07:34 hi18.72uE22.07:35 hi19.03uE22.07:42 hi18.57uE21.95:44 hi18.72uE21.85:53 hi18.57wA82.60:46 hi18.87wA83.50:47 hi18.70wA83.47:50 hi18.83wA82.63:51 hi18.53wA83.47:60 hi18.83wE23.30:18 hi18.67wE23.30:20 hi19.00wE23.33:24 wA84.33fM29.37:35 wA84.50hB50.60:28 wA83.83hB50.63:30 wA83.67hB51.13:34 wA84.50hB51.23:40 wA84.63hB51.67:42 wA84.53hM79.43:30 wA83.60hi18.37:42 wA83.60hi18.13:47 wA84.30hi18.03:55 wA84.77uE21.82:26 wA84.22uE21.83:46 wA84.67wA82.97:20 wA84.40wA82.77:23 wA84.03wA83.00:32 wA83.67wE23.47:29 wA84.43wE23.50:31 wA84.60wE23.53:43 wE23.43fM29.40:48 wE23.17fM29.17:53 wE23.67hB50.57:33 wE23.37hB51.00:34 wE23.80hB51.67:36 wE23.57hB51.27:37 wE23.63hB51.60:43 wE24.37hM79.77:19 wE23.73hM79.57:29 wE23.30hi18.37:26 wE23.20uE21.92:42 wE24.45uE21.72:42 wE23.35uE22.03:43 wE24.60uE21.73:46 wE23.15uE21.72:48 wE24.30uE21.72:51 wE23.47uE21.82:58 wE23.47wA83.67:30 wE23.77wA82.93:32 wE24.73wA82.90:32 wE23.60wA82.87:34 wE24.47wA82.93:44 wE24.30wE23.03:42 wE24.50wE23.03:44 wE23.93wE22.90:46 wE24.73wE23.03:48',LK={};for(const m of LINKS.matchAll(/([a-zA-Z]{2})([\d.]+)([a-zA-Z]{2})([\d.]+):(\d+)/g))(LK[m[1]]=LK[m[1]]||[]).push({at:+m[2],c:m[3],t:+m[4],J:m[5]/100});
  // which one it will be: what suits the place and the speed, not what he has only just done, and otherwise as the mood takes him
  const MOOD=0.17;
  function nextPump(T){const K=fits(),A=LK[T.c]||[],P=PUMP[T.c];let B=null;T.mood=T.mood||A.map(()=>Math.random());A.forEach((l,i)=>{if(l.at<T.t+.02||l.at-T.a<P.min)return;let J=l.J+1.3*K[l.c]+MOOD*T.mood[i];for(const r of st.been||[])if(r.c===l.c)J+=.05*Math.exp(-(st.t-r.at)/2.5)+(Math.abs(r.t-l.t)<.45?.16*Math.exp(-(st.t-r.at)/5):0);if(!B||J<B.J)B={J,at:l.at,c:l.c,t:l.t}});
    return B&&B.at-T.t<.13?{J:B.J,at:B.at,q:shot(B.c,B.t)}:null}
  // how he stands and moves this very instant, whatever film or blend he is in, put the same way as the filmed moments
  const nowAs=()=>{const at=P=>{const qb=Rig.q4(P,3),q=Q.mul(Q.axis(N50,headOf(qb)),qb),J=Rig.solve([0,0,0],q,P).J;return[...JN.flatMap(j=>J[j]),...Q.rot(q,[.8,0,0]),...Q.rot(q,[0,0,.5])]},a=at(st.out),b=st.prev?at(st.prev):a,h=st.pdt||1/60;return{c:'',t:0,phi:st.phi,x:a,v:a.map((v,i)=>clamp((v-b[i])/h,-8,8))}};
  const lineAt=f=>standAt(f);
  const HIGH=.65; // the line he works up to: high, with room above it for the whole of the filmed weave
  const canPump=()=>st.mode==='ride'&&!st.inTube&&!st.tb&&!covered();
  // ---- dropping. He never just points it down: nose over the edge, folded for a moment, then he stands into it on the way down and is tall along the bottom before anything else happens.
  // Three runs of film, each going on into the bottom turn it was filmed with. a: over the edge, b: at the bottom, up: where the legs push, h: how high on the face he was at each moment
  const DROP={
    dA:{a:19.12,b:20.54,up:20.05,h:[[19.0,.97],[19.2,.95],[19.4,.89],[19.6,.79],[19.8,.66],[20.0,.51],[20.2,.32],[20.4,.15],[20.54,.06],[20.7,.03]]},
    dB:{a:117.70,b:118.48,up:117.80,h:[[117.5,.52],[117.7,.42],[117.9,.31],[118.1,.20],[118.3,.10],[118.48,.05],[118.6,.03]]},
    dC:{a:23.94,b:24.96,up:24.40,h:[[23.9,.68],[24.1,.62],[24.3,.52],[24.5,.39],[24.7,.23],[24.86,.11],[24.96,.05],[25.1,.03]]},
    // out of the glide, once he has seen a section and let the board run at it: he sinks over the front knee with one hand out ahead of him and is folded by the time he is at the bottom
    sE:{near:1,a:1.95,last:2.30,b:2.76,up:2.60,h:[[1.93,.50],[2.1,.42],[2.25,.33],[2.4,.23],[2.6,.12],[2.76,.05],[2.9,.03]]}};
  const canDrop=()=>{const T=st.turn;if(st.mode!=='ride'||st.inTube||st.tb||st.armed||st.pure||st.f<.13)return false;if(!T)return st.phi<14&&st.phi>-66;return T.kind==='pump'||T.kind==='recover'&&!T.foam&&st.phi>-46&&st.phi<14&&T.t-T.t0c>.16};
  // the moment of film that looks and moves most like he does now, and was about as high on the wave
  function joinDrop(now){let B=null;for(const c in DROP){const D=DROP[c];if(D.near&&!(!st.turn&&st.src.k==='trim'&&st.eye>.4))continue;for(const q of cut(c,D.a,D.last||D.b-.20)){const J=unlike(now,q)+.9*Math.max(0,Math.abs(high(D.h,q.t)-st.f)-.06)+.0012*Math.abs(now.phi-q.phi)+(st.lastDrop===c?.07:0)-(D.near?.12:0);if(!B||J<B.J)B={J,c,q}}}return B}
  function startDrop(B){const now=nowAs(),was=st.turn;B=B||joinDrop(now);if(was)ev.push({k:'end',kind:was.kind,swept:Math.abs(st.phi-was.phi0),f:st.f,S:st.S});const D=DROP[B.c],t=B.q.t;st.lastDrop=B.c;
    const T=st.turn={kind:'drop',dir:0,c:B.c,D,t,a:t,b:D.b,tj:st.t,t0:st.t,t0c:t,phi0:st.phi,S0:st.S,f0:st.f,seg:D,rate:1,w:0,r:1,hs:high(D.h,t),held:0};st.sinceTurn=0;ev.push({k:'drop',c:B.c,f:st.f,S:st.S});
    setSrc(clipSrc(B.c,T),was&&was.c===B.c&&Math.abs(was.t-t)<.05?14:9);T.t+=st.dt*T.r;T.pc=sample(T.c,T.t).phi}
  function endDrop(trim){const T=st.turn;st.asWas=nowAs();st.dropWas={c:T.c,t:T.t,at:st.t,f0:T.f0};st.turn=null;st.sinceTurn=0;st.pumpEnd=st.t;ev.push({k:'end',kind:'drop',swept:0,f:st.f,S:st.S});if(trim){const b=lineAt(st.asWas);st.fMem=clamp(st.f,.30,.62);stand(b,8)}}
  // where the film had him at this moment, stretched to the height he started from and the bottom he is going to
  const FLOOR=.045,sink=(T,t)=>{const he=high(T.D.h,T.D.b),k=(T.f0-FLOOR)/Math.max(.08,T.hs-he);return FLOOR+(high(T.D.h,Math.min(t,T.D.b))-he)*k};
  function dropOn(dt,inp){const T=st.turn,D=T.D,want=inp.phi,age=st.t-T.t0,up=want!==null&&want>17,back=want!==null&&want<-120,dn=want!==null&&!back&&want<-28,low=T.t>=D.b-.01;
    if(up)T.up=want;else if(inp.pump||dn)T.up=0;if(T.up&&age>.08&&(st.f<.47||low)){endDrop();return bottom(T.up)}
    if((back||st.ask)&&(low||st.f<.16)){endDrop();bottom(st.ask&&st.ask.air?64:84);if(st.turn)st.turn.lip=1;return} // he is going all the way round it: bottom turn first, then the big one off the top
    if(inp.pump&&want===null&&canPump()&&(age>.20&&st.f<.27||low||age>1.25))return startPump(joinPump([{f:nowAs(),wait:0}],{only:st.onlyPump}));
    if(low){if(!dn&&!T.up||T.held>.80)return endDrop(true);T.held+=dt;T.r=.16}else T.r=clamp(.80+.024*st.S,.94,1.08)*(T.hs-high(D.h,D.b)>.02&&st.f>sink(T,T.t)+.12?.72:1); // key still down at the bottom: he stays there, loaded
    if(!T.stood&&T.t>D.up){T.stood=1;ev.push({k:'stroke',c:T.c,S:st.S})}
    T.t=Math.min(T.t+dt*T.r,D.b+.10);const p=sample(T.c,T.t).phi,dp=p-T.pc;T.pc=p;const d=dp+(p-st.phi)*(1-Math.exp(-5.5*dt));st.phi+=d;T.w=damp(T.w,d/dt,20,dt)}
  function setPump(q,w){const T=st.turn;Object.assign(T,{c:q.c,t:q.t,a:q.t,b:PUMP[q.c].b,tj:st.t,plan:null,chk:.1,mood:null,seg:PUMP[q.c]});T.r=pumpRate(T);(st.been=(st.been||[]).filter(r=>st.t-r.at<12)).push({c:q.c,t:q.t,at:st.t});setSrc(clipSrc(q.c,T),w);T.t+=st.dt*T.r;T.pc=sample(T.c,T.t).phi}
  const climb=(R,t)=>R.f+(high(UP.h,Math.min(t,UP.b))-high(UP.h,R.t))/(1-high(UP.h,R.t))*(R.to-R.f);
  const pumpRate=T=>(T.rise?.95:PUMP[T.c].r||1)*clamp(.86+.022*st.S,.94,1.12);
  const joinUp=now=>{let B=null;for(const q of UF){const J=unlike(now,q)+.0010*Math.abs(now.phi-q.phi)+.9*Math.max(0,q.t-21.86);if(!B||J<B.J)B={J,q}}return B};
  function startPump(B){const was=st.turn,low=!st.onlyPump&&st.f<.32&&st.S>6.8&&st.curl-st.x>.4&&(!B||!B.q||B.q.c!=='uE')?joinUp(nowAs()):null;if(low&&low.J<.75)B=low;B=B||joinPump([{f:nowAs(),wait:0}],{only:st.onlyPump});if(was)ev.push({k:'end',kind:was.kind,swept:Math.abs(st.phi-was.phi0),f:st.f,S:st.S});
    st.turn={kind:'pump',dir:0,phi0:st.phi,S0:st.S,t0:st.t,rate:1,n:0,fT:st.f,w:0,high:(st.f<.34||was&&was.kind==='drop')&&st.S>7.4};st.sinceTurn=0;if(B.q.c==='uE')st.turn.rise={t:B.q.t,f:st.f,to:.68};ev.push({k:'pump',c:B.q.c});setPump(B.q,9)}
  const dropAt=(c,t)=>startDrop({c,q:shot(c,t)}),pumpAt=(c,t)=>startPump({q:shot(c,t)}); // straight into a given stretch, for looking at it on its own
  const left=()=>st.pumpEnd!==undefined&&st.t-st.pumpEnd<.02?st.asWas:null; // he was pumping until this very step
  function endPump(){const T=st.turn,b=lineAt(st.asWas=nowAs());st.turn=null;st.sinceTurn=0;st.pumpEnd=st.t;st.fMem=clamp(st.f,.30,.62);ev.push({k:'end',kind:'pump',swept:0,f:st.f,S:st.S});stand(b,8)}
  function pumpOn(dt,inp){const T=st.turn,P=PUMP[T.c];T.let=!inp.pump;T.r=pumpRate(T);T.t+=dt*T.r;const p=sample(T.c,T.t).phi,dp=p-T.pc;T.pc=p;if(T.rise&&T.t>=UP.on){T.fT=st.f+.10;const F=film(UP.next);let q=F[0];for(const v of F)if(Math.abs(v.t-T.t)<Math.abs(q.t-T.t))q=v;T.rise=null;T.high=true;setPump(q,13)}
    // the board swings exactly as filmed. All we add is a little up or down to bring him back to the height this kind of pump lives at
    const hi=T.high?1:sstep(1.1,2.6,st.t-T.t0);const out=sstep(8.2,10.5,st.curl-st.x)*(1-(st.quick||0)),top=T.c==='hi'?.74:lerp(HIGH,.54,out);T.fT=damp(T.fT,lerp(P.f,Math.max(Math.min(P.f,.58),top),hi),T.high?3.2:1.0,dt); // the longer he keeps at it the higher the line he works; straight out of the bottom of a drop he goes up there in one
    const e=p+(T.rise?0:clamp((T.fT-st.f)*26,-9,T.high&&st.f<.55?20:11))-st.phi;T.turnV=damp(T.turnV??clamp(((st.wPhi||0)-dp/dt),-200,200),clamp(e*6,-115,125),16,dt);const d=dp+T.turnV*dt;st.phi+=d;T.w=damp(T.w,d/dt,20,dt);
    const i=clamp(Math.round((T.t-P.a)*60),0,P.pow.length-1);T.push=P.pow[i];if(T.push>1.6&&!T.hit1){T.hit1=1;T.n++;ev.push({k:'stroke',c:T.c,S:st.S})}else if(T.push<.8)T.hit1=0;
    const left=(T.b-T.t)/T.r,D=st.t-T.tj,ahead=n=>{const o=[];for(let q=T.t;q<=Math.min(T.b,T.t+n*T.r);q+=1/30)o.push({f:shot(T.c,q),wait:(q-T.t)/T.r});return o};
    // let go: he finishes the stroke and settles into trim where the two meet best
    if(T.let&&(st.t-T.t0>.50&&D>.30||left<.05)){if(!T.out){let b=null;for(const{f,wait}of ahead(Math.min(.42,left))){const J=lineAt(f).J+.18*wait+.006*Math.max(0,-24-f.phi);if(!b||J<b.J)b={J,at:f.t}}T.out=b||{at:T.t}}if(T.t>=T.out.at-.004)return endPump();return}
    if(!T.let)T.out=null;
    if(T.plan){if(T.t>=T.plan.at-.004){const q=T.plan.q;setPump(q,clamp(12.5-9*apart(shot(T.c,T.t).x,q.x),8.5,11.5));if(q.c==='uE')T.rise={t:q.t,f:st.f,to:lerp(.68,.60,out)}}return}
    if(T.rise||(T.chk-=dt)>0)return;T.chk=.07;if(!st.onlyPump&&(T.plan=nextPump(T)))return;
    if(left<(st.onlyPump?.45:.12))T.plan=joinPump(ahead(Math.min(.40,left)),{only:st.onlyPump})}
  // Board swing across a join: it leaves at the speed it was turning, dies away, and stops D degrees round. g stretches the filmed swing a little, tau is how long the old one lasts.
  function swing(phi,w,o,r,D){const wq=o.q.w*r,den=o.rem-wq*TAU;let g=o.fall&&Math.abs(den)>5?clamp((D-phi-w*TAU)/den,.7,1.4):1;const C=w-wq*g,E=D-phi-o.rem*g,up=!o.fall&&wq>15&&-C>wq+5?wq:0,per=up?up*Math.log(-C/up)-(-C-up):C;let tau=Math.abs(per)>20?clamp(E/per,.035,.16):TAU;return{g,C,tau,miss:Math.abs(E-per*tau)}}
  // The way out: over the next moments of this turn, find the one that looks and moves most like a moment of a filmed recovery, so that he ends up D degrees round and has enough of a recovery left to get home.
  function wayOut(T,D,win,home,past=99){const r=T.r||1;let B=null;
    for(const f of cut(T.c,T.t,Math.min(T.b,T.t+win*r))){const wait=(f.t-T.t)/r,phi=st.phi+f.phi-T.pc+(T.pc-st.phi)*(1-Math.exp(-7*wait)),w=f.w*r;if(phi>past)continue;
      for(const W of WAYS)for(const o of W.F){const off=Math.abs(D-o.low);if(off>52||B&&like(f,o)>=B.J)continue;const m=swing(phi,w,o,r,D);if(m.miss>30)continue;
        let J=(win<1?.5*wait:0)+.0022*Math.max(0,off-8)+.010*m.miss+.10*Math.abs(Math.log(m.g))+(W.key===st.lastWay?.03:0)+(W.key==='check'?.0006:.0014)*Math.max(0,home-D-o.avail*1.35);
        if(B&&J>=B.J)continue;J+=like(f,o);if(!B||J<B.J)B={J,f:f.t,o,D,w}}}
    return B}
  // a check turn that has come further round than the filmed one needs a longer way home than it was filmed with: borrow it from a bigger turn
  function longer(T,home,now){const W=T.way,low=sample(W.c,W.b).phi,end=W.F[0].avail;if(!now&&home-T.D-end*1.4<(st.pure?45:34))return null;let B=null;
    for(const f of now?cut(W.c,T.t+.02,Math.min(T.t+.26,T.b-.04)):cut(W.c,Math.max(T.t+.02,W.b),W.b+.40)){const phi=now?st.phi+(f.phi-T.pc):T.D+Math.max(0,f.t<W.b?0:f.phi-low)*1.2;for(const w of WAYS)if(w!==W)for(const o of w.F){if(o.fall)continue;const J=like(f,o)+.16*Math.abs(Math.log2(clamp((home-phi)/Math.max(o.avail,4),.2,5)))+.4*Math.max(0,f.t-(now?T.t:W.b));if(!B||J<B.J)B={J,f:f.t,o,D:T.D,w:0}}}return B}
  // still leaning on it when the filmed turn is about to run out: carry on round in one that goes further
  const DEEP=[{key:'wrap',a:3.26,b:3.80},{key:'carve',a:1.80,b:2.25}];
  function further(T){let B=null;for(const f of cut(T.c,T.t,T.b)){if(f.phi>-34||f.w>-60)continue;for(const W of DEEP)for(const q of cut(TOP[W.key].c,W.a,W.b)){const g=Math.abs(q.phi-f.phi);if(g>18||q.w>-60)continue;const J=unlike(f,q)+.002*g+.0002*Math.abs(f.w-q.w);if(!B||J<B.J)B={J,f:f.t,deep:W.key,q}}}return B}
  // as far round as he takes one: pointing back up the line at the foam, never into it. From there he comes home by a filmed way out
  function round(T,home){if(T.deep===undefined)T.deep=T.key==='fan'?-156-4*Math.random():-144-16*Math.random();const past=st.pure?{carve:-98,hack:-116,gouge:-148,fan:-146}[T.key]||-60:-60;for(const D of[T.deep,-134,-120]){const B=wayOut(T,D,9,home,past);if(B)return B}return null}
  function cross(B,home){const was=st.turn;
    if(B.deep){const T=startTurn('top',TOP[B.deep],-1,-206,{at:B.q.t,quiet:true,w:10});Object.assign(T,{key:B.deep,phi0:was.phi0,S0:was.S0,apex:was.apex,lim:'right',held:was.held,deeps:1});T.plan=round(T,home);T.big=was.big;return}
    const o=B.o,W=o.W,q=o.q,top=was.kind==='top',T=startTurn(o.fall?'top':'recover',o.fall?{c:W.c,a:q.t,b:W.b,plant:W.plant}:{c:W.c,a:q.t,p:W.p},o.fall?-1:1,home,{at:q.t,quiet:!top||o.fall,w:clamp(12.5-8*apart(shot(was.c,was.t).x,q.x),8.5,12)});
    if(top)st.lastWay=W.key;Object.assign(T,{way:W,D:B.D,home,hm:home,carry:0,tc:st.t,let:true,auto:was.auto,deeps:was.deeps,big:was.big});
    if(top){const m=swing(st.phi,B.w,o,T.r,B.D);T.carry=m.C;T.tau=m.tau;T.g=m.g}
    if(o.fall)Object.assign(T,{key:W.key,phi0:was.phi0,S0:was.S0,apex:was.apex});
    if(top&&W.key==='check')T.next=longer(T,home)}
  // the filmed turn has come as far round as it goes: the same film carries on into its own recovery
  function settle(T,home){const W=T.way,R=startTurn('recover',{c:W.c,a:W.b,p:W.p},1,home,{at:T.t,w:10});Object.assign(R,{way:W,D:T.D,hm:T.hm,next:T.next,carry:T.carry*Math.exp(-(st.t-T.tc)/T.tau),tau:T.tau,tc:st.t})}

  // the same film runs on: out of the bottom of the carve and back down the line, until a filmed recovery that looks like it takes over
  function ownOut(T){const O=T.seg.own,n=O.next,D=sample(T.c,T.b).phi,R=startTurn('recover',{c:T.c,a:T.b,p:O.p,path:T.seg.path,drag:5.6,sk:O.sk,foam:O.foam},1,-14,{at:T.t,w:16});
    Object.assign(R,{own:1,key:T.key,big:T.big,s0:st.x-st.curl,next:{f:n[0],D,w:0,o:{fall:false,q:shot(n[1],n[2]),W:{key:'own',c:n[1],p:n[3]}}}})}
  // far enough round, on the way out of a turn, to go straight into the next bottom turn
  const upOk=T=>(st.phi>-50||T.c==='check'&&T.t>2.52&&st.phi>-80)&&!(T.c==='wrap'&&T.t<4.84);

  // ---- turns
  function startTurn(kind,seg,dir,target,o={}){
    const a=seg.a,b=dir>0?seg.p:seg.b,was=st.turn;if(was&&!o.quiet)ev.push({k:'end',kind:was.kind,swept:Math.abs(st.phi-was.phi0),f:st.f,S:st.S});let t=o.at??(o.fromStart?a:findT(seg.c,a,b,st.phi,dir));if(o.at===undefined)t=Math.min(t,b-.12);if(kind==='top'&&!was&&o.at===undefined)t=Math.max(a,t-(seg.c==='wrap'?.15:seg.c==='gouge'?.18:.10));
    if(kind==='recover'&&seg===REC&&was&&was.kind==='top'&&was.seg.path)t=seg.a+.04;
    if(o.at===undefined&&was&&was.c===seg.c&&was.t>a-.24&&was.t<=b-.12&&(was.t<=a+.03||Math.abs(was.t-t)<.10)){t=was.t;if(kind==='top'&&was.kind==='bt'&&st.src.k==='clip'&&st.src.c===seg.c)o={...o,keep:1}}
    const T={kind,c:seg.c,t,a:o.a??a,b,dir,target,pc:sample(seg.c,t).phi,rate:o.rate||1,seg,t0:st.t,phi0:st.phi,S0:st.S,label:o.label,kept:!!o.keep};
    let pe=dir>0?-1e9:1e9;for(let q=t;q<=b;q+=.02){const p=sample(seg.c,q).phi;pe=dir>0?Math.max(pe,p):Math.min(pe,p)}T.pe=pe;T.ease=kind==='bt'&&t>50&&Math.abs(sample(seg.c,t).phi-st.phi)>14;st.turn=T;T.t0c=T.t;T.r=o.r??T.rate*tempo(T)*catchUp(T);if(o.keep){st.src=clipSrc(seg.c,T);st.hand=1}else setSrc(clipSrc(seg.c,T),left()?soften(left().x,shot(seg.c,T.t+.10).x):(o.key==='n5'||o.key==='n6')&&!st.pure&&!o.w?Math.min(11,soften(nowAs().x,shot(seg.c,T.t+.10).x)):o.w||11);if(o.keep!==1)T.t=Math.min(T.t+st.dt*T.r,T.b);T.pc=sample(seg.c,T.t).phi;st.sinceTurn=0;
    if(!o.quiet)ev.push({k:'turn',kind,dir,c:seg.c,f:st.f,S:st.S});return T}
  // still finishing the end of the last turn on the same film: hurry through it
  const catchUp=T=>T.t<T.a?1+.9*sstep(0,.05,T.a-T.t)*(T.kept?sstep(0,.14,st.t-T.t0):1):1;
  // how fast our heading moves against the filmed one: as filmed, plus a pull that takes out whatever difference is left
  function headBy(T,p,dp,dt){const e=p-st.phi,left=T.way&&T.carry?T.carry*Math.exp(-(st.t-T.tc)/T.tau)*dt:0; // coming out of a turn, the board is still swinging round for a moment
    if(T.way&&T.dir<0)return dp*T.g+left;
    if(T.kind==='top'||T.kind==='rebound')return dp+e*(1-Math.exp(-7*dt));
    if(T.kind==='bt'){const lim=Math.min(T.target,T.pe+4),k=1-Math.exp(-6*dt*(T.ease?sstep(-.02,.22,st.t-T.t0):1));return p<lim?dp+e*k:(lim-st.phi)*k}
    const rc=T.pe-p,rg=T.target-st.phi;let g=Math.abs(rc)>4?clamp(rg/rc,.35,T.way?1.5:1.25):1;if(dp*T.dir<0)g=.4;return dp*g+left}
  // a top turn comes all the way round unless he is only pointing it back down
  const stopAt=T=>T.key==='rail'||T.target<-120?T.pe:Math.max(T.pe,Math.min(T.target,-90)-28);
  function endTurn(){const t=st.turn;st.turn=null;st.sinceTurn=0;ev.push({k:'end',kind:t.kind,swept:Math.abs(st.phi-t.phi0),f:st.f,S:st.S});
    standNow(7.5)}
  // which bottom turn: laid right over with a hand in the water from the trough, flatter and quicker from half way up
  const kindBT=(f,target)=>{const flat=target<56||f>.40;return st.ask&&st.ask.air?flat?SET.low:SET.air:flat?SET.high:f<.16?SET.deep:SET.mid},pickBT=(f,target)=>pick(kindBT(f,target).map(i=>BT[i]),st.bt);
  // nobody drops faster than he falls: from standing tall to sitting on the rail takes as long as it takes
  const HDY=JN.indexOf('HD')*3+1,soften=(a,b)=>Math.min(clamp(13.5-7*apart(a,b),8,12),5.76/Math.sqrt(Math.max(.16,a[HDY]-b[HDY])));
  const nearBT=(at,arr)=>{const c=arr.map(i=>{const g=BT[i];return[g,unlike(at,shot(g.c,findT(g.c,g.a,g.p,st.phi,1)))+(g===st.bt?.05:0)]}),m=Math.min(...c.map(v=>v[1])),o=c.filter(v=>v[1]<m+.07);return o[(Math.random()*o.length)|0][0]};
  const pick=(arr,last)=>{const a=arr.filter(v=>v!==last);return a[(Math.random()*a.length)|0]};
  function launch(kind,o={}){
    // at a section every hit and every air settles it there and then. The floater goes over the top of it instead, and it is behind him when he comes down
    if(buried()&&st.mode==='ride'){st.armed=null;return}
    did(kind);st.gap=0;if(FLY[kind].shut){if(!shut(1)&&!st.pure)st.gap=-1.15}else if(kind==='float'){st.overIt=!st.pure&&st.sections&&(st.warned||st.part==='fast')?1:0;if(st.overIt)ev.push({k:'across'})}else if(kind!=='slide')shut();if(FLY[kind].path)return follow(kind);const F=FLY[kind],TH=F.then&&FLY[F.then[0]],hv=st.hv||[0,0,0],c0=V.add(st.bp,Q.rot(st.bq,[st.out[0],st.out[1],st.out[2]]));const A=F.air;let T=F.T*(o.T||1);if(A){const vy=clamp(hv[1]*A.k,A.lo,A.hi);T=(vy+Math.sqrt(vy*vy+2*GR*(TH?Math.max(-.40*vy*vy/GR,c0[1]-crest(st.x)-high(TH.path,F.then[1])):Math.max(.2,c0[1]-1.35))))/GR} // he leaves with the speed he came up with, and that alone decides how high and how long
    const q=sample(F.c,F.b).pose,near=A&&st.hollow<.1,x2=st.x-(A?T*(A.vx+Math.max(0,st.S-6)*A.vs):F.dx),curl1=near?Math.max(x2-A.sk-st.gap,st.curl-10.4*T):st.curl-st.curlV*T;let bqE=Rig.q4(q,3),bqL=null;
    const x1=near?x2:clamp(x2,curl1-14,curl1-.4),f1=o.f1??F.f1??.3,save=Wave.st.curl;Wave.st.curl=curl1;const e=Wave.frame(x1,f1),down=TH&&touchAt(F.then[0],F.then[1],x1);Wave.st.curl=save;
    if(A&&!TH){ // level out onto the water for the landing
      const a=A.head*DEG,fw=V.norm(V.add(V.mul(e.ahead,Math.cos(a)),V.mul(e.up,Math.sin(a)))),n=V.norm(V.sub(e.n,V.mul(fw,V.dot(e.n,fw))));bqL=Q.fromAxes(fw,n,V.cross(fw,n));bqE=Q.slerp(bqE,bqL,.70)}
    const land=down||V.add(V.mad(e.p,e.n,.06),Q.rot(bqE,[q[0],q[1],q[2]]));
    let from=st.turn&&st.turn.c===F.c&&st.turn.t>F.a-.30?Math.min(st.turn.t,F.a):F.a;if(st.turn&&st.turn.kind==='top')while(from<F.a+.12&&sample(F.c,from).phi>st.phi+6)from+=.0167;st.mode='fly';st.turn=null;st.fly={kind,F,T,bqL,ds:st.gap,a0:Math.max(F.a,from),gap:Math.max(0,F.a-from),u:0,t:from,x1,f1,c0,land,v0:[(land[0]-c0[0])/T,(land[1]-c0[1])/T+GR*T/2,(land[2]-c0[2])/T],q0:st.bq.slice(),off0:st.pOff.slice()};
    if(A)st.lastAir=kind;st.fly.dv=[0,1,2].map(i=>clamp(hv[i]-st.fly.v0[i],-6,6));st.fly.w0=(st.bw||[0,0,0]).slice();const o2={t:from,r:(F.b-Math.max(F.a,from))/T*(A?1.22:1)+Math.max(0,F.a-from)/.085};st.fly.o=o2;st.com=c0.slice();setSrc(clipSrc(F.c,o2),13);st.name=F.name;st.nameT=st.t;st.air=0;st.armed=null;ev.push({k:'launch',kind,S:st.S,f:st.f})}

  // where the film has his hips at this moment, if he were over here
  function touchAt(kind,at,x){const F=FLY[kind],k=[st.fly,st.bq];st.bq=Rig.q4(sample(F.c,at).pose,3);st.fly={kind,F,u:0,o:{t:at},x,y0:null,dy:0};const p=track(0);[st.fly,st.bq]=k;return p}
  // he has gone straight at the part that was about to go. It comes down on him, and with that it is over: behind it the wave stands and waits for him. on: one of the moves that lets itself be buried by it
  function shut(on){if(st.pure||!st.sections||!(st.warned||st.part==='fast'))return false;const C=st.chunks||(st.chunks=[]),R=Math.random;for(const c of C)if(c.t<0&&st.x-c.x<5.5&&st.x-c.x>-2)c.t=0;if(on)C.push({x:st.x-1.3,w:.95,h:2.1,lead:9,t:0,seed:R(),L:0});
    st.part='slow';st.partT=4.6+1.4*R();st.partNext=R()<.72?'mid':'fast';st.twice=false;st.warned=0;st.warnT=st.freeT=0;st.secGo=0;st.hitIn=0;st.ckX=null;ev.push({k:'shut'});return true}

  const tempo=T=>clamp((T.kind==='bt'?.62:.58)+st.S*(T.kind==='bt'?.040:.052),.80,1.12);
  function steer(dt,inp){
    let want=inp.phi;st.sinceTurn+=dt;if(st.inTube){want=null;st.fMem=.33;if(st.drive>0)st.pump=1}
    const s=st.x-st.curl;
    // in the foam there is only one thing to do, and up or left both do it: pump out over the top of it
    if(st.caught&&s>.2&&(!st.turn||/pump|recover|drop/.test(st.turn.kind))&&want!==null&&(want>17||want<-28)){inp={...inp,phi:null,pump:want>17};want=null}
    // down from the high line, a pump or trim: the drop. Up out of it is the bottom turn, left is the next pump
    const dn=want!==null&&want<-28&&want>-120;if(!dn){if(st.dnKey&&st.fMem<.10)st.fMem=.30;st.dnKey=0}
    if(st.turn&&st.turn.kind==='drop')return dropOn(dt,inp);
    if(dn&&canDrop()&&(!st.dnKey||st.f>.40)){st.dnKey=1;return startDrop()}
    if(want!==null&&want>17&&want<=56&&st.f>.66&&(!st.turn||st.turn.kind==='pump')&&canPump()){inp={...inp,phi:null,pump:true};want=null} // up and left up there: along the high line
    if(want!==null&&want>56&&st.f>.60&&!st.ask&&canDrop()){startDrop();if(st.turn&&st.turn.kind==='drop')st.turn.up=want;return}
    // left: pump down the line. Any other arrow takes over from it at once
    if(st.turn&&st.turn.kind==='pump'){if(want===null&&canPump())return pumpOn(dt,inp);endPump()}else if(inp.pump&&canPump()){const R=st.turn;if(!R&&st.phi>-60)return startPump(); // still pointing at the beach: he comes round first
      if(R&&R.kind==='recover'&&!R.seg.then&&st.phi>-36&&R.t-R.t0c>.16){const B=joinPump([{f:nowAs(),wait:0}],{only:st.onlyPump});if(B.J<(st.phi>-22?.40:.26)||R.t>=R.b-.06)return startPump(B)}}
    // trim = hold the height you are at; anything else is a heading you point at
    if(!st.turn&&want!==null&&want<-28&&want>-120&&st.f<.16&&st.phi>-34){want=null;st.fMem=.07} // down, and he is down: along the bottom as low as it goes
    let target;if(covered()&&(want===null||want<20))target=clamp(sample('tube',tubeT()).phi,-40,10);else if(want===null){target=-13+clamp((st.fMem-st.f)*46,-22,26);if(st.fMem<.10)target=Math.max(target,-16)}else{target=want;st.fMem=clamp(st.f,.28,.72)}
    const T=st.turn;{const drop=!T&&(want!==null&&want<-28||st.phi<-34)&&st.phi<-26&&st.f<.60;if(drop&&st.src.k==='trim'){if(!st.nextBT){st.nextBT=st.armed?lead(st.armed):pickBT(want!==null&&want<-75?0:.3,84);st.ownBT=true}setSrc(loadSrc(st.nextBT),9)}else if(st.src.k==='load'&&!T&&st.phi>-20)standNow(7)}
    if(T){
      const wantDir=target-st.phi;
      if(want===null&&T.kind==='recover')T.target=Math.max(T.target,-14); // let go on the way out and he finishes it
      // he was running at the beach with the key down and has only now let go: this film has no more turn in it, so he comes round in one that does
      if(T.kind==='recover'&&T.way&&!T.next&&!T.late&&T.target>-40&&(T.hm<-40&&T.target-st.phi-1.5*Math.max(0,T.pe-T.pc)>34||T.way.key==='check'&&!st.pure&&st.f<.26&&st.phi<-34&&T.b-T.t>.12)){T.late=1;T.next=longer(T,T.target,1)} // or the flat water is coming up under him
      if(want!==null){if(T.dir>0){if(T.kind==='bt'&&!st.armed&&target<-28);else if(T.kind==='bt')T.target=st.armed?clamp((FLY[st.armed]||{}).h||86,st.phi,86):clamp(st.ask&&st.ask.air?Math.min(target,64):target,Math.max(18,st.phi),Math.max(st.phi,T.seg.cap||84));else if(T.kind==='recover'&&!(T.own&&target<-60)&&(T.c==='wrap'?T.t>4.92:target>-60||T.t-T.t0c>.42))T.target=Math.max(st.phi,Math.min(target,-10))}else if(target<T.target||(!T.auto&&target<st.phi))T.target=Math.max(-206,target);if(T.auto&&target<-60)T.auto=false}
      const rate=T.rate*tempo(T)*catchUp(T)*(T.c==='wrap'&&T.t>3.62&&T.t<4.2?1+.45*sstep(-2.2,.6,s):1);T.r=rate;T.t+=dt*rate*(T.kind==='bt'&&!T.seg.then?st.armed||st.ask?clamp((T.b-T.t)/.055,.15,1):clamp((T.b-T.t)/.08,.12,1):1);const p=sample(T.c,Math.min(T.t,T.b)).phi,dp=p-T.pc;T.pc=p;st.phi+=headBy(T,p,dp,dt);
      if(T.kind==='bt'&&T.seg.then&&(T.t>=T.b-.02||st.phi>54))return startTurn('bt',T.seg.then,1,Math.min(T.target,T.seg.then.cap||84),{w:12});
      if(T.kind==='recover'&&T.seg.then&&T.t>=T.b-.02){startTurn('recover',T.seg.then,1,T.target,{w:10}).foam=T.foam;return}
      if(T.kind==='recover'&&T.next&&T.t>=T.next.f-.004)return cross(T.next,T.target);
      if(T.kind==='top'){ // the key is his weight on the rail: leaning on it keeps the turn going, letting go lets him out
        const held=want!==null&&want<-28,home=want===null?-14:clamp(want,-90,-14);
        if(T.way){T.home=home;if(!held||want>-120)T.more=null;else if(!T.more&&!T.deeps&&!inp.pure&&st.phi>-88){const m=further(T);T.more=m&&m.J<.52?m:1} // leaned on again before he is out of it: carry on round
          if(T.more&&T.more!==1&&T.t>=T.more.f-.004)return cross(T.more,home);if(T.t>=T.b-.004)settle(T,home);return}
        // the two with the arm up have their own way home on film. Leaned on, or thrown at the lip with Space, he takes it all the way round and rides it out the way it went
        if(T.seg.own){if(!T.ownOn&&(T.hit&&T.auto||held&&want<-120&&(T.held||0)>.30)){T.ownOn=1;T.plan=null;T.let=!!T.hit;T.D=sample(T.c,T.b).phi}if(T.ownOn){if(T.t>=T.b-.004)ownOut(T);return}}
        if(held){T.held=(T.held||0)+dt;if(T.auto){T.auto=false;T.let=false;T.plan=null}if(T.let){T.let=false;T.plan=null;T.lim=null}const lim=want<-120?'right':'down';if(T.lim!==lim){T.lim=lim;T.plan=lim==='down'?wayOut(T,-104-22*Math.random(),9,home,-46):(T.key==='mid'||T.key==='rail')&&!inp.pure&&further(T)||round(T,home)}}
        else if(!T.let){T.let=true;const w=shot(T.c,T.t).w*rate;// how far he gets: as far as he has already come, or as far as he had leaned on it, whichever is more
          T.D=T.auto?T.Da:Math.min(-lerp(72,118,sstep(.12,.55,T.held||0)),st.phi+w*(TAU+.02)-6)+(Math.random()-.5)*12;T.D=Math.max(T.D,-160);T.plan=(T.auto?wayOut(T,T.D,9,home,-24):wayOut(T,T.D,.45,home))||(T.D<-120?round(T,home):null)}
        // the foam is right there: time to come out of it
        if(!T.near&&s>-2.2&&st.phi<-50&&!inp.pure){T.near=1;const B=wayOut(T,Math.max(-150,st.phi-26),.40,home);if(B)T.plan=B}
        if(T.plan&&T.t>=T.plan.f-.004)return cross(T.plan,home)}
      const done=T.t>=T.b-(T.kind==='bt'?.012:0)||(T.dir>0?st.phi>=T.target-1.5&&T.t>T.a+.25:st.phi<=stopAt(T)+1.5);
      // change of mind: the other rail
      if(T.kind==='bt')T.btm=Math.min(T.btm??9,st.f);if(T.kind==='bt'&&!st.armed&&!st.ask&&!st.plan){const ask=want!==null&&wantDir<-26?target:st.tapQ?st.tapQ.phi:0,yet=(T.t-T.a>.30||st.phi>12)&&(T.lip?rise()>.90&&st.phi>30:ask<-120&&st.phi<22&&T.t-T.a<.42?st.f>.38:rise()>.58);if(want!==null&&wantDir<-26){if(yet)return goDown(target);st.tapQ={phi:target,t:st.t+.55,h:st.holdT}}
        else if(st.tapQ&&yet){const q=st.tapQ;st.tapQ=null;if(st.t<q.t){goDown(q.phi);if(st.turn&&st.turn.kind==='top')st.turn.held=q.h||0;return}}}
      if(T.kind==='bt'&&!st.armed&&!st.ask&&!st.plan&&st.f>.86&&st.phi>10)return goDown(want===null||want>-10?-84:want,true);
      if(T.kind==='recover'&&target>20&&upOk(T))return bottom(target);
      if(done){if(T.kind==='bt'&&st.phi>14){T.t=Math.min(T.t,T.b);T.hold=(T.hold||0)+dt;if(!st.armed&&!st.ask&&!st.plan&&(st.f>.80||T.hold>.35))return goDown(want===null||want>-10?-84:want,true)}else if(T.kind==='top'&&(want===null||T.auto||want>-60||st.phi<-135&&want>-120))return goUp(want===null||T.auto?-14:clamp(want,-90,-14));else endTurn()}
    }else{
      const d=target-st.phi;
      if(want!==null&&d>26&&target>17)st.phi<-74?goUp(target):bottom(target);
      else if(want!==null&&d<-26&&(target<-100||st.phi>12)&&st.phi>-100)goDown(target);
      else if(st.phi<-62&&(want===null||(st.phi<-120&&s>-5)))goUp(-14);
      else{const w=clamp(d*3.1,-105,88);st.phi+=w*dt;st.trimLean=damp(st.trimLean||0,clamp(w/88,-1,1),7,dt)}
    }
  }
  function ride(dt,inp){const p0=st.phi;steer(dt,inp);if(st.mode!=='ride')return;st.wPhi=(st.phi-p0)/dt;
    const s=st.x-st.curl,fr=Wave.frame(st.x,st.f),Lf=wPerF(st.x),sinS=clamp(fr.up[1],-.2,1);
    const ph=st.phi*DEG,c=Math.cos(ph),sn=Math.sin(ph),tw=st.turn?Math.abs(st.phi-(st.pphi??st.phi))/dt*DEG:0;st.pphi=st.phi;st.omega=damp(st.omega||0,tw,14,dt);
    // speed: falling down the face pays, climbing and burying rail cost, the pocket and a pump add
    const sl=s<0?s*lerp(1,Wave.st.line,.75):s,sp=s<0?s*lerp(1,Wave.st.line,.25):s; // how far out he is, measured by the wall that is left there: a lined-up stretch has power a long way ahead of the curl, a fat one almost none
    const fastQ=st.quick||0,pocket=Math.exp(-Math.pow(((s<0?s*lerp(1,Math.max(1,Wave.st.line),.7):s)+3.2)/4.2,2))*sstep(-.1,.35,st.f),Pm=st.turn&&st.turn.kind==='pump'?st.turn:null,Dp=st.turn&&st.turn.kind==='drop'?st.turn:null;let a=-GR*sinS*sn*.92-.0275*st.S*st.S*Math.sign(st.S)-st.omega*.20+pocket*1.9+st.pump*3.2*sstep(-15,-8,sl)-.55*Math.max(0,-9-sl);
    // a pump: quicker down than up, and each time the legs straighten the board jumps forward
    if(!st.turn&&st.pump<.1&&!st.inTube)a-=.75+pocket*1.9*(.25+.65*fastQ); // standing on it only ever gets him so far, and least of all where the wave runs
    if(st.turn&&st.turn.kind==='bt'&&st.turn.drive)a+=st.turn.drive*(.0135*st.S*st.S+1.5*sstep(14,50,st.phi));
    if(Pm)a=.35-GR*sinS*Math.sin((st.phi-PUMP[Pm.c].w0)*DEG)*.55-.0275*st.S*st.S+pocket*1.1+PUMP[Pm.c].go*(.90+.30*fastQ)*(Pm.push||1)*sstep(-16,-8,sp)-.55*Math.max(0,-9-sp)-(Pm.high?GR*.42*Math.max(0,st.vw||0)*sinS/Math.max(st.S,4):0);
    // a drop: every metre he falls comes back as speed
    if(Dp)a=-GR*1.10*Math.min(0,st.vw||0)*sinS/Math.max(st.S,4)-.013*st.S*st.S+(Dp.t>Dp.D.up?.9:.3)-.3*Math.max(0,-9-sl);st.S=clamp(st.S+a*dt,3.0,11.8);
    st.L=damp(st.L,-GR*sinS*c*.035,6,dt);
    // fit the arc to the wave: a good surfer reads the lip and stretches or tightens the turn to meet it
    let k=1;const Tn=st.turn;if(Tn&&!Pm){const dir=Tn.dir,p0=sample(Tn.c,Tn.t).phi,rc=Tn.pe-p0,g=Tn.kind==='recover'&&Math.abs(rc)>4?clamp((Tn.target-st.phi)/rc,.35,1.25):1,r=Tn.r||1;let I=0,F2=st.f;
      if(dir>0){const e=Tn.kind==='bt'?(Tn.seg.e||(st.armed?((FLY[st.armed]||{}).e||.94):.80+.12*sstep(40,75,Tn.target))):.30,N=10,h=(Tn.b-Tn.t)/r/N;for(let i=0;i<N;i++){const pq=sample(Tn.c,Tn.t+h*r*(i+.5)).phi,ph2=Tn.kind==='bt'?Math.min(pq,Tn.target)+(st.phi-p0)*Math.exp(-6*h*(i+.5)):st.phi+(pq-p0)*g,v=st.S*.93*Math.sin(ph2*DEG)+cw(F2);I+=v*h;F2=clamp(F2+v*h/Lf,-.3,1)}if(Tn.kind==='bt'&&I>.05){const need=(e-st.f)*Lf/I;k=clamp(need,.45,1.28);Tn.rate=damp(Tn.rate,clamp(1.22/Math.max(need,.1),.60,1),7,dt)}}
      else if(st.phi>-20&&Tn.phi0>14){const h=.03;let ph2=st.phi;for(let i=0;i<16&&ph2>-14;i++){ph2=st.phi+(sample(Tn.c,Tn.t+h*r*(i+.5)).phi-p0)*g;I+=(st.S*.9*Math.sin(ph2*DEG)+cw(.9))*h}if(Tn.apex===undefined){const n=st.f+I/Lf;Tn.apex=n>.86?.955:n}if(I>.03)k=clamp((Tn.apex-st.f)*Lf/I,.05,1.4)}}
    st.kap=damp(st.kap,k,st.turn&&st.turn.dir<0?16:9,dt);
    let vw=st.S*sn+st.L*c+cw(st.f);if(vw>0)vw*=st.kap;
    // covered: he holds his height by hanging on the inside rail and the hand, whatever the nose is doing
    st.tubeW=damp(st.tubeW||0,covered()?1:0,6,dt);if(st.tubeW>.01)vw=lerp(vw,(.308+.012*Math.sin(st.t*1.1)-st.f)*3.6*Lf,st.tubeW);let vx=-st.S*c*1.0+st.L*sn;
    if(s>.5&&!st.inTube){const k=sstep(.5,2.4,s),K=Tn&&Tn.kind,v=Pm?clamp(st.curlV+2.3,6.6,9.7):K==='bt'||K==='drop'?clamp(st.curlV+1.5,6,8.6):clamp(st.curlV-1.5,4.2,6.6),floor=lerp(.40,-.16,sstep(.6,4,s));vx=lerp(vx,-v,k*.88);vw=lerp(vw,((Pm?Math.max(floor,.06):floor)-st.f)*3.2,k*(K==='bt'&&st.phi>20?.25:.75));st.S=damp(st.S,Pm?7.6:6,1.6*k,dt)}
    if(Tn&&Tn.c==='wrap'&&Tn.t>4.0){ // the foam ball stops him, carries him, and hands him back
      const on=sstep(4.02,4.34,Tn.t)*(1-sstep(4.60,4.95,Tn.t))*sstep(-2.6,-.4,s),out=sstep(4.55,4.85,Tn.t);vx=lerp(vx,-st.curlV-clamp((s-.25)*3,-3,4),on);vw=lerp(vw,(.54-st.f)*4.2*Lf*.5,on);if(out>0)vx=lerp(vx,-st.curlV-3.2-1.2*Math.max(0,s),out*.9*sstep(-2.2,-1.1,s));st.S=damp(st.S,5.6,3.5*on,dt)}
    {const on=Tn&&Tn.foam?1-sstep(-58,-22,st.phi):0;st.carry=damp(st.carry||0,on,on>(st.carry||0)?30:8,dt);const q=st.carry;if(q>.01){vx=lerp(vx,-st.curlV-2.9-1.4*Math.max(0,s+.6),q*.95);vw=lerp(vw,(.30-st.f)*2.6*Lf*.5,q*.8);st.S=damp(st.S,6,2.5*q,dt)}}
    if(Tn&&Tn.own&&Tn.seg.sk){const g=high(Tn.seg.sk,Tn.t),q=g+(Tn.s0-high(Tn.seg.sk,Tn.a))*Math.exp(-2.4*(st.t-Tn.t0));vx=lerp(vx,-st.curlV-clamp((s-q)*3.6,-3.4,4.4),.92*sstep(0,.16,st.t-Tn.t0));st.S=damp(st.S,6.8,2.4,dt)} // into the foam and out of it again as far as he went on film
    if(Tn&&Tn.kind==='rebound'&&Tn.c==='launch'){const on=sstep(55.0,55.24,Tn.t)*sstep(-3.0,-.6,s);vx=lerp(vx,-st.curlV-clamp((s-.10)*3,-3,4),on);vw=lerp(vw,(.60-st.f)*4.2*Lf*.5,on)}
    const onP=Tn&&(Tn.kind==='top'||Tn.own)&&Tn.seg.path&&st.rig;if(!onP&&st.pw>.01){st.pw=damp(st.pw,0,9,dt);vw=lerp(vw,st.vw,Math.min(.92,st.pw))}
    if(onP){let P=Tn.line||Tn.seg.path;const h=st.rig.J.hips,r=h[1]-crest(h[0]);
      // filmed from lower on the wave than he is now: he tops out from where he is instead of being brought down to where that turn began
      if(Tn.r0===undefined&&Tn.seg.crest&&r>high(P,Tn.t)+.04){const a=Tn.t,b=Tn.seg.crest,e=high(P,b),L=[[a-.08,r]];for(let t=a;t<b-.02;t+=.06){const l=lerp(r,e,sstep(0,1,(t-a)/Math.max(.05,b-a))),q=high(P,t);L.push([t,.5*(l+q+Math.sqrt((l-q)*(l-q)+.004))])}P=Tn.line=[...L,...P.filter(q=>q[0]>=b)]}
      if(Tn.r0===undefined)Tn.r0=clamp(r-high(P,Tn.t),-1.1,.5);const off=Tn.r0*Math.exp(-2.6*(st.t-Tn.t0)),v0=(high(P,Tn.t+.02)-high(P,Tn.t))*50*(Tn.r||1);vw=lerp(vw,clamp(v0-2.6*off+(high(P,Tn.t)+off-r)*7,-5.5,5.5),sstep(0,.12,st.t-Tn.t0)*(1-sstep(.12,.40,st.hollow)));st.pw=(1-sstep(.12,.40,st.hollow))*sstep(0,.12,st.t-Tn.t0);if(st.phi<-95)st.S=damp(st.S,Tn.seg.drag,2.6,dt)}
    if(Pm&&Pm.rise){const R=Pm.rise,g=climb(R,Pm.t),v0=(climb(R,Pm.t+.03)-g)/.03*(Pm.r||1)*Lf+(g-st.f)*6*Lf,q=st.vw||0;vw=q+clamp(v0-q,-30*dt,30*dt);st.pk=.95}
    else if(Pm){ // up and down the face as far as the filmed board went, about the height he is working at
      const v0=Math.min(st.S,lerp(7.4,8.6,fastQ))*.90*Math.sin((Pm.pc-PUMP[Pm.c].w0)*DEG)+clamp((Pm.fT-st.f)*1.5*Lf+(st.f<.12?(.12-st.f)*7*Lf:st.f>(Pm.c==='hi'?.90:.80)?((Pm.c==='hi'?.90:.80)-st.f)*7*Lf:0),-4.2,3.4),q=st.vw||0;vw=q+clamp(v0-q,-34*dt,34*dt);st.pk=.95}
    else if(Dp){const g=sink(Dp,Dp.t),v0=(sink(Dp,Dp.t+.03)-g)/.03*(Dp.t<Dp.b?Dp.r:0)*Lf+(g-st.f)*6*Lf,q=st.vw||0;vw=q+clamp(v0-q,-30*dt,30*dt);st.pk=.95}
    else if(st.pk>.01){st.pk=damp(st.pk,0,9,dt);vw=lerp(vw,st.vw,st.pk)} // and whatever comes next takes over from the speed he had
    if(!Tn&&st.dnKey&&st.f<.24){vw=clamp((.065-st.f)*4*Lf,-2.4,.6);st.pk=.95} // key still down: he stays down there
    if(st.vx0!==null&&st.vx0!==undefined)vx=st.vx0+clamp(vx-st.vx0,-95*dt,95*dt);st.vx0=vx; // even the foam needs a moment to turn him round
    st.x+=vx*dt;st.f+=vw*dt/Lf;st.vw=vw;st.vx=vx;
    if(st.phi<-120&&st.f>.80)st.f=damp(st.f,.80,8,dt);if(st.f>(st.cap=s>-4?damp(st.cap??.985,ceiling(st.x),30,dt):.985)){st.f=st.cap<.97?damp(st.f,st.cap,16,dt):st.cap;if(st.cap<.86&&st.turn&&st.turn.kind==='bt'){st.armed=null;return goDown(-60,true)}if(st.armed&&st.phi>26&&st.turn&&st.turn.kind==='bt'){const k=st.armed;st.lastFly=k;return launch(k)}if(!st.turn&&st.phi>0)goDown(-28,true)}if(st.f<-.42){st.f=-.42;st.S*=1-dt*.4}
    // pumping: hips drop and rise with the line
    st.trimRate=damp(st.trimRate,.75+.9*st.pump+Math.max(0,8-st.S)*.05,5,dt);standing(dt);st.pump=Math.max(0,st.pump-dt*2.2);
  }
  function bottom(target){const R=st.turn&&st.turn.kind==='recover'&&st.turn.c==='greenA'&&st.turn.t>1.9,own=st.ownBT&&st.nextBT&&!kindBT(st.f,target).includes(BT.indexOf(st.nextBT)),went=st.dropWas&&st.t-st.dropWas.at<.03?st.dropWas:null,on=went&&!st.armed&&BT.find(g=>g.c===went.c&&went.t>g.a-.40&&target<=(g.cap||84)+4&&target>=56),seg=on||(st.armed&&(st.nextBT&&(LEAD[st.armed]||[]).includes(BT.indexOf(st.nextBT))?st.nextBT:lead(st.armed)))||!own&&st.nextBT||(R&&Math.random()<.6?BT[3]:left()?nearBT(left(),kindBT(st.f,target)):pickBT(st.f,target));st.nextBT=null;st.ownBT=false;st.bt=seg;const drive=went?sstep(.18,.62,went.f0):0;startTurn('bt',seg,1,clamp(target,24,seg.cap||84),on?{rate:1,w:16,at:Math.max(went.t,seg.a-.24),keep:went.t>=seg.a-.26?2:0}:{rate:1,w:15}).drive=drive}
  function goUp(target){startTurn('recover',st.phi<-166?OUT:REC,1,Math.min(target,-12),{w:9})}
  // how high a turn started here would carry him: the longer he leaves it, the closer to the lip
  const rise=()=>{const p=Math.max(st.phi,-14);return st.f+(st.S*.9*(.970-Math.cos(p*DEG))/5.236+cw(.75)*(p+14)/300)/wPerF(st.x)};
  function goDown(target,auto){
    const wide=target<-120,bt=st.turn&&st.turn.kind==='bt'?st.turn:null,low=!auto&&rise()<.84,
      big=bt&&!low&&(bt.btm??9)<.20&&st.S>6;
    let opts=wide?(st.phi<22?['wrap','gouge']:big?['fan','carve','hack','fan']:low?['carve','mid','rail']:['carve','hack','mid','rail']):big?['fan','carve','hack']:low?['carve','rail','mid']:['carve','rail','hack','mid'];
    if(wide&&!low&&st.phi>=22&&!st.pure)opts=[...opts,'n5',...(st.x-st.curl>-4.4?['n6']:[])];
    // the biggest one is picked up on the way to the lip and not at it: the film runs straight on from the bottom turn into it
    const F=TOP.fan;let onto=null;if(big&&st.phi>36){if(bt.c===F.c&&bt.t>F.a-.34)onto={J:0,t:Math.max(bt.t,F.a-.30)};else{const at=shot(bt.c,bt.t);for(const q of cut(F.c,F.a-.34,F.a)){const J=unlike(at,q)+.006*Math.abs(q.phi-st.phi);if(!onto||J<onto.J)onto={J,t:q.t}}}}
    if(!onto||onto.J>.62)opts=opts.filter(k=>k!=='fan');
    // of those, only the ones that start the way he is already moving
    const pm=left();if(bt&&opts.length>2||pm){const at=pm||shot(bt.c,bt.t),c=opts.map(k=>{const g=TOP[k];return[k,k==='fan'?onto.J:unlike(at,shot(g.c,findT(g.c,g.a,g.b,st.phi,-1)))]}),m=Math.min(...c.filter(v=>v[0]!=='fan').map(v=>v[1]));opts=c.filter(v=>v[0]==='fan'||v[1]<m+(pm?.08:.17)).map(v=>v[0])}
    const k=st.nextTop||opts.includes('fan')&&st.lastTop!=='fan'&&st.S>7.4&&Math.random()<.60&&'fan'||fresh(opts)||opts[0];st.nextTop=null;st.lastTop=k;did(k);const run=k==='fan'&&onto,T=startTurn('top',TOP[k],-1,Math.max(target,-206),run?{at:onto.t,a:onto.t,w:11,keep:!onto.J&&Math.abs(onto.t-bt.t)<.02?1:0}:{});if(run)T.run=F.a+.04;T.key=k;T.big=bt?sstep(.36,.08,bt.btm??9)*sstep(5.4,8,st.S):.5*sstep(7.4,9.6,st.S);T.auto=!!auto;T.low=low;if(!auto)T.held=st.holdT||0;
    if(auto)T.Da=-74-72*Math.random()*clamp((st.S-4.2)/2.6,.35,1); // left to himself he picks how far to take it, and never the same twice
    if(!low)T.apex=.955;st.name=k==='fan'?'Power carve':k==='wrap'?'Cutback':k==='hack'?'Layback wrap':k==='gouge'?'Laid-out carve':k==='n5'?'Arm-up carve':k==='n6'?'Carve and foam bounce':low?'Open-face carve':k==='rail'?'Hand-to-rail carve':'Lip carve';st.nameT=st.t}

  // ---- moves that ride the lip or the foam. Height comes from the film, distance along the wave from keeping his place next to the curl, and depth from the water itself.
  const crest=x=>Math.max(Wave.pos(x,1.7)[1],Wave.pos(x,2.1)[1]);
  function high(P,t){let i=0;while(i<P.length-2&&t>P[i+1][0])i++;const a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],d=P[Math.min(P.length-1,i+2)],h=c[0]-b[0],u=clamp((t-b[0])/h,0,1),m=(p,q)=>(q[1]-p[1])/Math.max(.01,q[0]-p[0]),m0=m(a,c)*h,m1=m(b,d)*h,u2=u*u,u3=u2*u;return b[1]*(2*u3-3*u2+1)+m0*(u3-2*u2+u)+c[1]*(3*u2-2*u3)+m1*(u3-u2)}
  // the water at this height: on the face below the lip, in front of whatever overhangs, and back onto the roof above it
  function seat(x,y){const top=Wave.pos(x,.985);if(y>=top[1])return lerp(top[2],Wave.pos(x,2)[2],sstep(0,.40,y-top[1]));let a=-.30,b=.985;for(let i=0;i<11;i++){const m=(a+b)/2;if(Wave.pos(x,m)[1]<y)a=m;else b=m}let z=Wave.pos(x,a)[2];for(let g=a;g<.985;g+=.08)z=Math.max(z,Wave.pos(x,g)[2]);return Math.max(z,lerp(z,top[2],sstep(.5,0,top[1]-y)))}
  function follow(kind,at){const F=FLY[kind],h=V.add(st.bp,Q.rot(st.bq,[st.out[0],st.out[1],st.out[2]])),rel=h[1]-crest(h[0]);h[2]-=st.push||0;const own=!at&&st.turn&&st.turn.kind==='bt'&&st.turn.c===F.c&&!F.from?clamp(st.turn.t,F.a-.10,F.aMax):0;let a=at||own||F.a;if(!at&&!own&&!F.from)while(a<F.aMax&&high(F.path,a)<rel-.05)a+=.0167;if(!at&&st.turn&&st.turn.kind==='top')while(a<F.aMax+.12&&sample(F.c,a).phi>st.phi+6)a+=.0167;
    const o={t:a};st.mode='fly';st.turn=null;st.fly={kind,F,T:F.b-a,path:1,ds:F.shut||F.ground?st.gap:0,u:0,a,o,x:h[0],vx:clamp((st.hv||[-3])[0],-9,1),y0:F.from?0:null,w:F.from?6.5:9,c0:h,hv:(st.hv||[0,0,0]).slice(),q0:st.bq.slice(),w0:(st.bw||[0,0,0]).slice(),s0:h[0]-st.curl,dy:at||F.dk?rel-high(F.path,a):0};
    st.com=h.slice();const b=track(0);st.fly.d0=V.sub(h,b);st.fly.b0=b;setSrc(clipSrc(F.c,o),at?8:13);if(at)return;st.name=F.name;st.nameT=st.t;st.air=0;st.armed=null;ev.push({k:'launch',kind,S:st.S,f:st.f})}
  // where the film puts his hips right now. The board leans against the water as a whole: whichever part would go in first is the part that touches.
  const TOUCH=[[.80,.02],[.40,-.02],[0,-.03],[-.40,-.02],[-.80,0]].flatMap(([x,y])=>[[x,y,-.17],[x,y,.17]]);
  function track(dt){const f=st.fly,F=f.F,P=sample(F.c,f.o.t).pose,h=[P[0],P[1],P[2]],r=high(F.path,f.o.t)+(f.dy||0)*Math.exp(-(F.dk||2.2)*f.u);let y,z=-9;if(f.y0!==null)y=r;else{const c=crest(f.x);y=c+r;if(F.low){const e=F.path[F.path.length-2][1]+.4,k=clamp((c-F.low-.4)/-e,.45,1.35);if(r<-.4)y=c-.4+(r+.4)*k}}
    for(const q of TOUCH){const o=Q.rot(st.bq,V.sub(q,h)),yi=y+o[1],tp=Wave.pos(f.x+o[0],.985);if(yi<tp[1]-.02)z=Math.max(z,seat(f.x+o[0],yi)+.02-o[2])}
    if(y<Wave.pos(f.x,.985)[1])z=Math.max(z,seat(f.x,y)+.12);
    // all of it above the lip: over the roof
    {const w=Q.rot(st.bq,V.sub(F.pin,h)),zr=seat(f.x+w[0],y+w[1])-w[2];z=z<-8?zr:Math.max(z,zr-.5);if(F.front!==undefined)z=Math.max(z,F.front)}
    if(f.z===undefined||!dt){f.z=z;f.vz=0}else{f.vz+=((z-f.z)*300-34*f.vz)*dt;f.z+=f.vz*dt}return[f.x,y,f.z]}
  function flyPath(dt,inp){if(st.fly.F.next&&st.fly.o.t>=st.fly.F.b-.001){const k=st.fly.kind,n=st.fly.F.next;follow(n[0],n[1]);st.fly.root=k}
    const f=st.fly,F=f.F;f.u+=dt;f.o.t=Math.min(f.a+f.u,F.b);{const g=high(F.sk,f.o.t)+f.ds+(f.s0-high(F.sk,f.a)-f.ds)*Math.exp(-(F.sr||4)*f.u);f.gv=F.foam&&f.goal!==undefined&&f.u>dt*1.5?clamp((g-f.goal)/dt,-6,6):0;f.goal=g}f.vx=damp(f.vx,-5.8,5,dt);f.x+=f.vx*dt;
    const qc=Rig.q4(sample(F.c,f.o.t).pose,3),z=sstep(0,.17,f.u),pr=Q.mul(Q.fromVec(V.mul(f.w0,f.u*Math.exp(-14*f.u))),f.q0),o=st.bq;st.bq=Q.slerp(pr,qc,z);st.bw=V.mul(Q.toVec(Q.mul(st.bq,Q.conj(o))),1/dt).map(v=>clamp(v,-14,14));
    const b=track(dt);if(!f.dv)f.dv=[0,1,2].map(i=>clamp(f.hv[i]-(b[i]-f.b0[i])/dt,-5,5)+f.w*f.d0[i]);const e=Math.exp(-f.w*f.u);st.com=[0,1,2].map(i=>b[i]+(f.d0[i]+f.dv[i]*f.u)*e);pushOut(dt,true);st.com[2]+=st.push;st.x=st.com[0];st.air+=dt;
    if(F.thud&&!f.hit&&f.o.t>=F.thud){f.hit=1;ev.push({k:'thud',kind:f.kind})}
    const cut=f.o.t>=F.free&&inp&&(inp.phi!==null&&(inp.phi>20||inp.phi<-28)||F.ground&&inp.pump);if(f.o.t<F.b&&!cut)return;if(F.next)return;
    // back on the face: pick up the ride from wherever the film left him
    const P=sample(F.c,f.o.t).pose,bc=V.sub(st.com,Q.rot(st.bq,[P[0],P[1],P[2]])),n=nearest(bc);let p=sample(F.c,f.o.t).phi;while(p>90)p-=360;while(p<-270)p+=360;st.mode='ride';st.x=bc[0];st.f=clamp(n.f,.02,.97);st.phi=p;st.S=clamp(Math.hypot(f.vx,st.vel[1])*.95,4.6,8.4);st.kap=.6;st.L=0;st.landing=1;st.crV=0;st.pphi=p;st.landed=st.t;st.fly=null;ev.push({k:'land',kind:f.kind,air:f.T,soft:1});if(st.overIt){st.overIt=0;shut()}if(F.home&&f.o.t>=F.end-.02){startTurn('recover',{c:F.home[0],a:F.home[1],p:F.home[2]},1,-12,{fromStart:true,w:11});return}if(f.o.t>=F.end-.02&&p>-40){if(F.keep)st.fMem=clamp(st.f,.22,.68);standNow(7);return}
    const R=startTurn('recover',{c:F.c,a:f.o.t,p:F.end,then:p<-75?REC:null},1,-12,{fromStart:true,w:14});R.foam=p<-75}

  function fly(dt,inp){
    if(st.fly.path)return flyPath(dt,inp);
    const F=st.fly;F.u+=dt;
    if(F.over){const k=F.kind;F.u-=dt;ev.push({k:'land',kind:k,air:F.T});st.landed=st.t;follow(F.F.then[0],F.F.then[1]);st.fly.root=k;return flyPath(dt,inp)} // down, and the same film goes on
    if(F.u>=F.T&&F.F.then)F.over=1;
    if(F.u>=F.T&&!F.over){ // touch down
      st.mode='ride';st.x=F.x1;st.f=F.f1;const p=sample(F.F.c,F.F.b).phi;const A=F.F.air;st.phi=A?A.head:p;st.S=A?clamp(st.S*.8+1.5,6.6,8.4):6.6;st.kap=.4;st.L=0;st.landing=1;st.crV=0;st.pphi=st.phi;
      const land={kind:F.kind,air:F.T};st.landed=st.t;
      if(A){const L=DOWN[F.kind],T=startTurn('slide',{c:L.c,a:L.a,b:L.b},-1,-14,{fromStart:true,w:14,r:L.r});T.L=L;T.sl=dt}else{const o=OUTS[F.kind],T=startTurn('out',o,-1,-14,{fromStart:true,w:14});T.free=o.free;st.pump=0}
      ev.push({k:'land',...land});st.fly=null;return}
    const u=clamp(F.u/F.T,0,1);let v=u;if(F.F.air)v=u<.5?.5*Math.pow(2*u,.92):1-.5*Math.pow(2*(1-u),.92);F.o.t=lerp(F.a0,F.F.b,v)-F.gap*Math.exp(-F.u/.085)*(1-sstep(.5,1,u));
    const P=sample(F.F.c,F.o.t).pose,qc=Rig.q4(P,3);{const z=sstep(0,.17,F.u),k=F.u*Math.exp(-14*F.u),pr=Q.mul(Q.fromVec(V.mul(F.w0,k)),F.q0),o=st.bq;st.bq=Q.slerp(pr,qc,z);if(F.bqL){const y=sstep(.80,1,u)*.70;if(y>0)st.bq=Q.slerp(st.bq,F.bqL,y)}st.bw=V.mul(Q.toVec(Q.mul(st.bq,Q.conj(o))),1/dt).map(v=>clamp(v,-14,14))}
    const g=F.u*Math.exp(-9*F.u),d=F.dv,com=[F.c0[0]+F.v0[0]*F.u+d[0]*g,F.c0[1]+F.v0[1]*F.u-GR*F.u*F.u/2+d[1]*g,F.c0[2]+F.v0[2]*F.u+d[2]*g];st.com=com;st.x=com[0];st.air+=dt;

  }
  // sliding out: the board's heading is the filmed one, but he travels with the wave, not where the nose points
  function out(dt,inp){const T=st.turn,s=st.x-st.curl,r=1.12;T.r=r;T.t+=dt*r;const p=sample(T.c,Math.min(T.t,T.b)).phi,dp=p-T.pc;T.pc=p;let e=((p-st.phi+540)%360+360)%360-180;st.phi+=dp+e*(1-Math.exp(-9*dt));if(st.phi<-270)st.phi+=360;
    const k=clamp((T.t-T.a)/(T.free-T.a),0,1),vx=-st.curlV-clamp((s+lerp(1.9,2.8,k))*1.5,-3.2,3.6),fT=lerp(.13,.24,sstep(.6,1,k)),vw=clamp((fT-st.f)*3.4,-2.6,2.0)*wPerF(st.x)*.45;st.vx=damp(st.vx||-6,vx,5,dt);st.x+=st.vx*dt;st.f+=vw*dt/wPerF(st.x)*2.2;st.vw=vw;
    st.S=damp(st.S,6.4,2,dt);st.kap=1;st.pphi=st.phi;st.omega=damp(st.omega||0,Math.max(Math.abs(dp)/dt*DEG*.55,2.4*sstep(.03,.12,k)*(1-sstep(.42,.75,k))),10,dt);standing(dt);
    const w=inp.phi;if(T.t>=T.free&&w!==null&&w>20)return bottom(w);if(T.t>=T.b||T.t>=T.free+.10&&w!==null&&w<-28){st.phi=Math.min(st.phi,-14);endTurn()}}
  // touchdown. Out of a reverse he lands with the nose at the wave, sinks to nothing over the board, and lets it slide round to face down the line; off a straight one he drops into it and rides on.
  // a b r hold: the stretch of film for the landing itself, cut to: when it hands over to the ride-out and to which film, T: how long until he is his own man again
  const DOWN={air:{c:'air2',a:55.43,b:55.70,r:.80,hold:.142,cut:.235,to:['wrap',4.84],w:8.5,r2:1.05,end:5.42,T:.66},
    slobR:{c:'slob2',a:86.68,b:86.9,r:.7,hold:.05,cut:.06,to:['blast',80.12],w:9,r2:.92,end:80.70,T:.74,film:true}, // the only backwards ride-out filmed the same day, spinning the same way
  };
  function slide(dt,inp){const T=st.turn,L=T.L;T.sl+=dt;const u=clamp(T.sl/L.T,0,1);if(T.c===L.c&&T.sl>L.cut){T.c=L.to[0];T.t=L.to[1];T.pc=null;T.r=L.r2;setSrc(clipSrc(T.c,T),L.w);T.t+=dt*L.r2}else T.t=T.c===L.c?L.a+Math.min(T.sl*L.r,L.hold):Math.min(L.end,T.t+dt*L.r2);
    if(L.film){const w=sstep(0,.20,T.sl); // he is still turning when he touches down, and it carries straight on into the ride-out
      if(T.c===L.c)st.phi-=130*w*dt;else{const p=sample(T.c,T.t).phi+360;st.phi+=(T.pc===null?-130*dt:p-T.pc)*w+(p-st.phi)*(1-Math.exp(-7*w*dt));T.pc=p}}else st.phi=lerp(FLY[st.lastAir||'air'].air.head,-14,sstep(.10,1,u));
    st.omega=3*(1-u);st.S=damp(st.S,6.8,3,dt);st.x-=6.9*dt;st.vx=st.vx0=-6.9;{const f=st.f;st.f=damp(f,.22,3,dt);st.vw=(st.f-f)*wPerF(st.x)/dt}const w=inp.phi;if(u>.82&&w!==null&&w>20&&Math.abs(st.phi)<40)return bottom(w);if(u>=1){if(!L.film)st.phi=-14;endTurn()}}

  // ---- handovers. When a new stretch of footage takes over, the board keeps the turn and speed it had and eases onto the new line.
  function carryQ(q,dt){const o=st.bq;if(!o){st.bq=q;st.bw=[0,0,0];return}
    if(st.hand){st.hand=0;const pr=Q.mul(Q.fromVec(V.mul(st.bw,dt)),o);st.bO=Q.toVec(Q.mul(pr,Q.conj(q)));st.bOv=st.bw.slice();st.bOt=0;st.bOq=q;st.bOw=st.landing?10:st.turn&&st.turn.kind==='recover'?8.5:st.turn&&st.turn.kind==='bt'?17:13}
    else if(st.bOq){const w=V.mul(Q.toVec(Q.mul(q,Q.conj(st.bOq))),1/dt);st.bOv=jinv(st.bO,V.sub(st.bOv,Q.rot(Q.fromVec(st.bO),w)),-1).map(v=>clamp(v,-18,18));st.bOq=null}
    let r=q;if(st.bO){const w=st.bOw,e=Math.exp(-w*st.bOt),d=[0,1,2].map(i=>(st.bO[i]+(st.bOv[i]+w*st.bO[i])*st.bOt)*e);r=Q.mul(Q.fromVec(d),q);st.bOt+=dt;if(e<.0003)st.bO=null}
    st.bq=Q.norm(r);st.bw=V.mul(Q.toVec(Q.mul(st.bq,Q.conj(o))),1/dt).map(v=>clamp(v,-14,14))}
  // fold a carry that is already running down into where it is and how fast it moves right now, so more can be added without a jolt
  function rebase(){const w=st.offW,D=Rig.D;if(!st.off){st.off=new Float64Array(D);st.offV=new Float64Array(D);st.offT=0;st.offW=13;return}
    const T=st.offT,e=Math.exp(-w*T),o=new Float64Array(D),v=new Float64Array(D);for(let i=0;i<D;i++){const c=st.offV[i]+w*st.off[i];o[i]=(st.off[i]+c*T)*e;v[i]=(c-w*(st.off[i]+c*T))*e}st.off=o;st.offV=v;st.offT=0}
  function carryP(t,n,dt){const o=st.bp;if(!o){st.bp=t;return}
    if(st.landing===1){st.landing=2;const v=st.vel;st.pO=V.sub(V.mad(o,v,dt),t);st.pOv=v.slice();st.pOt=0;st.pOp=t}
    else if(st.landing===2){st.landing=0;const vt=V.mul(V.sub(t,st.pOp),1/dt),r=V.sub(st.pOv,vt),d=V.dot(r,n),keep=Math.max(d,-1.8),ex=V.add(V.mul(n,d-keep),V.mul(V.sub(r,V.mul(n,d)),.45));st.pOv=V.sub(r,ex);
      rebase();const b=Q.rot(Q.conj(st.bq),ex);st.kick=[0,0,0];for(let i=0;i<3;i++){const k=clamp(b[i],-4.2,4.2);st.offV[i]+=k;st.off[i]+=k*dt;st.kick[i]=k*dt}}
    if(st.pO){const w=13,e=Math.exp(-w*st.pOt);st.bp=V.add(t,[0,1,2].map(i=>(st.pO[i]+(st.pOv[i]+w*st.pO[i])*st.pOt)*e));st.pOt+=dt;if(e<.0003)st.pO=null}else st.bp=t}

  // the highest point at x that is still a face and not the underside of the lip
  function ceiling(x){let f=.985;for(;f>.48;f-=.045)if(Wave.frame(x,f).n[1]>-.28)break;return f}
  function faceFrame(x,f){const r=Wave.frame(x,f);if(r.up[2]>-.10){r.up=V.norm([r.up[0],r.up[1],-.10]);r.ahead=V.norm(V.sub(r.ahead,V.mul(r.up,V.dot(r.ahead,r.up))));r.n=V.norm(V.cross(r.up,r.ahead))}return r}
  // stay outside the lip: when his body would cut through the part that hangs over, the whole of him moves out toward the beach a little
  function pushOut(dt,on){let want=0;const J=st.rig&&st.rig.J;if(J&&on&&st.x-st.curl>-6.4)for(const q of[J.hips,J.J2,J.NK,J.HD,J.LK,J.RK]){const tp=Wave.pos(q[0],.985);if(q[1]<tp[1]+.12&&q[1]>1.5)want=Math.max(want,seat(q[0],Math.min(q[1],tp[1]-.01))+.15-(q[2]-(st.push||0)))}
    const w=want>(st.push||0)?15:6;st.push=st.push||0;st.pushV=(st.pushV||0)+((clamp(want,0,.75)*sstep(-6.4,-4.2,st.x-st.curl)-st.push)*w*w-2*w*(st.pushV||0))*dt;st.push=Math.max(0,st.push+st.pushV*dt)}
  // the board coming unstuck for a moment: how far off the water, while his knees are up
  const hopUp=T=>{const h=(PUMP[T.c]||{}).hop;if(!h||T.t<h[0]||T.t>h[1])return 0;return h[2]*Math.pow(Math.sin(Math.PI*(T.t-h[0])/(h[1]-h[0])),.8)};
  // ---- put the board and body together for this instant
  function compose(dt){
    const P0=st.src.get();let P=P0;
    if(st.off){st.offT+=dt;const w=st.offW,e=Math.exp(-w*st.offT),d=new Float64Array(Rig.D);for(let i=0;i<d.length;i++)d[i]=(st.off[i]+(st.offV[i]+w*st.off[i])*st.offT)*e;P=Rig.apply(P0,d);if(e<.0003)st.off=null}
    else P=Float64Array.from(P0);
    const prev=st.out;
    if(st.mode==='ride'){
      const fr=faceFrame(st.x,st.f),Lf=wPerF(st.x),ph=st.phi*DEG,c=Math.cos(ph),s=Math.sin(ph),up=fr.up,al=fr.ahead,n=fr.n;let F=V.norm(V.add(V.mul(al,c),V.mul(up,s)));
      const h=.62,fn=clamp(st.f+s*h/Lf,-3,.99),ft=clamp(st.f-s*h/Lf,-3,.99),pn=Wave.pos(st.x-c*h,fn),pt=Wave.pos(st.x+c*h,ft),ch=V.norm(V.sub(pn,pt));F=V.norm(V.lerp(F,ch,.65));{const g=s>0?1:-1,z=lerp(.35,-.05*Math.abs(s),sstep(0,.5,Math.abs(s))),u=F[2]*g;F=V.norm([F[0],F[1],.5*(u+z-Math.sqrt((u-z)*(u-z)+.014*sstep(0,.18,Math.abs(s))))*g])}
      const T=st.turn;st.wTurn=T?1:0;let N=n;
      st.setW=damp(st.setW,st.src.k==='load'&&!T?1-sstep(.20,.56,st.f):0,9,dt); // he sets the inside rail before the board starts to come round
      const lean=(st.trimLean||0)*.38+st.setW*.55,side=V.norm(V.cross(F,n));let Nt=V.norm(V.add(V.mul(V.cross(side,F),Math.cos(lean)),V.mul(side,Math.sin(lean))));
      if(st.wTurn>.01){const c0=T?sample(T.c,Math.min(T.t,T.b)):st.lastClip;if(c0){st.lastClip=c0;let sd=V.cross(F,[0,.6428,.7660]);const sn=V.norm(V.cross(F,n)),w0=sstep(.22,.60,V.dot(sd,sn));sd=V.norm(V.lerp(sn,V.norm(sd),w0));const u0=V.cross(sd,F),r=c0.roll*DEG;let Nc=V.add(V.mul(u0,Math.cos(r)),V.mul(sd,Math.sin(r)));
          // where the captured board and ours point the same way, lean toward its exact attitude, nose lift included
          let qc=Rig.q4(c0.pose,3);if(T&&T.way)qc=Q.mul(Q.axis(N50,clamp(c0.phi-st.phi,-70,70)*DEG),qc);const Fc=Q.rot(qc,[1,0,0]),foam=T&&T.kind!=='slide'?T.c==='launch'?sstep(54.96,55.12,T.t):T.c==='wrap'?sstep(3.82,4.0,T.t)*(1-sstep(4.62,4.90,T.t)):T.own&&T.seg.foam?.9*sstep(2.10,2.24,T.t)*(1-sstep(2.92,3.12,T.t)):T.kind==='out'?.92*(1-sstep(T.free-.2,T.free+.1,T.t)):0:0,match=lerp(T&&T.kind==='top'?.93*sstep(.10,.60,V.dot(Fc,F)):sstep(.55,.93,V.dot(Fc,F))*(T&&T.kind==='bt'?.94:.62),.96,foam)*st.wTurn*(T&&T.kind==='slide'?0:1);pm=T&&(T.kind==='pump'||T.kind==='drop'),mF=pm?.92*sstep(.35,.85,V.dot(Fc,F)):match,mN=pm?.75*sstep(.35,.85,V.dot(Fc,F)):match;st.foamT=foam;F=V.norm(V.lerp(F,Fc,mF));Nc=V.norm(V.lerp(Nc,Q.rot(qc,[0,1,0]),mN));if(pm){const d=V.dot(F,n),c=softIn(d,-.07,.30,.05);F=V.norm(V.mad(F,n,c-d))}if(T&&T.kind==='top'){const d=V.dot(F,n),lo=-.10,hi=lerp(.10,.62,sstep(.42,.78,st.f)),c=softIn(d,lo,hi,.05);F=V.norm(V.mad(F,n,c-d))}N=V.norm(V.lerp(Nt,Nc,st.wTurn*(T&&T.kind==='slide'?.25:1)))}}else N=Nt;
      if(st.tubeW>.01&&!T){const qc=Rig.q4(sample('tube',tubeT()).pose,3),w=st.tubeW*.88;F=V.norm(V.lerp(F,Q.rot(qc,[1,0,0]),w));N=V.norm(V.lerp(N,Q.rot(qc,[0,1,0]),w))}
      {const lo=st.edge=damp(st.edge??.10,T&&T.kind==='top'?-.03:.10,12,dt);N=V.norm([N[0],lo+.5*(N[1]-lo+Math.sqrt((N[1]-lo)*(N[1]-lo)+.004)),N[2]])}N=V.norm(V.sub(N,V.mul(F,V.dot(N,F))));const q=Q.fromAxes(F,N,V.cross(F,N));carryQ(q,dt);
      const liftTo=T?(st.foamT||0)*(T.kind==='out'?.45:.62)*Math.abs(Math.max(T.kind==='out'?-.7:0,V.dot(F,n)))+(T.kind==='top'?.44*Math.abs(V.dot(F,n)):T.kind==='pump'||T.kind==='drop'?.62*Math.max(0,V.dot(F,n)-.03)+.30*Math.max(0,-V.dot(F,n))+hopUp(T):0):0;st.foamV=(st.foamV||0)+((liftTo-(st.foamL||0))*400-40*(st.foamV||0))*dt;const up_=st.foamL=(st.foamL||0)+st.foamV*dt;pushOut(dt,!st.inTube&&st.tubeW<.05);
      const nO=st.nO=V.norm(st.nO?[0,1,2].map(i=>damp(st.nO[i],n[i],st.hollow>.05?11:60,dt)):n.slice());const tgt=V.mad(V.mad(fr.p,n,.055),nO,up_);tgt[2]+=st.push;carryP(tgt,n,dt);if(st.kick){for(let i=0;i<3;i++)P[i]+=st.kick[i];st.kick=null}
    }else{const off=Q.rot(st.bq,[P[0],P[1],P[2]]);st.bp=V.sub(st.com,off)}
    st.modeWas=st.mode;
    // legs as springs: the hips lag the board, so bumps, compressions and landings read in the knees
    const v=st.lastP?V.mul(V.sub(st.bp,st.lastP),1/dt):[0,0,0],acc=st.lastV?V.mul(V.sub(v,st.lastV),1/dt):[0,0,0];st.lastP=st.bp.slice();st.lastV=v;st.vel=v;
    const nrm=Q.rot(st.bq,[0,1,0]),an=clamp(V.dot(acc,nrm),-30,30);if(st.mode==='ride'){st.crV+=(-an*.10-st.crouch*150-st.crV*15)*dt;st.crouch=clamp(st.crouch+st.crV*dt,-.17,.07)}else{st.crouch=damp(st.crouch,0,8,dt);st.crV=0}
    st.give=damp(st.give??1,st.turn&&(st.turn.kind==='pump'||st.turn.kind==='drop')?.22:1,7,dt);const Pc=Float64Array.from(P);Pc[1]=soft(Pc[1]+st.crouch*st.give,.28);
    // small life in trim: hands feel for the water, weight shifts
    {const q=st.life=damp(st.life??1,st.src.k==='trim'||st.src.k==='load'||st.turn&&st.turn.held>.05&&st.turn.kind==='drop'?1:0,9,dt),t=st.t;if(q>.002){Pc[0]+=q*(.018*Math.sin(t*1.7)+.03*(st.trimLean||0));Pc[2]+=q*(.012*Math.sin(t*2.3+1)+.05*(st.trimLean||0))}}
    if(st.mode==='ride')balance(Pc,P0,dt);else if(st.bal){for(let i=0;i<3;i++){st.balV[i]+=(-st.bal[i]*324-36*st.balV[i])*dt;st.bal[i]+=st.balV[i]*dt}lean(Pc)}
    st.prev=prev;st.pdt=dt;st.out=P;eyes(Pc,dt);
    const R=Rig.solve(st.bp,st.bq,Pc);if(st.lastHip)st.hv=V.mul(V.sub(R.J.hips,st.lastHip),1/dt);st.lastHip=R.J.hips.slice();hands(R,dt);st.rig=R;st.pose=Pc;
    let oL=.5,oR=.5;const T=st.turn;if(T&&T.kind==='top'){oL=.85;oR=.9}if(st.mode==='fly'){oL=.95;oR=.8}st.oL=damp(st.oL??.5,oL,6,dt);st.oR=damp(st.oR??.5,oR,6,dt);
    palms(R,dt);st.vol={heel:Pc[37],openL:lerp(st.oL,.14,st.grab.L),openR:lerp(st.oR,.14,st.grab.R),palmL:st.pm.L.slice(),palmR:st.pm.R.slice()};Rig.volume(R.J,R.F,st.vol)}
  // ---- his eyes. In a turn the filmed head is right and is left alone. Standing there he looks down the line; and when a section stands up ahead his face goes to it, whatever his body is busy with, before anything else about him changes
  function eyes(P,dt){const T=st.turn,k=T?T.kind:'',s=st.eye||0,g=st.gz||(st.gz={w:0,d:[-1,0,0]}),ride=st.mode==='ride',up=ride&&!T&&(st.src.k==='trim'||st.src.k==='load')?st.src.k==='trim'?.86:.5:ride&&k==='pump'?.70*s:ride&&(k==='drop'||k==='level')?.45*s:0;
    g.w=damp(g.w,up,up>g.w?5:7,dt);if(g.w<.008||!st.rig)return;const H=st.rig.J.HD,t=st.t;let d=V.norm([-1,-.02+.05*noise1(t*.37+9),.10+.09*noise1(t*.29)]);
    if(s>.02){let n=null;for(const c of st.chunks||[]){const a=st.x-c.x;if(a>2.2&&a<15&&(!n||a<n))n=a}const x=H[0]-(n||8),q=V.sub([x,crest(x)-.12,Wave.pos(x,.985)[2]],H);d=V.norm(V.lerp(d,V.norm(q),s))}
    g.d=V.norm([0,1,2].map(i=>damp(g.d[i],d[i],5.5,dt)));
    const qc=Q.mul(Q.mul(Q.mul(st.bq,Rig.q4(P,7)),Rig.q4(P,11)),Rig.q4(P,15)),iq=Q.conj(qc),c=Q.rot(iq,g.d),yaw=clamp(Math.atan2(-c[2],c[0]),-1.2,1.2),pit=clamp(Math.asin(clamp(c[1],-1,1)),-.55,.80),X=[Math.cos(pit)*Math.cos(yaw),Math.sin(pit),-Math.cos(pit)*Math.sin(yaw)],y0=V.norm(V.lerp([0,1,0],Q.rot(iq,[0,1,0]),.55)),Y=V.norm(V.mad(y0,X,-V.dot(X,y0)));
    Rig.setQ(P,19,Q.slerp(Rig.q4(P,19),Q.fromAxes(X,Y,V.cross(X,Y)),g.w))}
  // which way each palm faces: the water it is dragging in, the rail it is holding, otherwise down; fingers close round the rail
  function palms(R,dt){st.pm=st.pm||{L:[0,-1,0],R:[0,-1,0]};st.grab=st.grab||{L:0,R:0};const iq=Q.conj(st.bq);for(const s of['L','R']){const W=R.J[s+'W'],tip=V.mad(W,V.norm(V.sub(W,R.J[s+'E'])),.09),t=st.touch&&st.touch.find(q=>q.s===s);let g=[0,-1,0];if(t)g=V.norm(V.lerp(g,V.mul(t.n,-1),clamp(t.w,0,1)));
    const l=Q.rot(iq,V.sub(tip,st.bp)),zr=.235*Math.sqrt(Math.max(.1,1-Math.pow(Math.min(1,Math.abs(l[0])/.92),2.4))),k=1-sstep(.07,.21,Math.hypot(l[0]-clamp(l[0],-.85,.8),l[1]-.01,l[2]-clamp(l[2],-zr,zr)));if(k>0)g=V.norm(V.lerp(g,Q.rot(st.bq,V.norm(V.sub([l[0],-.012,clamp(l[2],-zr*.5,zr*.5)],l))),k));
    st.grab[s]=damp(st.grab[s],k,14,dt);const c=st.pm[s];for(let i=0;i<3;i++)c[i]=damp(c[i],g[i],14,dt)}}
  // the front hand that is planted in the footage gets planted in this wave, wherever its surface happens to be
  function nearest(p){let b=1e9,bf=0,x=p[0];for(let g=-.42;g<.985;g+=.075){const q=Wave.pos(x,g),d=V.dist(q,p);if(d<b){b=d;bf=g}}for(const h of[.035,.017,.008,.004])for(const g of[bf-h,bf+h]){const c=clamp(g,-.42,.985),q=Wave.pos(x,c),d=V.dist(q,p);if(d<b){b=d;bf=c}}const e=Wave.frame(x,bf);return{p:e.p,n:e.n,f:bf,d:V.dot(V.sub(p,e.p),e.n)}}
  function hands(R,dt){st.grip=st.grip||{L:0,R:0};const g=st.mode==='fly'&&st.fly.F.grab||[];for(const s of['L','R']){const q=g.find(v=>v[0]===s),t=q&&st.fly.o.t;st.grip[s]=damp(st.grip[s],q?sstep(q[1]-.05,q[1]+.05,t)*(1-sstep(q[2]-.04,q[2]+.05,t)):0,22,dt);if(st.grip[s]<.02)continue;
      const W=R.J[s+'W'],tip=V.mad(W,V.norm(V.sub(W,R.J[s+'E'])),.085),l=Q.rot(Q.conj(st.bq),V.sub(tip,st.bp)),x=clamp(l[0],-.55,.62),z=.225*Math.sqrt(1-Math.pow(Math.abs(x)/.92,2.4)),to=V.add(st.bp,Q.rot(st.bq,[x,.015,z]));Rig.armIK(R.J,R.F,s,V.add(W,V.sub(to,tip)),st.grip[s])}
    let wL=0,wR=0;const T=st.turn,win=(t,w)=>w?Array.isArray(w[0])?Math.max(...w.map(q=>win(t,q))):sstep(w[0]-.06,w[0]+.08,t)*(1-sstep(w[1]-.08,w[1]+.06,t)):0;
    if(st.mode==='ride'&&T){if(T.kind==='top'||T.kind==='out')wL=win(T.t,T.seg.plant);if(T.kind==='bt'){wR=.75*win(T.t,{carve:[.74,1.10],snap:[6.80,7.14],layback:[2.55,2.86],greenA:[.1,.22],blast:[78.68,78.98],slob2:[84.92,85.24],dA:[20.74,21.10],dB:[118.70,119.12],dC:[25.18,25.54],sE:[3.10,3.42],n5:[4.28,4.74],n6:[.36,.60],n1:[14.02,14.28],n3:[32.78,33.12],n2:[2.02,2.28],n7:[4.22,4.56]}[T.c])}}else if(st.mode==='fly'){wL=win(st.fly.o.t,st.fly.F.plant)*.8;wR=win(st.fly.o.t,st.fly.F.plantR)*.8}else if(st.src.k==='tube'&&st.tb)wR=st.tb.ph==='out'?1-sstep(15.15,15.3,st.tb.t):sstep(12.7,13.0,st.tb.t); // the inside hand drags in the wall to stall; the other one balances
    st.plantL=damp(st.plantL,wL,16,dt);st.plantR=damp(st.plantR,wR,16,dt);st.touch=[];st.elb=st.elb||{L:null,R:null}; // a hand far under the surface is let go of bit by bit, never all at once
    for(const[s,w]of[['L',st.plantL],['R',st.plantR]]){if(w<.02){st.elb[s]=null;continue}const W=R.J[s+'W'],E=R.J[s+'E'],tip=V.mad(W,V.norm(V.sub(W,E)),.10),q=nearest(tip),far=st.src.k==='tube'?.80:.42,mid=st.src.k==='tube'?.55:.22;if(q.d<far&&q.d>-.55){const goal=V.mad(V.add(W,V.sub(q.p,tip)),q.n,.0);const deep=sstep(-.55,-.28,q.d);Rig.armIK(R.J,R.F,s,goal,w*(1-sstep(mid,far,q.d))*deep,st.elb,dt);st.touch.push({s,p:q.p,n:q.n,w:w*(1-sstep(mid*.7,far,q.d))*deep})}else st.elb[s]=null}
  }
  // ---- the wave is never one speed. Read off the long point ride: the curl runs, nearly stops, and runs again every five or six seconds. He pumps and drops through the quick parts and keeps every big turn for the slow ones.
  // v: how fast it peels (m/s). line: how soon the wall ahead drops away (1 as drawn, less and it stands up a long way ahead of him, more and the shoulder is close). tall: its height
  const PART={slow:{v:4.9,line:1.75,tall:.93},mid:{v:6.75,line:1,tall:1},fast:{v:9.9,line:.40,tall:1.07}},WARN=1.5;
  function parts(dt){const T=st.turn,s=st.x-st.curl,R=Math.random,busy=st.mode!=='ride'||T&&(T.kind==='top'||T.kind==='slide'||T.kind==='out'||T.kind==='recover'&&st.phi<-34);
    if(!st.part){st.part='mid';st.partT=7+2.2*R();st.partNext='fast'}
    // fair warning: the wall ahead stands up and its lip feathers before any of it goes, and it will not go while he is in the middle of a turn or in the air
    const warn=st.partNext==='fast'&&st.partT<WARN;if(warn&&!st.warned&&st.part!=='fast'){st.warned=1;st.secGo=0;st.hitIn=0;st.freeT=0;st.warnT=0;ev.push({k:'section'})}if(warn){st.warnT+=dt;st.freeT=busy?0:st.freeT+dt}
    if(!(warn&&st.partT<.35&&(busy||st.freeT<.75||st.curl-st.x<1.2&&!st.caught)&&st.warnT<4))st.partT-=dt;if(T&&(T.kind==='pump'||T.kind==='drop')&&(st.part==='fast'||warn))st.secGo=(st.secGo||0)+dt;
    if(st.partT<=0){const was=st.part;st.part=st.partNext;st.warned=0;
      if(st.part==='fast'){st.partT=3.1+1.2*R();st.partNext=R()<.24&&!st.twice?'mid':'slow';st.twice=st.partNext==='mid'}
      else if(st.part==='slow'){st.partT=3.8+2.2*R();st.partNext=R()<.72?'mid':'fast'}
      else{st.partT=was==='fast'?1.9+.7*R():3.2+3.2*R();st.partNext='fast'}
      if(was==='fast'){const ok=!!st.overIt||!st.hitIn&&s<-1.2;st.overIt=0;ev.push({k:'over',ok});if(ok&&st.secGo>.7)ev.push({k:'made'})}}
    const P=PART[st.part],N=warn?PART.fast:P,W=Wave.st;st.peel=damp(st.peel??6.75,P.v,st.part==='fast'?3.4:1.9,dt);st.quick=damp(st.quick||0,st.part==='fast'?1:0,3,dt);st.fat=damp(st.fat||0,st.part==='slow'?1:0,2.2,dt);
    st.feather=damp(st.feather||0,warn||st.part==='fast'&&st.partT>.7?1:0,2.4,dt);W.line=damp(W.line,lerp(N.line,Math.min(N.line,1.15),st.run||0),warn||st.part==='fast'?2.2:1.5,dt);W.tall=damp(W.tall,N.tall,1.7,dt);
    // a running section never folds in one even line. In the clips a metre or two of lip throws here, then there, with clear wall in between, and the curl comes through and joins them up
    {const C=st.chunks||(st.chunks=[]),on=warn||st.part==='fast'&&st.partT>.6;if(!on)st.ckX=null;else{if(st.ckX===null||st.ckX===undefined||st.ckX>st.curl-1)st.ckX=st.curl-(3+3*R());while(st.ckX>st.curl-25){C.push({x:st.ckX,w:.34+.70*R(),h:.9+1.35*R(),lead:3.8+10.5*R(),t:-1,seed:R(),L:0});st.ckX-=2.3+4.6*R()*R()+.8*R()}}
      for(let i=C.length;i--;){const c=C[i],L=st.curl-c.x;if(c.t<0){if(!on||L<.6)C.splice(i,1);else if(L<c.lead*(st.part==='fast'?1.12:.95)&&(st.freeT>.25||st.part==='fast')&&(c.x<st.x-2.3||c.x>st.x+.7))c.t=0}else{c.t+=dt;c.L=c.h*(1-Math.exp(-Math.pow(c.t/.36,1.35)));c.a=1-.85*sstep(1.5,2.8,c.t);if(L<-2.5||c.t>3)C.splice(i,1)}}}
    st.eye=damp(st.eye||0,warn||st.part==='fast'&&st.partT>.5?1:0,warn?6:2.4,dt); // he has seen it
    // caught by it: the foam has him. Pump or turn out of it, or the wave goes on without him
    const over=T&&T.kind==='pump'&&T.c==='hi'&&s<1.8;if(st.mode==='ride'&&s>(st.part==='fast'||st.caught?.9:2.6)&&!over){ // coming back into the edge of it at the end of a cutback is no trouble; being run down by it is
      st.inFoam=(st.inFoam||0)+dt;if(st.inFoam>.30&&!st.caught){st.caught=1;st.hitIn=1;if(st.part==='fast')st.partT=Math.min(st.partT,1.1);ev.push({k:'caught'})}}else if(s<-.3){if(st.caught)ev.push({k:'free'});st.caught=0;st.inFoam=0}
    if((s>12||st.inFoam>6.5)&&!st.lost){st.lost=1;ev.push({k:'lost'})}}
  // ---- one tick
  function step(dt,inp){st.pure=!!inp.pure;if(st.mode!=='ride'||st.turn&&(st.turn.kind==='slide'||st.turn.kind==='out'))st.vx0=null;st.t+=dt;st.dt=dt;st.holdT=inp.phi!==null&&inp.phi<-28?(st.holdT||0)+dt:0;
    // the peel: quicker and slower sections, with a hollow one now and then
    const s0=st.x-st.curl,loose=st.mode==='ride'&&!st.turn&&inp.phi===null&&!inp.pump;{const was=st.inTube?1:0;st.inTube=st.mode==='ride'&&(!st.turn||st.turn.kind==='recover')&&st.hollow>.42-.06*was&&s0>-.75-.45*was&&s0<3.8+.4*was&&st.f>-.12-.10*was} // with some slack, so he is never in and out of it from one moment to the next
    
    st.drive=st.inTube&&!loose?(st.drive||0)+dt:0;const wait=st.hollow>.30&&st.hollowT>-.2&&(loose||st.inTube&&st.drive<.12&&!(st.turn&&(st.turn.c==='wrap'||st.turn.foam)))&&s0>-9;
    if(!inp.pure&&st.sections)parts(dt);st.run=damp(st.run||0,st.mode==='ride'&&st.turn&&st.turn.kind==='pump'?1:0,1.6,dt);const Q1=st.quick||0,F1=st.fat||0,vq=(st.peel??6.75)+.45*noise1(st.t*.11+3)+.30*noise1(st.t*.31),lead=st.curl-st.x;st.curlV=wait?clamp(-(st.vx||-7)+clamp((lead+1.55+1.55*Math.pow(Math.sin(Math.min(st.tube,60)*.72),2))*1.5,-3.6,4.6),2,11):clamp(vq+clamp((lead-lerp(6.2,5.4,Math.max(Q1,F1)))*(st.inTube?.75:.46-.16*Q1+.14*F1*st.run),lerp(lerp(-5.2,st.turn&&(st.turn.kind==='pump'||st.turn.kind==='drop')?-1.5:-.5,Q1),-4.2,F1),lerp(lerp(3.2,.8,Q1),lerp(.7,3.4,st.run),F1)),.7,10.6);{const T=st.turn,w=st.mode==='ride'&&T&&T.kind==='bt'&&!inp.pure&&st.hollow<.1&&!st.inTube&&T.target>52?sstep(.50,.05,T.btm??st.f)*sstep(-52,0,st.phi):0;const air=st.mode==='ride'&&T&&T.kind==='bt'&&st.hollow<.1&&(st.ask&&st.ask.air||st.armed&&(FLY[st.armed]||{}).air);st.near=damp(st.near||0,air?1:w,air||w>(st.near||0)?9:3,dt);if(st.near>.01)st.curlV=lerp(st.curlV,clamp(vq+(lead-(air?2.2:3.1))*1.2,3.5,air?10.5:9.6),st.near);
      if(st.mode==='fly'&&st.fly&&st.fly.F.air&&st.hollow<.1){const f=st.fly,v=-(st.vel?st.vel[0]:-5);st.curlV=damp(st.wasV??st.curlV,clamp(v+(f.F.air.sk+(f.ds||0)-(st.x-st.curl))*2.6,2.5,11),7,dt)}st.wasV=st.curlV}if(st.mode==='fly'&&st.fly.path)st.curlV=clamp(-st.fly.vx+(st.fly.gv||0)+((st.fly.goal??-1)-(st.fly.x-st.curl))*4.5,1.5,12);else if(st.armed==='float')st.curlV=clamp(vq+(lead-1.7)*1.5,4,11);else if(st.armed&&FLY[st.armed].path)st.curlV=clamp(vq+(lead-2.4)*1.3,3.5,10.5);st.curl-=st.curlV*dt;Wave.st.curl=st.curl;
    st.hollowT-=dt;if(st.hollowT<-13)st.hollowT=!st.barrels||st.mode==='fly'||st.armed&&FLY[st.armed].path?-13:7.6; // no barrel for now: nothing sets st.barrels
    if(inp.hollow!==undefined)st.hollowT=inp.hollow?4:-5;st.hollow=damp(st.hollow,st.hollowT>0?1:0,1.1,dt);Wave.st.hollow=st.hollow<.004?0:st.hollow;
    // Space and Shift wait for the lip; Space from trim with nothing held is the slide on the open face
    if(inp.send&&(inp.kind==='slide'||!inp.kind&&inp.phi===null&&!inp.pump)&&st.mode==='ride'&&(st.turn?st.turn.kind==='pump':st.src.k==='trim')&&st.phi>-34&&st.f>.30&&st.S>4.4&&st.x-st.curl<-1&&calm()){st.armed=null;if(st.turn)endPump();launch('slide')}
    else if(inp.kind&&inp.send){if(inp.kind!=='slide'){st.armT=1.7;st.armed=inp.kind;if(st.mode==='ride'&&!st.turn)st.pump=1}}
    else if(inp.send&&!inp.kind&&inp.pump&&st.turn&&st.turn.kind==='pump'&&can('float')&&st.S>5){endPump();st.armed='float';st.armT=1.7;bottom(74)} // left held and Space: up and over the top of the section
    else if(inp.send||inp.air){st.ask={air:!!inp.air,phi:inp.phi,pump:!!inp.pump,life:1.7};st.plan=null;if(st.mode==='ride'&&!st.turn)st.pump=1}
    if(buried()&&st.mode==='ride'){st.ask=null;st.plan=null;st.armed=null}
    if(st.ask&&(inp.phi!==null||inp.pump)){st.ask.phi=inp.phi;st.ask.pump=!!inp.pump}
    st.up=damp(st.up,(st.hv||[0,0,0])[1],30,dt);if(st.mode==='ride'&&st.turn&&st.turn.kind==='bt'){st.app=approach();st.appT=st.t}
    if(inp.pump&&st.mode==='ride'&&!st.turn)st.pump=Math.max(st.pump,.9);
    if(st.hollow>.4&&st.x-st.curl>-4)st.armed=st.ask=st.plan=null;
    if(st.plan){const T=st.turn;if(st.mode!=='ride'||!T||T.kind!=='bt')st.plan=null;else if(below()>FROM[st.plan]||st.f>.86||T.hold>.12)hit(st.plan)}
    answer(dt);
    if(st.armed&&st.mode==='ride'){const T=st.turn;st.armT-=dt;
      const Fp=FLY[st.armed];if(T&&T.kind==='bt'&&Fp&&Fp.path&&!T.seg.then){if(st.phi>Math.min(52,T.pe-10)&&below()>high(Fp.path,Fp.a)-.12){st.lastFly=st.armed;launch(st.armed)}}
      if(st.mode==='ride'&&st.armed)if(T&&T.kind==='bt'){st.armT=Math.max(st.armT,.25);const end=T.t>=T.b-.035,lipped=st.f>Math.min(.90,(st.cap??.985)-.02);if(end)T.wait=(T.wait||0)+dt;if(lipped)T.lipT=(T.lipT||0)+dt;if(st.phi>Math.min(30,T.pe-8)&&(lipped||end&&(st.f>.84||T.wait>.24&&st.f>.56))||T.lipT>.10&&st.phi>4){st.lastFly=st.armed;launch(st.armed)}}else if(st.armT<=0||T&&T.dir<0)st.armed=null}
    if(st.inTube&&!st.turn&&!st.tb&&loose&&s0>-.45&&st.src.k!=='tube'&&st.t-st.outAt>1.4){st.tb={t:12.55,r:.9,ph:'in'};setSrc(tubeSrc(),9)}else if(st.mode!=='ride'||st.turn)st.tb=null;tube(dt);st.tube=st.inTube&&s0>-.35?st.tube+dt:0;
    if(st.mode==='ride'){const k0=st.turn&&st.turn.kind;if(k0==='slide')slide(dt,inp);else if(k0==='out')out(dt,inp);else ride(dt,inp);if(st.mode==='fly')fly(dt,inp)}else fly(dt,inp);
    st.dist+=dt*st.S;compose(dt)}
  // ---- autopilot: surfs it the way he does on the long point ride. Pump through whatever is running, up to the high line, drop, pump high again, drop, and spend all of it on one turn where the wave waits for him
  const br={wait:0,plan:null,n:0,last:'',used:{},c:0,ran:0};
  function brain(dt){const s=st.x-st.curl,T=st.turn,o={phi:null,send:false,auto:true},R=Math.random,runs=st.part==='fast'||!!st.warned,at=T&&T.kind==='drop'?T.t>T.b-.05:st.f<.09;br.wait-=dt;
    if(st.mode==='fly'){br.plan=null;br.wait=0;return o}
    // now and then he sees one coming, stops pumping, lets the board run at it and goes straight at the part that is throwing
    if(!st.warned)br.seen=0;else if(!br.seen&&st.part!=='fast'&&s<-2.4&&(!T||T.kind==='pump')&&st.f>.34&&st.phi>-60&&!(br.plan&&br.plan.p>=.5)){br.seen=1;if(R()<.55&&br.c-(br.hits??-9)>2){const k=['n3','n2','n1'].sort((a,b)=>(br.used[a]||0)-(br.used[b]||0))[0];br.plan={k,p:-1,t:0,on:0,sw:0,lt:0,pre:0,hold:9,at:.84};br.used[k]=++br.c;br.hits=br.c;br.last=k;br.ran=0;br.n++}}
    if(!br.plan){if(br.wait>0||(T&&T.kind!=='pump'&&T.kind!=='drop'&&(T.kind!=='recover'||T.t<1.86))||st.phi<-66)return o;
      let opts;if(runs||s>-1.4)opts=['run'];else opts=['n5','n7','n4','n6','n2','carve','snap','layback','wrap','air','fan','vee','clock','drop','blow','ring','float','hack','gouge','slide','blast','slobR','carve','fan'].filter(v=>v!==br.last&&(v!=='slide'||(T?T.kind==='pump':st.src.k==='trim')&&st.f>.36&&st.phi>-30)&&(v!=='wrap'||s<-4.2)&&(v!=='gouge'||s<-4.6&&st.f>.42)&&(!FLY[v]||!FLY[v].air||br.n>1)&&(!FLY[v]||can(v)));
      if(opts.length>3)opts=opts.sort((a,b)=>(br.used[a]||0)-(br.used[b]||0)).slice(0,Math.ceil(opts.length*.45));const k=opts[(R()*opts.length)|0],flat=k==='wrap'||k==='gouge'||k==='slide';
      br.plan={k,p:0,t:0,on:0,sw:0,leg:st.f>.60&&st.S>8?'d':'l',lt:0,pre:k==='run'||flat?0:br.ran?1:R()<.26?0:R()<.55?1:2,need:.55+.75*R(),hold:st.fat>.3?[.5,.8,9][(R()*3)|0]:[.08,.26,.5,9][(R()*4)|0],at:R()<.2?.48:.84};br.used[k]=++br.c;br.ran=k==='run'?1:0;if(k!=='run')br.last=k,br.n++;if(k==='slide'){o.send=true;o.kind=k}}
    const p=br.plan;p.t+=dt;const done=w=>{br.plan=null;br.wait=w};
    if(p.k==='slide'){done(.15);return o}
    if(p.p===-1){if(p.t>.50+.2*(br.c%2)){p.p=0;p.t=0}return o} // standing there with his eyes on it
    if(p.k==='run'){ // keep up with it. From high up, a drop and straight back up again is worth more than another pump
      if(p.sw===0&&T&&T.kind==='pump'&&st.f>.60&&st.t-T.t0>1.05+.5*(br.c%3)&&(st.partT>1.5||!runs))p.sw=1;if(p.sw===1){o.phi=-90;if(at)p.sw=2;return o}o.pump=true;if(!runs&&s<-2.4&&p.t>.5)done(0);return o}
    if(p.pre>0){p.lt+=dt;if(p.leg==='l'){o.pump=true;if(p.lt>p.need&&st.f>(p.lt>1.9?.40:.58)&&(!runs||p.lt>1.2)||p.lt>3){p.leg='d';p.lt=0}return o}
      o.phi=-90;if(at||p.lt>1.9){p.pre--;p.lt=0;if(st.part==='fast'&&st.partT>.6)p.pre=1;p.leg='l';if(!p.pre){p.p=.5;p.t=0}else return o}else return o}
    if((p.k==='wrap'||p.k==='gouge')&&st.f>.40&&p.p===0&&p.t<.02){p.p=1;if(p.k==='gouge')st.nextTop='gouge'}if(p.k==='hack'&&p.t<.02&&!st.dropWas)st.nextBT=BT[5];if((p.k==='n5'||p.k==='n6')&&p.p===0&&p.t<.02&&!st.dropWas)st.nextBT=BT[p.k==='n5'?23:24];const deep=p.k==='wrap'||p.k==='gouge'||p.k==='hack'||p.k==='fan'||p.k==='n5'||p.k==='n6'; // open-face cutback straight from trim
    if(p.p===0){ // get to the bottom first
      if(!(at||st.f<.10)&&!(T&&T.kind==='recover')&&p.t<1.5){o.phi=-90;return o}p.p=.5}
    if(p.p===.5){o.phi=p.k==='wrap'?52:p.k==='hack'?46:76;if(T&&T.kind==='bt'){if(p.k==='hack'&&st.f>.58&&st.phi>30){p.p=1;st.nextTop='hack'}else if(FLY[p.k]){if(!st.armed){o.send=true;o.kind=p.k}return o}else if(st.f>(p.k==='carve'?p.at:p.k==='n5'||p.k==='n6'?.64:.84)){p.p=1;if(p.k==='fan'||p.k==='n5'||p.k==='n6')st.nextTop=p.k}}else if(T&&T.dir<0)p.p=1;if(p.t>2.6)done(.1);return o}
    if(p.p===1){const top=T&&T.kind==='top';if(top)p.on+=dt;if(p.on&&!top||p.t>5||!deep&&p.on>p.hold){done(0);return o}o.phi=deep?-182:-92;return o} // lean on it for as long as this one is meant to last, then let go
    return o}
  const events=()=>{const e=ev;ev=[];return e};
  // everything needed to draw (or re-throw the spray of) this instant later
  const snap=()=>({t:st.t,mode:st.mode,x:st.x,f:st.f,phi:st.phi,S:st.S,omega:st.omega||0,curl:st.curl,curlV:st.curlV,hollow:Wave.st.hollow,line:Wave.st.line,tall:Wave.st.tall,feather:st.feather||0,vel:st.vel,bp:st.bp,bq:st.bq,trimLean:st.trimLean||0,tb:st.tb&&{t:st.tb.t},turn:st.turn&&{dir:st.turn.dir,w:st.turn.w,kind:st.turn.kind,t0c:st.turn.t0c,big:st.turn.big,drive:st.turn.drive,key:st.turn.key,c:st.turn.c,t:st.turn.t,run:st.turn.run},fly:st.fly&&st.mode==='fly'?{kind:st.fly.kind,u:st.fly.u,T:st.fly.T,c:st.fly.F.c,F:st.fly.F,path:st.fly.path,o:{t:st.fly.o.t}}:null,touch:st.touch,rig:st.rig,vol:st.vol});
  return{init,reset,step,st,events,snap,launch,_:{wayOut:(...a)=>wayOut(...a),startTurn:(...a)=>startTurn(...a),round:(...a)=>round(...a)},pumpAt,dropAt,PUMP,DROP,sample,findT,FLY,TOP,BT,LEAD,NEED,nearest,brain,crest,used};
})();
