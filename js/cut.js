// The cutting room: the replay on the screen, the strip it is trimmed on, and the clips that were kept.
const Cut=(()=>{
  const $=id=>document.getElementById(id),cv=$('c'),calm=matchMedia('(prefers-reduced-motion: reduce)').matches,wide=()=>innerWidth>820;
  // where it can be seen from. beach is the camera it was ridden with; the others stay on him
  const VIEW={beach:{orbit:0,pitch:1.9,zoom:1},close:{orbit:0,pitch:3,zoom:1.9},front:{orbit:-54,pitch:7,zoom:1.6},above:{orbit:-12,pitch:29,zoom:1.4}};
  const PAD=18,LEAST=.5;
  let r=null,clip=null,ui=false,t=0,now=0,cur=null,a=0,b=1,on=false,speed=1,w0=0,w1=1,g0=0,g1=1,drag=null,dirty=true,stale=true,quiet=0,rest=0,pre=false,view='beach',path=null,tag=null,pick=null,list=[],live=null,busy=false,env={},pickOne=()=>{},named=null;
  const G=Game.opts,F0=()=>Replay.first(r),F1=()=>Replay.end(r);

  // ---- the ride, played back
  function run(to,step){while(to-now>1e-4){const p=now;now=Math.min(to,now+step);const s=cur=Replay.at(r,now),W=Wave.st;W.curl=s.curl;W.line=s.line;W.tall=s.tall;W.hollow=s.hollow;Fx.setFlow(s.flow);Fx.step(now-p,s,true)}}
  // where the spray starts, with the track he had left by then already on the water
  function from(q){Fx.reset();now=Math.max(F0(),q-2.3);while(q-now>1e-4){const p=now;now=Math.min(q,now+1/60);Fx.track(now-p,Replay.line(r,now),true)}}
  // the water at a moment comes from what he did before it. While the strip is being dragged a short run-up is enough; the whole of it follows as soon as it is let go
  function soak(to,full=true){pre=false;from(Math.max(F0(),to-(full?Replay.PRE:.7)));cur=null;run(to,full?1/60:1/30);if(!cur)cur=Replay.at(r,to);now=to;stale=!full;quiet=0;dirty=true}
  function mid(q){const[i,u]=Replay.find(r,q),k=i*3,m=Math.min(r.n-1,i+1)*3;return[0,1,2].map(j=>path[k+j]+(path[m+j]-path[k+j])*u)}
  function draw(res){const c=Game.cam,k=cur.cam,yaw=G.orbit*DEG,e=sstep(0,1,Math.max((G.zoom-1)/.45,Math.abs(G.orbit)/22,Math.abs(G.pitch-1.9)/12)),p=mid(now);
    c.x=lerp(k[0],p[0],e);c.y=lerp(k[1],p[1],e);c.z=lerp(k[2],p[2],e);c.zoom=lerp(k[3],1,e);
    // beside the score or the list he is moved over, so he rides in the part of the picture that is clear
    if(env.side&&wide()){const w=Math.max(G.span,5.3*cv.clientHeight/cv.clientWidth)*cv.clientWidth/cv.clientHeight/G.zoom,s=lerp(1.75,Math.min(.30,280/cv.clientWidth)*w,e);c.x-=s*Math.cos(yaw);c.z+=s*Math.sin(yaw)}
    Game.draw(res,cur,{time:cur.g,flow:cur.flow})}
  function frame(dt,res){if(!r||busy)return;
    if(drag){edge(dt)}else if(on){
      // at the end it holds for a moment, and in that moment the water for the start is made, a little at a time, so it comes round without a hitch
      if(rest>0){rest-=dt;if(!pre){from(Math.max(F0(),a-Replay.PRE));pre=true}const at=performance.now();while(a-now>1e-4&&performance.now()-at<6)run(Math.min(a,now+1/30),1/60);if(rest<=0){if(a-now>1e-4)rest=1e-4;else{t=now=a;cur=Replay.at(r,a);rest=0;pre=stale=false;dirty=true}}return}
      {const p=t;t=Math.min(b,t+dt*speed);if(t<a||p>b+.01){t=a;soak(t)}else{if(stale)soak(p);run(t,1/80);dirty=true;for(const c of r.cues)if(c.t>p&&c.t<=t)Sound[c.f](c.k*(speed<1?.8:1));if(t>=b-1e-4)rest=.45}}
      Sound.follow(cur,speed)}
    if(!on||drag){if(Math.abs(t-now)>1e-4){if(!stale&&t>now&&t-now<.25||stale&&t>now&&t-now<.12){run(t,1/60);dirty=true}else soak(t,false)}else if(stale&&(quiet+=dt)>.14)soak(t)}
    if(dirty&&!pre){draw(res);dirty=false}
    if(ui){const k=calm||drag?1:1-Math.exp(-13*dt);w0+=(g0-w0)*k;w1+=(g1-w1)*k;strip()}}
  function play(v){on=v;rest=0;if(pre)stale=true;pre=false;if(v&&(t>=b-.02||t<a)){t=a;soak(t)}$('rGo').textContent=v?'Pause':'Play';Sound.quiet(!v)}
  function to(q,stop=true){t=clamp(q,F0(),F1());if(stop&&on)play(false)}

  // ---- the strip: how high he is on the wave, from left to right as time goes, with the major turns in orange and the part that is kept in the frame
  const X=(q,w)=>PAD+(q-w0)/(w1-w0)*(w-2*PAD),T=(x,w)=>w0+(x-PAD)/(w-2*PAD)*(w1-w0),secs=v=>v.toFixed(1)+' s';
  function strip(){const c=$('tlc'),d=Math.min(devicePixelRatio||1,2),w=c.clientWidth,h=c.clientHeight;if(!w)return;if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}
    const x=c.getContext('2d');x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,w,h);const xa=X(a,w),xb=X(b,w),l=clamp(xa,0,w),m=clamp(xb,0,w);x.fillStyle='#181918';x.fillRect(PAD,0,w-2*PAD,h);x.fillStyle='#2a2b29';x.fillRect(l,0,m-l,h);
    x.fillStyle='#55564f';const gap=w1-w0>30?10:w1-w0>12?5:1;for(let q=Math.ceil(w0/gap)*gap;q<w1;q+=gap){x.fillRect(X(q,w)-.5,h-5,1,5)}
    const D=r.D,W=r.W,y0=r.at.bp+1,top=h<56?6:22,sy=(h-top-9)/4.4,i0=Replay.find(r,w0)[0],i1=Math.min(r.n-1,Replay.find(r,w1)[0]+1),st=Math.max(1,Math.floor((i1-i0)/w*1.2));x.lineCap=x.lineJoin='round';x.lineWidth=2.2;
    let px=0,py=0,had=false,col='';const pen=(k,al)=>{const q=k+al;if(q!==col){if(col)x.stroke();x.strokeStyle=k;x.globalAlpha=al;x.beginPath();x.moveTo(px,py);col=q}};
    for(let i=i0;i<=i1;i+=st){const q=D[i*W],nx=X(q,w),ny=h-8-D[i*W+y0]*sy;if(!had){px=nx;py=ny;had=true;continue}pen(tag[i]===2?'#ff5a2b':'#f5f2ea',q>=a&&q<=b?1:.32);x.lineTo(nx,ny);px=nx;py=ny}if(col)x.stroke();x.globalAlpha=1;
    if(h>=56){x.font='500 13px Archivo,Arial,sans-serif';let end=-9;for(const v of r.moves){if(!v.major||v.t1<w0||v.t0>w1)continue;const tw=x.measureText(v.name).width,cx=clamp(X((v.t0+v.t1)/2,w)-tw/2,PAD+4,w-PAD-tw-4);if(cx<end+10||tw>1.7*(X(v.t1,w)-X(v.t0,w))+30||cx<xa+4&&cx+tw>xa-20||cx<xb+20&&cx+tw>xb-4)continue;end=cx+tw;x.fillStyle=v.t1>a&&v.t0<b?'#f5f2ea':'#7d7d75';x.fillText(v.name,cx,15)}}
    x.fillStyle='#f5f2ea';x.fillRect(l,0,m-l,2);x.fillRect(l,h-2,m-l,2);
    const A=$('tA'),B=$('tB'),P=$('tP');A.style.transform='translateX('+xa.toFixed(1)+'px)';B.style.transform='translateX('+xb.toFixed(1)+'px)';A.style.visibility=xa<PAD-3?'hidden':'';B.style.visibility=xb>w-PAD+3?'hidden':'';P.style.transform='translateX('+clamp(X(t,w),PAD,w-PAD).toFixed(1)+'px)';
    const lab=[[A,F0(),b-LEAST,a],[B,a+LEAST,F1(),b],[$('tP'),F0(),F1(),t]];for(const[e,lo,hi,v]of lab){const s=v.toFixed(2);if(e.dataset.v!==s){e.dataset.v=s;e.setAttribute('aria-valuemin',lo.toFixed(2));e.setAttribute('aria-valuemax',hi.toFixed(2));e.setAttribute('aria-valuenow',s);e.setAttribute('aria-valuetext',secs(v-F0()))}}
    const s=secs(b-a)+(speed<1?', '+(speed===.5?'½×':'¼×'):'');if($('rT').textContent!==s)$('rT').textContent=s}
  const fit=()=>{const p=clamp((b-a)*.35,.8,4);g0=Math.max(F0(),a-p);g1=Math.min(F1(),b+p)};
  function cut(p,q,fresh=true){a=clamp(p,F0(),F1()-LEAST);b=clamp(q,a+LEAST,F1());fit();if(fresh){t=a;soak(t)}}
  function chips(k){pick=k;document.querySelectorAll('#moments button').forEach((e,i)=>{e.setAttribute('aria-pressed',i===k);if(i===k&&ui)e.scrollIntoView({block:'nearest',inline:'center'})})}
  // near the end of the strip it slides on, so a cut can be taken further than what is in view
  let dx=0;function edge(dt){const w=$('tl').clientWidth,s=(g1-g0)*1.1*dt;if(dx<PAD+16&&g0>F0()){const k=Math.min(s,g0-F0());g0-=k;g1-=k}else if(dx>w-PAD-16&&g1<F1()){const k=Math.min(s,F1()-g1);g0+=k;g1+=k}w0=g0;w1=g1;pull()}
  function pull(){const w=$('tl').clientWidth,q=T(clamp(dx-(drag==='a'?-8:drag==='b'?8:0),0,w),w);if(drag==='a'){a=clamp(q,F0(),b-LEAST);t=a}else if(drag==='b'){b=clamp(q,a+LEAST,F1());t=b}else t=clamp(q,F0(),F1());if(drag!=='t')edited()}
  function edited(){if(pick!==null)chips(null);label()}
  {const tl=$('tl');let was=false;const at=e=>{dx=e.clientX-tl.getBoundingClientRect().left};
    tl.addEventListener('pointerdown',e=>{if(!r||e.button>0)return;at(e);const w=tl.clientWidth,A=Math.abs(dx-X(a,w)+8),B=Math.abs(dx-X(b,w)-8);drag=e.target===$('tA')||A<18&&A<=B?'a':e.target===$('tB')||B<18?'b':'t';was=on;if(drag==='a')$('tA').focus({preventScroll:true});else if(drag==='b')$('tB').focus({preventScroll:true});tl.setPointerCapture(e.pointerId);e.preventDefault();Sound.quiet(true);pull()});
    tl.addEventListener('pointermove',e=>{if(drag){at(e);pull()}});
    for(const n of['pointerup','pointercancel'])tl.addEventListener(n,()=>{if(!drag)return;const d=drag;drag=null;if(d!=='t'){fit();if(was)t=a}on=false;play(was)});
    for(const[id,k]of[['tA','a'],['tB','b']])$(id).addEventListener('keydown',e=>{const s={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1}[e.code];if(!s)return;e.preventDefault();e.stopPropagation();const d=s*(e.shiftKey?.5:.05);if(k==='a')a=clamp(a+d,F0(),b-LEAST);else b=clamp(b+d,a+LEAST,F1());to(k==='a'?a:b);fit();edited()})}

  // ---- looking at it
  function see(k){view=k;Object.assign(G,VIEW[k]);marks();label();dirty=true}
  function marks(){document.querySelectorAll('#rViews button').forEach(e=>e.setAttribute('aria-pressed',e.dataset.v===view));document.querySelectorAll('#rSpeeds button').forEach(e=>e.setAttribute('aria-pressed',+e.dataset.v===speed))}
  const orb=new Map();
  function down(id,x,y){orb.set(id,[x,y])}
  function move(id,x,y){const o=orb.get(id);if(!o)return;if(orb.size===2){const q=[...orb.values()].find(v=>v!==o),d0=Math.hypot(o[0]-q[0],o[1]-q[1]),d1=Math.hypot(x-q[0],y-q[1]);if(d0>4)zoom(d1/d0)}else{G.orbit=clamp(G.orbit-(x-o[0])*.30,-78,78);G.pitch=clamp(G.pitch+(y-o[1])*.20,-1,48)}orb.set(id,[x,y]);if(view){view='';marks();label()}dirty=true}
  const lift=id=>orb.delete(id),zoom=k=>{G.zoom=clamp(G.zoom*k,.8,3.2);if(view){view='';marks();label()}dirty=true};
  function pace(v){speed=v;marks();label();if(!on)play(true)}

  // ---- what there is to look at
  const inside=(m,p,q)=>Math.min(m.t1,q)-Math.max(m.t0,p)>.5*(m.t1-m.t0),majors=()=>r.moves.filter(m=>m.major&&inside(m,a,b));
  function best(){const M=r.moves.filter(m=>m.major&&m.t0>F0()+.3),p=r.live?Judge.peak():null;return p&&p.a>F0()?{name:'Best part',a:p.a-1.6,b:p.b+.8,n:p.n}:M.length?{name:M[0].name,a:M[0].t0-1.6,b:M[0].t1+.8}:null}
  function moments(){const L=[],B=!clip&&best(),M=r.moves.filter(m=>m.major);if(clip)L.push({name:'The clip',a:clip.a,b:clip.b});if(env.last)L.push({name:'Just now',a:F1()-9,b:F1()});if(B&&B.name==='Best part')L.push(B);const K=!clip&&Judge.longest();if(K&&K.n>2&&K.a>F0()&&(!B||K.a<B.a+1||K.b>B.b-.5))L.push({name:K.n+' linked',a:K.a-1.6,b:K.b+.8});L.push({name:clip?'All of it':'Whole wave',a:F0(),b:F1()});for(const m of M)if(m.t0>F0()&&m.t1<=F1()+.01)L.push({name:m.name,a:m.t0-1.6,b:m.t1+.8,m});
    $('moments').replaceChildren(...L.map((m,i)=>{const e=document.createElement('button');e.textContent=m.name;e.addEventListener('click',()=>{chips(i);named=m.m||null;cut(m.a,m.b);play(true);label()});return e}));return L}
  // o: {src, clip, ui, side, back}
  function open(o){env=o;ui=!!o.ui;if(!live)live={W:{...Wave.st},cam:{...Game.cam},opts:{...G}};clip=o.clip||null;r=clip?Replay.unpack(clip):Replay.live;if(!clip)r={D:Replay.live.D,n:Replay.live.n,W:Replay.live.W,at:Replay.live.at,kinds:Replay.live.kinds,flys:Replay.live.flys,cues:Replay.live.cues,bits:Replay.live.bits,moves:Judge.r.moves.slice(),live:1};
    if(r.n<10){r=null;return false}
    // the middle of him, smoothed, for the cameras that stay on him
    const n=r.n,W=r.W,D=r.D,p=r.at.bp,h=r.at.hips,K=20,raw=new Float32Array(n*3);path=new Float32Array(n*3);for(let i=0;i<n;i++)for(let j=0;j<3;j++)raw[i*3+j]=.45*D[i*W+p+j]+.55*D[i*W+h+j]+(j===1?.14:0);
    for(let i=0;i<n;i++){let s=0,x=0,y=0,z=0;for(let j=-K;j<=K;j+=2){const q=clamp(i+j,0,n-1)*3,k=1+Math.cos(Math.PI*j/(K+2));s+=k;x+=raw[q]*k;y+=raw[q+1]*k;z+=raw[q+2]*k}path[i*3]=x/s;path[i*3+1]=y/s;path[i*3+2]=z/s}
    tag=new Uint8Array(n);for(const m of r.moves){if(!(m.t1>m.t0))continue;const i0=Replay.find(r,m.t0)[0],i1=Replay.find(r,m.t1)[0];for(let i=i0;i<=i1;i++)tag[i]=Math.max(tag[i],m.major?2:1)}
    speed=1;drag=null;busy=false;named=null;orb.clear();Object.assign(G,{rise:0,lead:-.95});
    if(clip){speed=clip.speed||1;view=clip.view&&clip.view.name||'';Object.assign(G,VIEW.beach,clip.view&&{orbit:clip.view.orbit,pitch:clip.view.pitch,zoom:clip.view.zoom});a=clip.a;b=clip.b}else{view='beach';Object.assign(G,VIEW.beach);const m=!o.last&&best()||{a:F1()-9,b:F1()};a=clamp(m.a,F0(),F1()-LEAST);b=clamp(m.b,a+LEAST,F1())}
    fit();w0=g0;w1=g1;t=a;soak(t);if(ui){const L=moments(),i=clip?0:L.findIndex(m=>Math.abs(m.a-a)<.02&&Math.abs(m.b-b)<.02);chips(i<0?null:i);const B=!clip&&!o.last&&best();if(i<0&&B)chips(Math.max(0,L.findIndex(m=>Math.abs(m.a-B.a)<.02)));marks();$('rDone').hidden=!!(o.side&&wide());label()}play(true);return true}
  // back to the ride: the wave, the camera and the water as he left them
  function close(back){if(!live)return;const L=live;live=null;if(back&&Replay.live.n>2){r=Replay.live;soak(F1())}else Fx.reset();Object.assign(Wave.st,L.W);Object.assign(Game.cam,L.cam);Object.assign(G,L.opts);r=null;clip=null;cur=null;ui=false}

  // ---- keeping it
  let note=0;
  function label(){const e=$('rSave');if(!ui)return;clearTimeout(note);const same=clip&&Math.abs(clip.a-a)<.004&&Math.abs(clip.b-b)<.004&&(clip.speed||1)===speed&&clip.view&&Math.abs(clip.view.orbit-G.orbit)<.01&&Math.abs(clip.view.pitch-G.pitch)<.01&&Math.abs(clip.view.zoom-G.zoom)<.001;e.textContent=clip?same?'Saved':'Save changes':'Save clip';e.disabled=!!same}
  const title=()=>{const M=majors();if(named&&M.includes(named)&&M.length<3)return named.name;if(!M.length)return'Clip';if(M.length===1)return M[0].name;const n=M.filter(m=>m.held).length;return n>1&&M.every((m,i)=>!i||m.link>=M[i-1].link)&&M[0].link>0?n+' linked':M.length+' turns'};
  // the picture on the list: him in the middle of the best turn in it
  function still(){const M=majors().sort((p,q)=>q.v-p.v),q=M.length?lerp(M[0].t0,M[0].t1,.5):(a+b)/2;soak(clamp(q,a,b));Render.fix([384,216]);const s=env.side;env.side=false;let u='';try{draw(1);u=cv.toDataURL('image/jpeg',.8)}catch(e){}env.side=s;Render.fix(null);soak(t);return u}
  async function keep(){if(!r||busy)return;const v={name:view,orbit:G.orbit,pitch:G.pitch,zoom:G.zoom},e=$('rSave');let c;if(clip){c=Object.assign(clip,{a,b,speed,view:v,thumb:still()})}else c=Replay.pack(r,a,b,{id:'c'+Date.now().toString(36)+(Math.random()*1e4|0).toString(36),made:Date.now(),name:title(),speed,view:v,thumb:still(),score:Judge.total()});
    draw(App.res);const ok=await Replay.Store.put(c);if(clip){label();shelf(c.id)}else{e.textContent='Saved to Clips';e.disabled=true;note=setTimeout(()=>{label()},1600)}if(!ok)env.say&&env.say('This browser is not letting the page keep clips, so it lasts until you close the page')}

  // ---- the clips page
  const when=ms=>{const d=new Date(ms),n=new Date();return d.toDateString()===n.toDateString()?d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}):d.toLocaleDateString([],{month:'short',day:'numeric'})};
  const btn=(text,f,cls)=>{const e=document.createElement('button');e.textContent=text;if(cls)e.className=cls;e.addEventListener('click',f);return e};
  async function shelf(focus){list=await Replay.Store.all();const kept=Replay.Store.kept;$('clipsNote').textContent=!list.length?'Nothing saved yet. Ride a wave, watch the replay, trim the part you like and save it.':kept?'Kept in this browser, on this device.':'This browser is not letting the page keep them, so they last until you close it.';
    $('clipList').replaceChildren(...list.map(c=>{const li=document.createElement('li');li.dataset.id=c.id;li.classList.toggle('on',!!clip&&clip.id===c.id);const see_=btn('',()=>pickOne(c),'see');see_.setAttribute('aria-label','Play '+c.name);if(c.thumb){const i=new Image();i.alt='';i.src=c.thumb;see_.append(i)}
      const what=document.createElement('div');what.className='what';const n=document.createElement('b');n.textContent=c.name;const s=document.createElement('span');s.textContent=[secs(c.b-c.a)+(c.speed===.5?' at ½×':c.speed===.25?' at ¼×':''),when(c.made)].join(', ');what.append(n,s);const act=document.createElement('div');act.className='do';
      const usual=()=>act.replaceChildren(btn('Rename',()=>{const i=document.createElement('input');i.value=c.name;i.maxLength=48;i.setAttribute('aria-label','Name');let done=false;const end=async ok=>{if(done)return;done=true;if(ok&&i.value.trim())c.name=i.value.trim();what.replaceChildren(n,s);n.textContent=c.name;see_.setAttribute('aria-label','Play '+c.name);if(ok)await Replay.Store.put(c)};i.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter')end(true);else if(e.key==='Escape')end(false)});i.addEventListener('blur',()=>end(true));what.replaceChildren(i);i.focus();i.select()}),
        ...(Video.can?[btn('Video',()=>pickOne(c,true))]:[]),
        btn('Delete',()=>{const y=btn('Delete it',async()=>{await Replay.Store.del(c.id);if(clip&&clip.id===c.id)pickOne(null);shelf()}),k=btn('Keep it',()=>{usual();act.lastChild.focus()});act.replaceChildren(y,k);k.focus()}));usual();li.append(see_,what,act);return li}))}

  // ---- as a video
  async function video(){if(!r||busy)return;const was=on;play(false);const P=$('busy'),ask=(text,bs)=>new Promise(ok=>{$('busyT').textContent=text;P.querySelector('.bar').hidden=true;P.querySelectorAll('.pickone').forEach(e=>e.remove());const row=document.createElement('div');row.className='row pickone';for(const[n,v,c]of bs)row.append(btn(n,()=>{row.remove();ok(v)},c));$('busyX').hidden=true;P.append(row);P.hidden=false;row.firstChild.focus()});
    const tallNow=cv.clientHeight>cv.clientWidth,shape=await ask('Save this clip as a video',tallNow?[['Tall','tall','solid'],['Wide','wide','edge'],['Cancel','','']]:[['Wide','wide','solid'],['Tall','tall','edge'],['Cancel','','']]);if(!shape){P.hidden=true;play(was);return}
    const touch=!!document.body.dataset.touch,lite=Render.cloud<.4,L=lite?1280:1920,S=lite?720:1080,fps=touch||lite?30:60,N=Math.max(2,Math.round((b-a)/speed*fps)),keepT=t,side=env.side,was_=[Render.cloud,Fx.lite],zoom0=G.zoom;let stop=false,shown=-1;if(shape==='tall'&&G.zoom<1.3)G.zoom=1.3; // held upright there is less room to the sides, so it comes in on him
    P.querySelector('.bar').hidden=false;$('busyX').hidden=false;$('busyX').onclick=()=>{stop=true};$('busyX').focus();$('busyB').style.transform='scaleX(0)';$('busyT').textContent='Making the video';busy=true;env.side=false;cv.style.objectFit='contain';
    let blob=null,err=null;try{Render.fix(shape==='tall'?[S,L]:[L,S]);Render.cloud=.5;Fx.lite=1;soak(a);blob=await Video.make({canvas:cv,w:shape==='tall'?S:L,h:shape==='tall'?L:S,fps,frames:N,stopped:()=>stop,ride:{r,a,b,speed},draw:i=>{const q=Math.min(b,a+i*speed/fps);run(q,1/120);draw(1)},progress:v=>{const k=Math.round(v*100);if(k!==shown){shown=k;$('busyB').style.transform='scaleX('+v.toFixed(3)+')';if(k%5===0)$('busyT').textContent='Making the video, '+k+'%'}}})}catch(e){err=e;console.error(e)}
    Render.fix(null);[Render.cloud,Fx.lite]=was_;cv.style.objectFit='';env.side=side;G.zoom=zoom0;busy=false;t=keepT;soak(t);draw(App.res);
    if(blob){const name=((clip?clip.name:title())+' Mikey Surfs').replace(/[^\p{L}\p{N} ._-]+/gu,'').trim()+'.mp4';let res=await Video.save(blob,name);while(res==='again'){if(!await ask('Your video is ready, '+(blob.size/1048576).toFixed(1)+' MB',[['Save it',true,'solid'],['Close',false,'']]))break;res=await Video.save(blob,name)}if(res==='host')await ask('This app cannot save files. Open the page in a browser to save the video.',[['Close',0,'solid']]);else if(res==='failed')await ask('The video could not be saved here',[['Close',0,'solid']])}
    else if(!stop)await ask(err&&err.message==='none'?'This browser cannot make videos. Chrome, Edge or Safari can.':'The video did not work out. Try a shorter clip.',[['Close',0,'solid']]);
    P.hidden=true;play(was)}

  function key(e){const on_=document.activeElement,b_=on_&&on_.tagName==='BUTTON';if(busy||!$('busy').hidden){if(e.code==='Escape')$('busyX').click();return true}
    if(e.code==='Space'){if(b_)return false;e.preventDefault();play(!on)}else if(e.code==='ArrowRight'||e.code==='ArrowLeft'){e.preventDefault();to(t+(e.code==='ArrowRight'?1:-1)*(e.shiftKey?.5:1/30))}
    else if(e.code==='KeyI'){a=clamp(t,F0(),b-LEAST);fit();edited()}else if(e.code==='KeyO'){b=clamp(t,a+LEAST,F1());fit();edited()}else if(e.code==='KeyS'){if(!$('rSave').disabled)keep()}else return false;return true}
  function wire(f){pickOne=f;
    // after a click with the mouse the button lets go of the keyboard, so Space goes on meaning play and never saves a second time
    $('replay').addEventListener('click',e=>{if(e.detail>0&&document.activeElement&&document.activeElement.tagName==='BUTTON')document.activeElement.blur()});
    $('rGo').addEventListener('click',()=>play(!on));document.querySelectorAll('#rSpeeds button').forEach(e=>e.addEventListener('click',()=>pace(+e.dataset.v)));document.querySelectorAll('#rViews button').forEach(e=>e.addEventListener('click',()=>see(e.dataset.v)));$('rSave').addEventListener('click',keep);$('rVideo').addEventListener('click',video);$('rDone').addEventListener('click',()=>env.back&&env.back());Video.ready.then(v=>{$('rVideo').hidden=!v;if(!$('clips').hidden)shelf()})}
  return{open,close,frame,play,to,cut,key,down,move,lift,zoom,see,pace,keep,video,shelf,wire,redraw:()=>{dirty=true},get on(){return !!r},get ui(){return ui},get playing(){return on},get state(){return{t,a,b,w0,w1,speed,view,n:r&&r.n,clip:clip&&clip.id,now,stale,list}},get busy(){return busy}};
})();
