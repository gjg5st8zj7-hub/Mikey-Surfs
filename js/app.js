// Modes, controls, scoring, and the drawing of your line.
const App=(()=>{
  const $=id=>document.getElementById(id),st=Sim.st,cv=$('c'),ink=$('ink'),calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const WAVE=62; // seconds a wave lasts
  const set={look:'backlit',slow:true,sound:true,best:0};
  try{Object.assign(set,JSON.parse(localStorage.getItem('fhd')||'{}'))}catch(e){}
  if(set.judge!==4){set.judge=4;set.best=0} // waves are judged differently now, so an old best would not mean anything
  if(!Render.STOCKS[set.look])set.look='backlit';
  const save=()=>{try{localStorage.setItem('fhd',JSON.stringify(set))}catch(e){}};
  let mode='title',paused=false,ready=false,slow=1,res=1,last=0,held=false;

  // ---- controls: every device ends up as a direction on the wave face
  // 0 = down the line, 90 = straight up, -90 = straight down, -180 = back at the curl
  let flick=null;const nth={n:0,l:0,r:0,u:0,d:0,uT:0},keys=new Set(),quick=new Set(),ptr={id:null,x0:0,y0:0,x:0,y:0,touch:false};let sendQ=false,airQ=false,padSend=false,padAir=false;
  function toPhi(dx,dy){let a=Math.atan2(dy,-dx)/DEG;if(a>118)a=-180;const l=Math.abs(a)<24;return{phi:l?null:Math.min(a,84),pump:l}}
  const K={ArrowUp:'u',KeyW:'u',ArrowDown:'d',KeyS:'d',ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',KeyZ:'slow'};
  function input(){
    const o={phi:null,send:sendQ,air:airQ,pump:false};sendQ=airQ=false;const on=k=>keys.has(k)||quick.has(k)?1:0;let l=on('l'),r=on('r'),u=on('u'),d=on('d');quick.clear();
    // rolling from left to another arrow or back, the newest one counts and nothing in between. Up and left held together is a flatter line
    if(l){const n=nth;if(r&&n.r>n.l||d&&n.d>n.l||u&&n.u>n.l&&last-n.uT<160)l=0;else if(n.l>n.r||n.l>n.d)r=d=0}
    let dx=r-l,dy=u-d;
    if(!dx&&!dy&&ptr.id!==null){const w=cv.clientWidth,h=cv.clientHeight;if(ptr.touch){dx=ptr.x-ptr.x0;dy=ptr.y0-ptr.y;if(Math.hypot(dx,dy)<16)dx=dy=0;else ptr.seen=true}else{const p=Game.project(V.lerp(st.rig.J.hips,st.bp,.5));dx=ptr.x-p[0]*w;dy=p[1]*h-ptr.y;if(Math.hypot(dx,dy)<26)dx=dy=0}}
    if(navigator.getGamepads){let g=null;try{g=[...navigator.getGamepads()].find(Boolean)}catch(e){}if(g){const x=g.axes[0]||0,y=-(g.axes[1]||0);if(!dx&&!dy&&Math.hypot(x,y)>.4){dx=x;dy=y}const on=i=>!!(g.buttons[i]&&g.buttons[i].pressed),b=on(0),a=on(1)||on(2);if(b&&!padSend)o.send=true;padSend=b;if(a&&!padAir)o.air=true;padAir=a;keys[g.buttons[7]&&g.buttons[7].pressed?'add':'delete']('padslow')}}
    if(flick){if(!dx&&!dy)[dx,dy]=flick;flick=null}
    if(dx||dy)Object.assign(o,toPhi(dx,dy));return o}
  addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;const on=document.activeElement,typing=on&&/INPUT|SELECT/.test(on.tagName);
    if(mode==='replay'||mode==='clips'){if(typing)return;if(Cut.on&&Cut.ui&&Cut.key(e))return;if(e.code==='Escape'){if(mode==='replay')leave();else if(Cut.on&&innerWidth<=820)unpick()}else if(e.code==='KeyL')nextLook();else if(e.code==='KeyM')sound(!set.sound);return}
    if(mode==='study'){if(typing&&on.id!=='seek')return;if(e.code==='Space'&&on.tagName!=='BUTTON'){e.preventDefault();play(!S.on)}else if(e.code==='ArrowRight'&&!typing){e.preventDefault();step(1)}else if(e.code==='ArrowLeft'&&!typing){e.preventDefault();step(-1)}else if(e.code==='KeyL')nextLook();return}
    if(e.code==='KeyP'||e.code==='Escape'){if(mode==='surf'||mode==='watch')pause(!paused);return}
    if(e.code==='KeyL'){nextLook();return}if(e.code==='KeyM'){sound(!set.sound);return}
    if(mode!=='surf'||paused)return;const k=K[e.code];if(k){if(!e.repeat&&k!=='slow'){quick.add(k);nth[k]=++nth.n;if(k==='u')nth.uT=last}keys.add(k);e.preventDefault()}else if(e.code==='Space'){e.preventDefault();if(!e.repeat)sendQ=true}else if(e.code==='ShiftLeft'||e.code==='ShiftRight'){e.preventDefault();if(!e.repeat)airQ=true}});
  addEventListener('keyup',e=>{const k=K[e.code];if(k)keys.delete(k)});
  addEventListener('blur',()=>{keys.clear();quick.clear();flick=null;ptr.id=null});
  const cutting=()=>Cut.on&&(mode==='replay'||mode==='clips');
  const at=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
  cv.addEventListener('pointerdown',e=>{cv.focus({preventScroll:true});if(e.pointerType!=='mouse')touch();const[x,y]=at(e);
    if(mode==='study'){orb.set(e.pointerId,[x,y]);cv.setPointerCapture(e.pointerId);return}
    if(cutting()){Cut.down(e.pointerId,x,y);cv.setPointerCapture(e.pointerId);return}
    if(mode!=='surf'||paused)return;if(e.button===2||ptr.id!==null&&e.pointerId!==ptr.id){sendQ=true;return}
    Object.assign(ptr,{id:e.pointerId,x0:x,y0:y,x,y,touch:e.pointerType!=='mouse',seen:false});cv.setPointerCapture(e.pointerId)});
  cv.addEventListener('pointermove',e=>{const[x,y]=at(e);if(mode==='study'){orbit(e.pointerId,x,y);return}if(cutting()){Cut.move(e.pointerId,x,y);return}if(e.pointerId!==ptr.id)return;ptr.x=x;ptr.y=y;
    if(ptr.touch){const d=Math.hypot(x-ptr.x0,y-ptr.y0),m=64;if(d>m){ptr.x0=x-(x-ptr.x0)*m/d;ptr.y0=y-(y-ptr.y0)*m/d}}});
  for(const n of['pointerup','pointercancel'])cv.addEventListener(n,e=>{orb.delete(e.pointerId);Cut.lift(e.pointerId);if(e.pointerId!==ptr.id)return;ptr.id=null;const dx=ptr.x-ptr.x0,dy=ptr.y0-ptr.y;if(n==='pointerup'&&ptr.touch&&!ptr.seen&&mode==='surf'&&Math.hypot(dx,dy)>=16)flick=[dx,dy]}); // a flick quicker than a frame still counts
  cv.addEventListener('contextmenu',e=>e.preventDefault());
  cv.addEventListener('wheel',e=>{if(cutting()){e.preventDefault();Cut.zoom(Math.exp(-e.deltaY*.0012));return}if(mode!=='study')return;e.preventDefault();Game.opts.zoom=clamp(Game.opts.zoom*Math.exp(-e.deltaY*.0012),.8,3.2)},{passive:false});
  const hold=(b,dn,up)=>{b.addEventListener('pointerdown',e=>{e.preventDefault();b.classList.add('on');dn()});for(const n of['pointerup','pointercancel','pointerleave'])b.addEventListener(n,()=>{b.classList.remove('on');up&&up()})};
  hold($('send'),()=>{sendQ=true});hold($('airb'),()=>{airQ=true});hold($('slowb'),()=>keys.add('slow'),()=>keys.delete('slow'));
  function touch(){if(!document.body.dataset.touch){document.body.dataset.touch=1;buttons()}}
  function buttons(){const t=document.body.dataset.touch&&mode==='surf'&&!paused;$('send').hidden=!t;$('airb').hidden=!t;$('slowb').hidden=!t;{const touchy=document.body.dataset.touch||matchMedia('(pointer: coarse)').matches,k=(c,t)=>'<span>'+c.split(' ').map(x=>'<kbd>'+x+'</kbd>').join('')+t+'</span>';
    $('keys').innerHTML=(touchy?'<span>Drag to steer</span>'+k('←','pump')+k('↓','drop')+k('↑','bottom turn')+k('↓ →','off the top')+k('Hit','at the lip')+k('Air','above it'):k('←','pump')+k('↓','drop')+k('↑','bottom turn')+k('↓ →','off the top')+k('Space','hit the lip')+k('Shift','air')+k('Z','slow-mo'))+'<em>Pump through the fast parts, turn in the slow ones.</em>';
    const best=Number(set.best)||0;$('tbest').hidden=!best;$('tbest').textContent='Your best wave: '+best.toFixed(2)+'. Beat it.'}}

  // ---- scoring. The judge (score.js) decides; this puts it on the screen and in the ears
  let R,subT=0;
  function fresh(){R={t:0,n:0,path:[],marks:[],x0:0,done:false,keep:-9};Judge.fresh();subT=0;$('sub').classList.remove('on')}
  // keep: a tip or a warning stays up that long, whatever he does next
  const riding=()=>mode==='surf'||mode==='watch';
  function say(name,small,keep){if(!riding()||!keep&&R.t<R.keep)return false;R.keep=R.t+(keep||0);const e=$('sub');e.textContent=name;if(small){const s=document.createElement('small');s.textContent=small;e.append(s)}e.classList.add('on');subT=Math.max(1.5,(keep||0)+.4);return true}
  const cue=(f,k)=>{if(mode==='clips')return;Sound[f](k);if(riding())Replay.cue(f,k)};
  // what he had to work with, in the two things that stood out most
  function why(A){const w=[[A.deep-.5,'deep bottom turn','shallow bottom turn'],[A.fast-.5,'full speed','not much speed'],[A.wall-.5,'steep lip','open wall'],[A.climb-.6,'straight up at it','flat line']].filter(q=>Math.abs(q[0])>.2).sort((a,b)=>Math.abs(b[0])-Math.abs(a[0])).slice(0,2).map(q=>q[0]>0?q[1]:q[2]).join(', ');return w&&w[0].toUpperCase()+w.slice(1)}
  const ten=v=>Math.round(10*v),marksOf=m=>'Speed '+ten(m.S)+', power '+ten(m.P)+', flow '+ten(m.F);
  function judged(o){const m=o.m;
    if(o.k==='call'){if(m.mark)m.mark.name=m.name;else{R.marks.push(m.mark={i:R.path.length-1,name:m.name});R.n++;if(!m.fly)cue('spray',.45)}
      if(say(m.name,m.at==='section'?'Right at the section':m.at==='over'?'Over the top of the section':!m.major?'':m.how?why(m.how):m.big>.72?'Full speed off the bottom':''))m.told=m.name}
    else if(o.k==='grade'){if(!m.major)return;const off=m.why==='slow'?'Too slow':'Too soft';
      if(m.broke>1)say('Link over',off+'. '+marksOf(m));else if(!m.held)say(m.name,off+' to link. '+marksOf(m));else say(m.link>1?m.link+' linked':m.name,(m.link>1&&m.told!==m.name?m.name+'. ':'')+marksOf(m))}
    else if(o.k==='broke'&&o.why==='idle')say('Link over','The flow ran out. Go straight from one turn into the next',1)}
  // the first few waves, on the way up the face: first what holding does, then what Space does
  function tip(){if(mode!=='surf'||R.t<2.5||R.t-(R.tipT??-9)<6)return;const t=document.body.dataset.touch;
    if(!R.tap&&(set.tap||0)<3){R.tap=1;R.tipT=R.t;set.tap=(set.tap||0)+1;save();say('Tap or hold',t?'Flick to check it, keep dragging to carve it':'Tap down or right to check it, hold to carve it',1.4);return}
    if(!R.sent&&!R.tip&&R.t>4&&(set.hitTip||0)<3){R.tip=1;R.tipT=R.t;set.hitTip=(set.hitTip||0)+1;save();say(t?'Tap Hit it at the lip':'Space at the lip','Go deep and come up fast, and he hits it harder',1.4);return}
    if(!R.up&&!R.tip2&&R.t>16&&(set.airTip||0)<3){R.tip2=1;R.tipT=R.t;set.airTip=(set.airTip||0)+1;save();say(t?'Tap Air at the lip':'Shift for an air','Go deep, come up fast, and he spins it round',1.4)}}
  function ride(dt){
    const E=Sim.events();if(R.done){for(const e of E)if(e.k==='launch')Sound.spray(.7);return}
    for(const e of E){
      if(e.k==='turn'&&e.kind==='bt')tip();
      else if(e.k==='launch'){const P=st.last?st.hitP:.6;if(Sim.FLY[e.kind]&&Sim.FLY[e.kind].air)R.up=1;else R.sent=1;cue('spray',.75+.4*P)}
      else if(e.k==='thud'){cue('land',e.kind==='n3'?.8:.4);cue('spray',.4)}
      else if(e.k==='slow'){if(R.t-(R.slowT??-9)>5){R.slowT=R.t;say('Not enough speed for an air','Pump down the line, then go deep',1.2)}}
      else if(e.k==='pump')R.pumped=(R.pumped||0)+1;
      else if(e.k==='drop')R.dropped=(R.dropped||0)+1;
      else if(e.k==='stroke')cue('push',clamp((e.S-3)/7,.25,1));
      else if(e.k==='section'){const n=set.runTip||0,t=document.body.dataset.touch;const go=set.goTip||0,alt=mode==='surf'&&n>1&&go<5&&!R.go;if(alt){set.goTip=go+1;R.go=1}const tell=mode==='surf'&&(n<5||alt);if(tell){set.runTip=n+1;R.tipT=R.t;save()}say('It runs from here',alt?(t?'Pump through it, or let go, flick down and hit it':'Pump through it, or let go, tap down and hit it'):tell?(t?'Drag left and keep pumping to stay ahead of it':'Hold left and pump to stay ahead of it'):'',tell?1.4:.5)}
      else if(e.k==='made'){const n=set.slowTip||0,tell=mode==='surf'&&n<4;say('Section made',tell?'It backs off here. Drop, then go big':'',tell?1.4:0);if(tell){set.slowTip=n+1;R.tipT=R.t;save()}}
      else if(e.k==='caught'){cue('land',.8);cue('spray',.5);const t=document.body.dataset.touch;say('The foam has caught you',mode==='surf'?t?'Drag left to pump out of it':'Hold left to pump out of it':'',1.2)}
      else if(e.k==='lost'){if(mode==='surf'){Judge.step(dt,st,E);finish(true);return}}
      else if(e.k==='land'){const F=Sim.FLY[e.kind]||{};if(!F.ground)cue('land',F.air?1:e.soft?.35:.6);if(F.then)cue('spray',.6)}}
    if(st.turn&&st.turn.hit!==undefined)R.sent=1;for(const o of Judge.step(dt,st,E))judged(o);
    {const T=st.turn;
      // once he is up on the high line, what down does
      if(mode==='surf'&&T&&T.kind==='pump'&&st.f>.60&&st.t-T.t0>1&&st.part!=='fast'&&!st.warned&&!R.dropped&&!R.dTip&&R.t-(R.tipT??-9)>5&&(set.dropTip||0)<3){R.dTip=1;R.tipT=R.t;set.dropTip=(set.dropTip||0)+1;save();say(document.body.dataset.touch?'Drag down to drop':'Down to drop','All the way to the bottom, then up for the big one',1.4)}
      // the first few waves: when he is just standing there, what left does
      R.idle=st.mode==='ride'&&!T&&!st.inTube&&st.hollow<.1&&st.src.k==='trim'?(R.idle||0)+dt:0;if(mode==='surf'&&R.idle>.8&&!R.pumped&&!R.pTip&&R.t>2&&R.t-(R.tipT??-9)>6&&(set.pumpTip||0)<3){R.pTip=1;R.tipT=R.t;set.pumpTip=(set.pumpTip||0)+1;save();document.body.dataset.touch?say('Drag left to pump','Flick for one, keep dragging to link them',1.4):say('Left to pump','Tap for one, hold to link them',1.4)}}
    R.t+=dt;if(riding())Replay.take(R.t,st);const p=R.path,l=p[p.length-1];if(!l||R.t-l.t>.045)p.push({t:R.t,x:st.bp[0],y:st.bp[1],a:!!(Judge.r.m&&Judge.r.m.major),v:V.len(st.vel)});
    if(subT>0&&(subT-=dt)<=0)$('sub').classList.remove('on')}

  // ---- the line
  const ctx=(c,h)=>{const d=Math.min(devicePixelRatio||1,2),w=c.clientWidth;h=h||c.clientHeight;if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}const x=c.getContext('2d');x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,w,h);x.lineCap=x.lineJoin='round';return[x,w,h]};
  function trace(){const[x,w,h]=ctx($('trace')),p=R.path;if(p.length<3)return;const n=p[p.length-1],sc=(h-14)/4.3,span=Math.min(w/sc/.9,110),X=q=>10+(q.x-n.x)*w/span,Y=q=>h-6-q.y*sc;x.lineWidth=2.4;
    for(let i=p.length-1;i>0;i--){const a=p[i],b=p[i-1],u=(b.x-n.x)/span;if(u>1.02)break;x.strokeStyle=a.a?'#ff5a2b':'#f5f2ea';x.globalAlpha=clamp(1.05-u,.0,1);x.beginPath();x.moveTo(X(a),Y(a));x.lineTo(X(b),Y(b));x.stroke()}x.globalAlpha=1;x.fillStyle='#ff5a2b';x.beginPath();x.arc(X(n),Y(n),4,0,7);x.fill()}
  function drawLine(){const c=$('line'),p=R.path;if(p.length<4)return;const w0=c.clientWidth,L=p[0].x-p[p.length-1].x,row=w0>440?82:54,rows=Math.max(1,Math.ceil(L/row)),sc=w0/row,rh=Math.max(46,4.6*sc*1.55+18),h=rows*rh;c.style.height=h+'px';const[x,w]=ctx(c,h),at=q=>{const d=p[0].x-q.x,r=clamp(Math.floor(d/row),0,rows-1);return[w-(d-r*row)*sc,(r+1)*rh-6-q.y*sc*1.55,r]};
    for(let i=1;i<p.length;i++){const a=at(p[i-1]),b=at(p[i]);if(a[2]!==b[2])continue;x.strokeStyle=p[i].a?'#ff5a2b':'#f5f2ea';x.lineWidth=clamp(.9+p[i].v*.19,1.2,3.2);x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.stroke()}
    x.font='500 13px Archivo,Arial,sans-serif';x.fillStyle='#b9b6ad';const used=[];for(const m of R.marks){const q=p[clamp(m.i+4,0,p.length-1)],[a,b,r]=at(q),tw=x.measureText(m.name).width,lx=clamp(a-tw/2,0,w-tw),y=r*rh+12;if(used.some(u=>u[2]===r&&lx<u[1]+10&&lx+tw>u[0]-10))continue;used.push([lx,lx+tw,r]);x.fillText(m.name,lx,y)}}

  // ---- modes
  const show=(id,v)=>{$(id).hidden=!v};
  function go(m,o={}){if(ready)ready=true;Cut.close(false);mode=m;paused=false;document.body.dataset.mode=m;keys.clear();ptr.id=null;sendQ=airQ=false;slow=1;const G=Game.opts;
    show('title',m==='title');show('card',false);show('menu',false);show('msg',false);show('ridebar',m==='surf'||m==='watch');show('study',m==='study');show('replay',false);show('clips',m==='clips');show('menuB',m==='surf'||m==='watch');$('menuB').textContent='Pause';$('sub').classList.remove('on');
    for(const[b,k]of[['nSurf','surf'],['nWatch','watch'],['nStudy','study'],['nClips','clips']])$(b).setAttribute('aria-pressed',m===k);
    ink.getContext('2d').clearRect(0,0,ink.width,ink.height);Object.assign(G,{orbit:0,pitch:1.9,zoom:1,span:5.7,rise:0,lead:(m==='title'||m==='clips')&&innerWidth>820?-2.7:-.95});if(m==='title'&&innerWidth<=820)G.rise=-.75;
    if(m!=='title'&&!o.quiet)Sound.start();Sound.quiet(m==='study'||m==='clips');
    if(m==='study')openMove(o.id||S.id||'carve');else{fresh();if(riding())Replay.start();Game.start();for(let i=0;i<50;i++)Game.tick(1/60,m==='surf'?{phi:null}:Sim.brain(1/60));Sim.events();R.x0=st.x;if(m==='surf')say('Drop in','Up for your first bottom turn')}
    buttons();if(m==='surf')cv.focus({preventScroll:true});if(m==='clips')Cut.shelf()}
  function finish(lost){R.done=true;$('cardH').textContent=lost===true?'It left you behind':'Your wave';const s=Judge.total(),q=Judge.three(),r=Judge.r,isBest=s>set.best+.004;if(isBest){set.best=s;save()}mode='card';document.body.dataset.mode='card';$('pts').textContent=s.toFixed(2);$('best').textContent=isBest?'Out of 10. Your best wave so far.':'Out of 10. Your best is '+set.best.toFixed(2)+'.';
    for(const k of['S','P','F']){$('c'+k).style.transform='scaleX('+clamp(q[k]/10,0,1).toFixed(3)+')';$('n'+k).textContent=q[k].toFixed(1)}$('word').textContent=Judge.word();
    $('sLink').textContent=r.best;$('sTurns').textContent=r.moves.filter(m=>m.major).length;$('sSec').textContent=r.secs?r.sec+' of '+r.secs:'None';show('card',true);show('ridebar',false);show('menuB',false);$('sub').classList.remove('on');buttons();drawLine();$('again').focus({preventScroll:true});behind()}
  // the best of it plays beside the score
  function behind(){if(innerWidth>620&&Replay.live.n>60)Cut.open({ui:false,side:true})}
  // ---- the replay, from the score or from the middle of a wave, and the clips
  let from=null;
  function face(m){mode=m;document.body.dataset.mode=m;show('card',m==='card');show('menu',false);show('ridebar',riding());show('menuB',riding());show('replay',m==='replay');buttons()}
  function replay(){if(Replay.live.n<30){return}Sound.start();from=mode;paused=false;$('sub').classList.remove('on');subT=0;face('replay');Cut.open({ui:true,last:from!=='card',back:leave,say:tell});$('rGo').focus({preventScroll:true})}
  function leave(){const f=from||'card';if(f==='card'){Cut.close(false);face('card');drawLine();behind();$('cReplay').focus({preventScroll:true})}else{Cut.close(true);face(f);pause(true);Game.draw(res)}}
  const tell=t=>{const e=$('sub');e.textContent=t;e.classList.add('on');setTimeout(()=>{if(!riding())e.classList.remove('on')},4200)};
  function picked(c,film){if(!c){unpick();return}Sound.start();show('clips',innerWidth>820);show('replay',true);if(!Cut.open({ui:true,side:true,clip:c,back:unpick,say:tell})){unpick();return}document.querySelectorAll('#clipList li').forEach(e=>e.classList.toggle('on',e.dataset.id===c.id));if(film)Cut.video();else if(innerWidth<=820)$('rGo').focus({preventScroll:true})}
  function unpick(){const c=Cut.state.clip;Cut.close(true);Sound.quiet(true);show('replay',false);show('clips',true);Cut.shelf().then(()=>{const e=document.querySelector('#clipList li[data-id="'+c+'"] .see');if(e)e.focus()})}

  function pause(v){if(mode!=='surf'&&mode!=='watch')return;paused=v;show('menu',v);$('menuB').textContent=v?'Resume':'Pause';$('menuB').setAttribute('aria-expanded',v);Sound.quiet(v);if(v){subT=0;$('sub').classList.remove('on')}keys.clear();ptr.id=null;buttons();if(v)$('resume').focus({preventScroll:true});else cv.focus({preventScroll:true})}
  function look(n){set.look=n;save();Render.setStock(n);Cut.redraw();document.querySelectorAll('#looks button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===n))}
  function nextLook(){const k=Object.keys(Render.STOCKS);look(k[(k.indexOf(set.look)+1)%k.length])}
  function sound(v){set.sound=v;save();$('oSnd').checked=v;Sound.set(v)}

  // ---- study
  const S={id:null,t:0,on:false,speed:.25,stop:null,trails:true,wetAt:-1,dirty:true,cx:0,cy:0},orb=new Map();
  function orbit(id,x,y){const o=orb.get(id);if(!o)return;const G=Game.opts,all=[...orb.values()];if(orb.size===2){const q=all.find(v=>v!==o),d0=Math.hypot(o[0]-q[0],o[1]-q[1]),d1=Math.hypot(x-q[0],y-q[1]);if(d0>4)G.zoom=clamp(G.zoom*d1/d0,.8,3.2)}else{G.orbit=clamp(G.orbit-(x-o[0])*.32,-78,78);G.pitch=clamp(G.pitch+(y-o[1])*.22,-1,48)}orb.set(id,[x,y]);S.dirty=true}
  function openMove(id){if(!Study.LIST.some(m=>m.id===id))id=Study.LIST[0].id;S.id=id;const c=Study.open(id);S.t=c.notes[0]?c.notes[0].i/Study.HZ:0;S.on=false;S.stop=null;S.wetAt=-1;S.dirty=true;resetView();
    document.querySelectorAll('#moves button').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.v===id);if(b.dataset.v===id)b.scrollIntoView({block:'nearest',inline:'nearest'})});$('ticks').replaceChildren(...c.notes.map(n=>{const i=document.createElement('i');i.style.left='calc(10px + (100% - 20px)*'+(n.i/(c.fr.length-1)).toFixed(4)+')';return i}));$('go').textContent='Play'}
  function resetView(){Object.assign(Game.opts,{orbit:0,pitch:3,zoom:innerWidth>820?1.75:1.45,lead:0},Study.cur.m.view);S.dirty=true}
  function play(v,stop=null){S.on=v;S.stop=stop;$('go').textContent=v?'Pause':'Play';if(v&&S.t>=Study.cur.dur-.01){S.t=0;S.wetAt=-1}}
  const noteAt=()=>{const n=Study.cur.notes,i=S.t*Study.HZ+1;let k=-1;while(k<n.length-1&&n[k+1].i<=i)k++;return k};
  function step(d){const n=Study.cur.notes,k=noteAt();if(d>0){if(k>=n.length-1){seek(n[0].i/Study.HZ);return}play(true,n[k+1].i/Study.HZ)}else{const on=k>=0&&S.t*Study.HZ-n[k].i>12;seek(n[Math.max(0,on?k:k-1)].i/Study.HZ);play(false)}}
  function seek(t){S.t=clamp(t,0,Study.cur.dur);S.wetAt=-1;S.dirty=true;S.stop=null}
  function studyFrame(dt){const c=Study.cur;if(S.on){const v=S.stop!==null?Math.min(S.speed,.5):S.speed,a=Study.at(S.t);S.t+=dt*v;if(S.stop!==null&&S.t>=S.stop){S.t=S.stop;play(false)}if(S.t>=c.dur){S.t=0;S.wetAt=-1}
        const b=Study.at(S.t);if(S.wetAt>=0&&b>a){Fx.setFlow(c.fr[b].t*1.9);Fx.step((b-a)/Study.HZ,c.fr[b])}S.dirty=true}
    if(!S.dirty&&S.wetAt>=0)return;const i=Study.at(S.t),s=c.fr[i];if(S.wetAt<0){if(orb.size&&!S.on&&held){}Study.wet(S.t);S.wetAt=0}
    Game.cam.x=c.path[i][0];Game.cam.y=c.path[i][1];Game.cam.z=c.path[i][2];Game.cam.zoom=1;Wave.st.curl=s.curl;Game.draw(res,s,{time:s.t+3,flow:s.t*1.9});S.dirty=false;
    const k=noteAt();if($('cap').dataset.k!==S.id+k){$('cap').dataset.k=S.id+k;$('cap').textContent=k<0?'':c.notes[k].text;document.querySelectorAll('#ticks i').forEach((e,q)=>e.className=q===k?'on':'')}
    if(document.activeElement!==$('seek')||S.on)$('seek').value=Math.round(1000*S.t/c.dur);trails(c,i,k)}
  function trails(c,i,k){const[x,w,h]=ctx(ink);const P=(s,j)=>{const p=Game.project(Study.pt(s,j));return[p[0]*w,p[1]*h]},own=c.fr[i];
    if(S.trails)for(const[j,col,lw,name]of[['nose','rgba(245,242,234,.75)',1.6,'nose'],['RT','#f5f2ea',3,'back hand'],['LT','#ff5a2b',3.4,'front hand']]){
      // paths are carried along with him, so they show the shape of the movement and not the speed of the ride
      const n=150,step=3;let a=null;x.strokeStyle=col;for(let q=Math.max(0,i-n);q<=i;q+=step){const s=c.fr[q],o=V.sub(own.bp,s.bp),z=V.add(Study.pt(s,j),[o[0],0,0]),p=Game.project(z),b=[p[0]*w,p[1]*h];if(a){x.globalAlpha=Math.pow(1-(i-q)/n,1.4);x.lineWidth=lw;x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.stroke()}a=b}
      x.globalAlpha=1;const e=P(own,j);if(a){x.lineWidth=lw;x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(e[0],e[1]);x.stroke()}
      if(j!=='nose'){x.fillStyle=col;x.beginPath();x.arc(e[0],e[1],4,0,7);x.fill();x.font='600 14px Archivo,Arial,sans-serif';x.lineWidth=3.5;x.strokeStyle='rgba(12,13,13,.8)';const t=x.measureText(name).width,lx=clamp(e[0]+(j==='LT'?-t-11:11),4,w-t-4),ly=e[1]+(j==='LT'?16:-8);x.strokeText(name,lx,ly);x.fillText(name,lx,ly)}}
    // ring the part the note is about
    if(k>=0&&!S.on){const e=P(own,c.notes[k].j);x.strokeStyle='#f5f2ea';x.lineWidth=2;x.beginPath();x.arc(e[0],e[1],17,0,7);x.stroke()}}

  // ---- the loop
  let win=[],winT=0,good=0,top=9;
  function frame(now){requestAnimationFrame(frame);if(!ready||document.hidden||ready==='still'&&mode==='title')return;if(Cut.busy){last=now;win=[];winT=0;return}let dt=Math.min(.1,(now-last)/1000);last=now;if(dt<=0)return;
    // keep it smooth: trade resolution for frame rate, and remember the size that was too much
    win.push(dt);winT+=dt;if(win.length>=30||winT>1.1){win.sort((a,b)=>a-b);const n=Math.max(1,Math.floor(win.length*.9)),m=win.slice(0,n).reduce((a,b)=>a+b)/n,mx=Math.min(devicePixelRatio||1,2);win=[];winT=0;const was=res;
      if(m>.0188&&res>.42){top=res*.96;res=Math.max(.42,res*(m>.045?.6:m>.030?.75:.88));good=0}else if(m<.0173&&res<Math.min(mx,top)&&++good>4){good=0;res=Math.min(mx,top,res*1.09)}
      if(res!==was){Fx.lite=res<.75?.65:1;Render.cloud=res<.55?.36:res<.75?.42:.5;S.dirty=true;Cut.redraw()}}
    if(mode==='study'){studyFrame(dt);return}
    if(mode==='replay'||mode==='card'||Cut.on){Cut.frame(dt,res);return}
    if(paused){return}
    const auto=mode!=='surf',fl=st.fly,hit=set.slow&&st.mode==='fly'&&fl&&(fl.path?fl.kind!=='float'&&fl.o.t>fl.F.hit[0]-.03&&fl.o.t<fl.F.hit[0]+.40:fl.u<fl.T*.72),bite=set.slow&&st.mode==='ride'&&st.turn&&(st.turn.hit>.45||st.turn.kind==='top'&&st.turn.big>.6)&&st.phi<4&&st.phi>-100,want=keys.has('slow')||keys.has('padslow')?.28:hit?(mode==='surf'?(fl.F.air?.58:.74-.30*(st.hitP??.6)):.42):bite?.80-.16*(st.turn.hit||(st.turn.big||0)*.55):1;slow=damp(slow,want,want<slow?9:5,dt);
    const d=dt*slow,n=Math.max(1,Math.ceil(d/.0125));for(let i=0;i<n;i++){const o=auto?Sim.brain(d/n):input();Game.tick(d/n,o);ride(d/n);if(R.done)return}
    if(calm&&mode==='title'&&Game.time>2.05)ready='still';
    Game.draw(res);if(mode==='surf'||mode==='watch'){trace();hud()}Sound.follow(st,slow);
    if(mode==='surf'&&R.t>WAVE&&st.mode==='ride'&&(!st.turn||st.turn.kind==='pump'||st.turn.kind==='drop'))finish()}
  let hl='';function hud(){const r=Judge.r,a=r.link>1?r.link+' linked':R.n?'Link it':'',k=a+r.best;if(k!==hl){hl=k;const e=$('link');e.textContent=a||'Your line';const s=document.createElement('small');s.textContent=r.best>1?'longest '+r.best:' ';e.append(s)}
    for(const[id,v]of[['mS',r.speed],['mP',r.power],['mF',r.flow]])$(id).style.transform='scaleX('+v.toFixed(3)+')';$('wave').style.transform='scaleX('+(mode==='surf'?clamp(1-R.t/WAVE,0,1):1)+')'}

  // ---- start
  function wire(){
    const on=(id,f)=>$(id).addEventListener('click',f);
    for(const i of['tSurf','nSurf','again'])on(i,()=>go('surf'));for(const i of['tWatch','nWatch'])on(i,()=>go('watch'));for(const i of['tStudy','nStudy','cStudy'])on(i,()=>go('study'));on('home',()=>go('title'));on('nClips',()=>go('clips'));on('clipsSurf',()=>go('surf'));on('cReplay',replay);on('mReplay',replay);
    on('menuB',()=>pause(!paused));on('resume',()=>pause(false));on('fresh',()=>{const m=mode;go(m)});on('go',()=>play(!S.on));on('next',()=>step(1));on('prev',()=>step(-1));on('view',resetView);on('trails',()=>{S.trails=!S.trails;$('trails').setAttribute('aria-pressed',S.trails);S.dirty=true});$('trails').setAttribute('aria-pressed',true);
    $('seek').addEventListener('input',e=>{play(false);seek(e.target.value/1000*Study.cur.dur)});
    const sp=[...document.querySelectorAll('#speeds button')],mark=()=>sp.forEach(b=>b.setAttribute('aria-pressed',+b.dataset.v===S.speed));sp.forEach(b=>b.addEventListener('click',()=>{S.speed=+b.dataset.v;mark();if(!S.on)play(true)}));mark();
    $('moves').replaceChildren(...Study.LIST.flatMap(m=>{const b=document.createElement('button');b.dataset.v=m.id;b.textContent=m.name;b.addEventListener('click',()=>openMove(m.id));if(!m.head)return[b];const h=document.createElement('span');h.textContent=m.head;return[h,b]}));
    for(const[k,v]of Object.entries(Render.STOCKS)){const b=document.createElement('button');b.dataset.v=k;b.textContent=v.label;b.style.setProperty('--sw',v.glow);b.addEventListener('click',()=>{look(k);Game.draw(res)});$('looks').append(b)}
    Cut.wire(picked);
    $('oSlow').checked=set.slow;$('oSlow').addEventListener('change',e=>{set.slow=e.target.checked;save()});$('oSnd').checked=set.sound;$('oSnd').addEventListener('change',e=>sound(e.target.checked));Sound.set(set.sound);
    document.addEventListener('visibilitychange',()=>{if(document.hidden){if(mode==='surf'&&!paused)pause(true);Sound.quiet(true)}else{last=performance.now();Sound.quiet(Cut.on?!Cut.playing:paused||mode==='study'||mode==='clips')}});
    addEventListener('resize',()=>{S.dirty=true;Cut.redraw();if(mode==='card')drawLine();if(paused||ready==='still')Game.draw(res)});
    cv.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;$('msg').textContent='The graphics card dropped the picture. Reload the page to carry on.';show('msg',true)})}
  async function boot(){
    const get=async f=>{const r=await fetch('data/'+f+'.json');if(!r.ok)throw new Error(r.status);return r.json()};
    let m;try{const d=await Promise.all([get('moves'),get('surfer')]);m=d[0];Body.load(d[1])}catch(e){console.error(e);$('msg').textContent='The surfer did not load. Check the connection and reload the page.';return}
    let ok=false;try{ok=Render.init(cv)}catch(e){console.error(e)}
    if(!ok){$('msg').textContent='This game needs WebGL 2. A current version of Chrome, Safari, Edge or Firefox will run it.';return}
    const C={};for(const c of m)C[c.name]=Rig.smooth(c);Sim.init(C);res=Math.min(devicePixelRatio||1,1.25);wire();if(matchMedia('(pointer: coarse)').matches)document.body.dataset.touch=1;look(set.look);last=performance.now();ready=true;
    const h=self.claude?.hot,begin=(d={})=>{go(['watch','study','clips'].includes(d?.mode)?d.mode:'title',{quiet:true,id:d?.id});requestAnimationFrame(frame)};h?.snapshot?.(()=>({mode,id:S.id}));h?.ready?h.ready(begin):begin(h?.data??{})}
  boot();
  return{go,finish,pause,replay,leave,picked,unpick,S,set,say,get R(){return R},get mode(){return mode},get res(){return res},set res(v){res=v},frame,seek,step,play,score:()=>Judge.total(),openMove,input,keys}
})();
