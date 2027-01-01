// 人類興亡記 — 画面と操作
{
const $=id=>document.getElementById(id),cv=$('cv'),cx=cv.getContext('2d'),KEY='jinrui-koubouki-1';
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
let sim,P,cam={x:144,y:45,z:8},vw=1,vh=1,dpr=1,speed=1,tab='pw',view='civ',tool=null,sel=-1,selCiv=-1,modal='start',auto=false,dirty=true,fxs=[],boats=[],seenLog=0,logN=0,lastPane=0,hadSave=false,endShown=false,shakeT=0;

// ---------- ことば ----------
const fy=y=>y<-20000?`約${(Math.round(-y/1000)/10).toFixed(y<-99500?0:1).replace('.0','')}万年前`:y<-9000?`約${Math.round((2000-y)/100)*100}年前`:y<0?`紀元前${Math.round(-y)}年`:`西暦${Math.max(1,Math.round(y))}年`;
const fp=k=>{const n=k*1000;return n>=1e8?(n/1e8).toFixed(n<1e9?1:0)+'億人':n>=1e4?Math.round(n/1e4).toLocaleString()+'万人':Math.max(0,Math.round(n/100)*100).toLocaleString()+'人'};
const TRAIT=['農耕を重んじる','交易を好む','武を尊ぶ','信仰があつい'];
const ago=(a,b)=>{const d=Math.round(b-a);return d>=10000?(d/10000).toFixed(1)+'万年':d+'年'};

// ---------- 世界のはじめ方 ----------
function load(type,seed,saved){
  sim=makeSim(type,seed,saved);P=paintWorld(sim.w);fxs=[];boats=[];sel=selCiv=-1;tool=null;endShown=!!(saved&&(sim.S.won||sim.S.dead));
  logN=sim.S.log.length;const o=sim.w.origin;cam.x=o%W+.5;cam.y=(o/W|0)+.5;fit(true);dirty=true;hud();pane()}
function fit(reset){const r=$('map').getBoundingClientRect();vw=r.width;vh=r.height;dpr=Math.min(2.5,devicePixelRatio||1);cv.width=Math.round(vw*dpr);cv.height=Math.round(vh*dpr);if(reset)cam.z=Math.max(zmin(),Math.min(11,zmin()*1.25));clampCam()}
const zmin=()=>Math.max(vh/H,vw/W);
function clampCam(){cam.z=clamp(cam.z,zmin(),48);const h=vh/cam.z/2;cam.y=clamp(cam.y,h,Math.max(h,H-h));cam.x=(cam.x%W+W)%W}
function store(){if(modal==='start'||!sim||sim.S.tick<3)return;try{localStorage.setItem(KEY,JSON.stringify({...sim.save(),auto}))}catch(e){}}
function stored(){try{return JSON.parse(localStorage.getItem(KEY))}catch(e){return null}}

// ---------- 描画 ----------
const sx=x=>{let d=x-cam.x;d-=Math.round(d/W)*W;return d*cam.z+vw/2},sy=y=>(y-cam.y)*cam.z+vh/2;
function draw(now){
  cx.setTransform(dpr,0,0,dpr,0,0);cx.imageSmoothingEnabled=true;cx.imageSmoothingQuality='high';
  let oy=0;if(shakeT>now&&!calm)oy=Math.sin(now/22)*5*(shakeT-now)/700;
  cx.translate(0,oy);
  const z=cam.z,w=W*z,h=H*z,x0=vw/2-cam.x*z,y0=vh/2-cam.y*z;
  if(dirty){paintPolity(P,sim,view);dirty=false}
  for(let k=-1;k<2;k++){const x=x0+k*w;if(x>vw||x+w<0)continue;cx.drawImage(P.base,x,y0,w+.5,h);cx.drawImage(P.pol,x,y0,w+.5,h)}
  const S=sim.S,vis=(x,y,m)=>x>-m&&x<vw+m&&y>-m&&y<vh+m*1.5,put=(n,x,y,s)=>cx.drawImage(spr(n,s*dpr),x-s/2,y-s*.9,s,s);
  if(view==='civ'){for(const[x,y,n,s]of P.deco){const X=sx(x),Y=sy(y),q=Math.min(s*z*1.15,46);if(vis(X,Y,q))put(n,X,Y,q)}
    // 文明の外の人々
    const ms=clamp(z*1.9,15,30);for(const i of sim.w.L){if(sim.own[i]>=0||sim.pop[i]<=0||(i*2654435761>>>0)%(S.top<2?19:31))continue;const X=sx(i%W+.5),Y=sy((i/W|0)+.5);if(!vis(X,Y,ms))continue;const a=calm?0:Math.sin(now/260+i)*1.3;sim.tech[i]<2?put('man',X+Math.sin(now/1900+i*3)*(calm?0:z*.5),Y+a*.6,ms):put('c0',X,Y,ms)}}
  // 都市
  const cs=S.cities.map(q=>({q,c:S.civs[sim.own[q.i]],x:sx(q.i%W+.5),y:sy((q.i/W|0)+.5)})).filter(o=>vis(o.x,o.y,60)).sort((a,b)=>a.y-b.y);
  for(const{q,c,x,y}of cs){if(!c){if(q.r){cx.globalAlpha=clamp(1-(S.tick-q.r)/130,.15,.9);put('ruin',x,y+6,clamp(z*2.2,16,34));cx.globalAlpha=1}continue}
    const cap=c.cap===q.i,s=clamp(z*(cap?3.1:2.1),cap?24:15,cap?58:40);if(!cap&&z<9.5&&q.i*2654435761%7<(z<7?5:3))continue;
    put('c'+stage(sim.tech[q.i]),x,y+s*.3,s);
    if(cap){const fx=x+s*.36,fy2=y-s*.42;cx.fillStyle='#2a1a10';cx.fillRect(fx,fy2,1.6,s*.62);poly(cx,civCSS(c),[fx+1.6,fy2,fx+s*.34,fy2+s*.11,fx+1.6,fy2+s*.23]);
      if(c.gold&&!calm){cx.fillStyle='#ffe9a8';for(let k=0;k<4;k++){const a=now/700+k*1.57,r=s*.52;cx.beginPath();cx.arc(x+Math.cos(a)*r,y-s*.12+Math.sin(a)*r*.5,1.9,0,7);cx.fill()}}}}
  // 疫病
  if(S.infN){cx.fillStyle='#8d4bb0';for(const i of sim.w.L)if(sim.inf[i]&&(i*2654435761>>>0)%5<2){const X=sx(i%W+.5),Y=sy((i/W|0)+.5);if(vis(X,Y,5)){cx.globalAlpha=.35+.1*sim.inf[i]/2;cx.beginPath();cx.arc(X,Y,z*.34,0,7);cx.fill()}}cx.globalAlpha=1}
  // 船
  boats=boats.filter(b=>now<b.t+b.d);for(const b of boats){const t=Math.max(0,(now-b.t)/b.d),a=b.a%W,c=b.b%W;let dx=c-a;if(dx>W/2)dx-=W;if(dx<-W/2)dx+=W;const X=sx(a+dx*t+.5),Y=sy((b.a/W|0)+((b.b/W|0)-(b.a/W|0))*t-Math.sin(t*Math.PI)*3+.5);put('boat',X,Y+6,24)}
  // 国の名
  if(view!=='land'){cx.textAlign='center';cx.textBaseline='middle';cx.lineJoin='round';const used=[];
    for(const c of sim.civs()){if(c.cells<(z<7?26:z<12?9:1))continue;const x=sx(c.cap%W+.5),y=sy((c.cap/W|0)+.5)+clamp(z*1.9,15,34),f=clamp(10+Math.sqrt(c.cells)*.42+z*.12,12,21);cx.font=`900 ${f}px "Zen Kaku Gothic New",sans-serif`;const w2=cx.measureText(c.name).width/2+5,b=[x-w2,y-f*.62,x+w2,y+f*.62];if(!vis(x,y,80)||used.some(u=>b[0]<u[2]&&b[2]>u[0]&&b[1]<u[3]&&b[3]>u[1]))continue;used.push(b);cx.strokeStyle='#08303fe6';cx.lineWidth=4;cx.strokeText(c.name,x,y);cx.fillStyle=c.stab<.35?'#ffb39f':'#fff';cx.fillText(c.name,x,y)}}
  // 演出
  fxs=fxs.filter(f=>now<f.t+f.d);for(const f of fxs){const t=Math.max(0,(now-f.t)/f.d),x=sx(f.i%W+.5),y=sy((f.i/W|0)+.5),e=1-(1-t)**3;if(!vis(x,y,200))continue;cx.globalAlpha=1-t;
    if(f.k==='meteor'||f.k==='nuke'){const R=(f.k==='nuke'?4:7)*z*e;disc(cx,'#ff7a2e',x,y,R);disc(cx,'#ffe39a',x,y,R*.6*(1-t));}
    else if(f.k==='rain'){cx.strokeStyle='#8fe0f5';cx.lineWidth=2;for(let k=0;k<26;k++){const a=k*2.4,r=Math.sqrt(k/26)*6*z,X=x+Math.cos(a)*r,Y=y+Math.sin(a)*r+((now/5+k*17)%24)-12;line(cx,X,Y,X-2,Y+9)}}
    else if(f.k==='launch'){cx.globalAlpha=t<.9?1:(1-t)*10;put('rocket',x,y-t*t*vh*1.05,60);for(let k=0;k<7;k++){cx.globalAlpha=(1-t)*.5;disc(cx,'#fff',x+Math.sin(k*9)*7,y-t*t*vh*1.05*(k/7),5+6*t)}}
    else if(f.k==='fight'||f.k==='war'){cx.globalAlpha=1-t;cx.strokeStyle='#fff3d6';cx.lineWidth=2.6;const r=f.k==='war'?10:6;line(cx,x-r,y-r,x+r,y+r);line(cx,x+r,y-r,x-r,y+r);cx.strokeStyle='#ff5b3a';cx.lineWidth=1.3;line(cx,x-r,y-r,x+r,y+r);line(cx,x+r,y-r,x-r,y+r)}
    else{cx.strokeStyle={break:'#ff5b3a',plague:'#c48be0',birth:'#ffe39a',idea:'#ffe39a',hero:'#ffd568',gold:'#ffd568',era:'#ffe39a',peace:'#9ff0c0',guide:'#fff'}[f.k]||'#fff';cx.lineWidth=4*(1-t)+1;cx.beginPath();cx.arc(x,y,(f.k==='idea'||f.k==='era'?7:4)*z*e+4,0,7);cx.stroke()}
    cx.globalAlpha=1}
  if(sel>=0){const x=sx(sel%W+.5),y=sy((sel/W|0)+.5);cx.strokeStyle='#fff';cx.lineWidth=2.5;cx.strokeRect(x-z*.7,y-z*.7,z*1.4,z*1.4)}
  // 気候の色
  if(S.winter||S.cool||S.nat<-.6){cx.fillStyle=S.winter?'#2b2f3a66':`rgba(190,222,240,${S.cool?.16:.1})`;cx.fillRect(0,0,vw,vh+9)}}

// ---------- 情報の表示 ----------
function hud(){const S=sim.S;$('yr').textContent=fy(S.year);$('era').textContent=ERAS[Math.min(10,S.top|0)];$('pp').textContent=fp(S.pop);$('nc').textContent=S.n;
  const a=[];if(S.winter)a.push('核の冬');else if(S.cool)a.push('冷たい夏');if(S.infN>3)a.push('疫病');if(S.warm>=1)a.push(`気温 +${S.warm.toFixed(1)}℃`);
  $('alert').innerHTML=a.map(t=>`<span>${t}</span>`).join('')+(S.ship>0&&!S.won?`<span class="sh">恒星船 ${S.ship|0}%</span>`:'');
  $('env').textContent=S.energy|0;$('enb').style.width=S.energy+'%';
  document.querySelectorAll('#spd button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.s===speed))}
function toast(t,k){const d=document.createElement('div');d.className=k||'';d.textContent=t;$('toast').append(d);while($('toast').children.length>3)$('toast').firstChild.remove();setTimeout(()=>d.remove(),4200)}
const meter=(n,v,c)=>`<div class="m"><span>${n}</span><div class="bar"><i class="${c}" style="width:${Math.round(clamp(v)*100)}%"></i></div></div>`;
function mood(c){if(c.gold)return'黄金期。学問と技術が花開いている。';const a=[];if(c.ineq>.5)a.push('富のかたよりが不満を生んでいる');if(c.over>1.05)a.push('領土が広すぎて、命令が届きにくい');if(c.deg>.33)a.push('畑がやせ、収穫が減っている');if(c.war)a.push('戦が国を消耗させている');if(c.food<.7)a.push('食料が足りない');return a.length?a.slice(0,2).join('。')+'。':c.stab>.6?'よく治まり、落ち着いている。':'人々の心が離れはじめている。'}
function card(){const el=$('card');if(sel<0||tool){el.hidden=true;return}const f=sim.info(sel),c=f.civ;el.hidden=false;$('toast').hidden=true;
  el.innerHTML=`<button class="x" id="cx" aria-label="閉じる">✕</button>`+(c?`<h3><span class="dot" style="background:${civCSS(c)}"></span>${esc(c.full)}</h3><p>${ERAS[c.tech|0]}・${TRAIT[c.trait]}・${fy(c.by)}に成立</p><p>人口 ${fp(c.pop)}　${mood(c)}</p>${meter('安定',c.stab,c.stab>.5?'ok':c.stab>.33?'':'ng')}${meter('格差',c.ineq,c.ineq>.5?'ng':'')}${meter('土地の疲れ',c.deg,c.deg>.33?'ng':'')}`
   :f.pop>0?`<h3>${BIOME[f.biome]}の人々</h3><p>${ERAS[Math.min(10,f.tech|0)]}の暮らし。この一帯に${fp(f.pop)}が住む。</p><p>${f.ruin?'滅びた都の跡が残っている。':f.river?'川のほとりで、実り豊かな土地。':f.fert>.6?'よく肥えた土地。':f.fert<.15?'暮らしは厳しい。':'狩りと採集に向く。'}</p>`
   :`<h3>${f.land?BIOME[f.biome]:'海'}</h3><p>${f.land?(f.ruin?'滅びた都の跡。いまは誰も住んでいない。':'まだ誰も住んでいない。'):'波の向こうに、まだ見ぬ岸がある。'}</p>`);
  $('cx').onclick=()=>{sel=selCiv=-1;card()}}
function hint(){const h=$('hint');if(!tool){h.hidden=true;$('toast').hidden=false;return}const p=POWERS.find(p=>p.id===tool);h.hidden=false;$('toast').hidden=true;$('card').hidden=true;h.innerHTML=`<span id="ht">${p.n}：地図をタップして使う</span><button id="hx">やめる</button>`;$('hx').onclick=()=>{tool=null;hint();pane()}}

function pane(){const el=$('pane'),S=sim.S;lastPane=performance.now();
  document.querySelectorAll('#tabs button').forEach(b=>{b.setAttribute('role','tab');b.setAttribute('aria-selected',b.dataset.t===tab)});
  if(tab==='pw'){
    if(!el.querySelector('.pw')){el.innerHTML=`<div class="pw">${POWERS.map(p=>`<button data-p="${p.id}"><canvas width="96" height="96"></canvas><span><b>${p.n}</b><small>力 ${p.c}</small></span><p>${p.d}</p></button>`).join('')}</div><div class="vw"><span>地図の色</span>${[['civ','勢力'],['pop','人口'],['tech','技術'],['land','土地']].map(v=>`<button data-v="${v[0]}">${v[1]}</button>`).join('')}</div>`;
      el.querySelectorAll('[data-p]').forEach(b=>{const c=b.querySelector('canvas').getContext('2d');c.scale(1.5,1.5);ART[b.dataset.p](c);b.onclick=()=>{const p=POWERS.find(p=>p.id===b.dataset.p);if(tool===p.id)tool=null;else if(sim.S.energy<p.c){toast(`${p.n}には力が${p.c}必要です`);return}else{tool=p.id;sel=-1}hint();pane()}});
      el.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{view=b.dataset.v;dirty=true;pane()})}
    el.querySelectorAll('[data-p]').forEach(b=>{b.setAttribute('aria-pressed',tool===b.dataset.p);b.classList.toggle('no',S.energy<POWERS.find(p=>p.id===b.dataset.p).c)});
    el.querySelectorAll('[data-v]').forEach(b=>b.setAttribute('aria-pressed',view===b.dataset.v))}
  else if(tab==='cv'){const l=sim.civs();el.innerHTML=l.length?l.slice(0,24).map(c=>`<button class="cl" data-c="${c.id}"><span class="dot" style="background:${civCSS(c)}"></span><span><b>${esc(c.full)}</b><small>${ERAS[c.tech|0]}・${c.gold?'黄金期':c.stab<.33?'崩れかけている':c.stab<.5?'揺れている':'安定'}${c.war?'・交戦中':''}</small></span><span class="r">${fp(c.pop)}</span></button>`).join(''):`<p class="emp">まだ文明はありません。${S.top<2?'人々は小さな群れで、獲物を追って旅をしています。':'農耕を知った人々が、川のほとりに集まりはじめています。'}</p>`;
    el.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{const c=sim.S.civs[b.dataset.c];if(c){go(c.cap);tool=null;sel=c.cap;selCiv=c.id;hint();card()}})}
  else if(tab==='lg'){el.innerHTML=S.log.slice(-90).reverse().map(l=>`<button class="lg ${l.k}" data-i="${l.i}"><span>${fy(l.y)}</span><span>${esc(l.t)}</span></button>`).join('');el.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{if(+b.dataset.i>=0)go(+b.dataset.i)})}
  else history()}
function history(){const el=$('pane'),S=sim.S,hs=S.hist;
  if(hs.length<4){el.innerHTML='<p class="emp">時間が進むと、人口の移り変わりと文明の寿命がここに描かれます。</p>';return}
  const all=[...S.past,...Object.values(S.civs).map(c=>({...c,dt:S.tick,live:1}))].filter(c=>c.pc>6).sort((a,b)=>b.peak-a.peak);
  // 時代ごとの大国が残るよう、その時点の世界人口に対する大きさで選ぶ
  const wp=t=>{let v=hs[0][3];for(const h of hs)if(h[0]<=t)v=h[2];else break;return v||1};
  const top=all.map(c=>({c,s:c.peak/wp((c.bt+c.dt)/2+(c.dt-c.bt)*.3)})).sort((a,b)=>b.s-a.s).slice(0,18).map(o=>o.c).sort((a,b)=>a.bt-b.bt);
  const t0=top.length?Math.min(...top.map(c=>c.bt)):0,T=Math.max(1,S.tick-t0),ya=t=>{let y=hs[0][1];for(const h of hs)if(h[0]<=t)y=h[1];else break;return y};
  el.innerHTML=`<h4>人口の移り変わり</h4><svg id="gr" role="img" aria-label="人口の移り変わり"></svg>`+(top.length?`<h4>おもな文明の寿命（これまでに${S.past.length}の文明が滅びた）</h4><div class="gt ax"><span></span><div><span>${fy(ya(t0))}</span><span>${fy(S.year)}</span></div></div>`+top.map(c=>`<div class="gt" title="${esc(c.full)}"><span>${esc(c.full)}</span><div><i style="left:${(c.bt-t0)/T*100}%;width:${(c.dt-c.bt)/T*100}%;background:${civCSS(c)}"></i></div></div>`).join(''):'');
  const g=$('gr'),w=g.clientWidth||300,h=g.clientHeight||120,lg=v=>Math.log10(Math.max(.5,v)),a=hs.map(d=>lg(d[2])),lo=Math.min(...a),hi=Math.max(...a)+.15,e=hs[hs.length-1][0],X=t=>t/e*w,Y=v=>h-18-(v-lo)/(hi-lo||1)*(h-36);
  const ln=hs.map((d,k)=>`${X(d[0]).toFixed(1)},${Y(a[k]).toFixed(1)}`).join(' ');let m='',pe=0,lx=-99;
  for(const d of hs){const q=d[3]|0;if(q>pe){pe=q;const x=X(d[0]);m+=`<line x1="${x}" x2="${x}" y1="14" y2="${h-16}" stroke="#1f5d70"/>`;if(x-lx>62&&x<w-58){m+=`<text x="${x+4}" y="${h-3}" fill="#a9c8cf" font-size="13">${ERAS[q].replace(/時代$/,'').replace('火と言葉の','火と言葉')}</text>`;lx=x}}}
  g.setAttribute('viewBox',`0 0 ${w} ${h}`);g.innerHTML=`${m}<polygon points="0,${h-18} ${ln} ${w},${h-18}" fill="#ff5b3a33"/><polyline points="${ln}" fill="none" stroke="#ff5b3a" stroke-width="2.5"/><text x="${w-4}" y="12" text-anchor="end" fill="#f2f7f4" font-size="13" font-weight="700">いま ${fp(S.pop)}</text>`}
function go(i){cam.x=i%W+.5;cam.y=(i/W|0)+.5;cam.z=Math.max(cam.z,11);clampCam()}

// ---------- 対話 ----------
function dialog(html,cls,btns){modal=cls;$('ov').hidden=false;$('ov').className=cls;$('dlg').innerHTML=html;btns.forEach((f,k)=>{const b=$('dlg').querySelector(`[data-k="${k}"]`);if(b)b.onclick=f});$('ov').scrollTop=0;const b=$('dlg').querySelector('button');if(b&&cls!=='start')b.focus({preventScroll:true})}
function close(){modal=null;$('ov').hidden=true}
const B=(k,n,h,g)=>`<button data-k="${k}" class="${g?'go':''}"><b>${esc(n)}</b>${h?`<small>${esc(h)}</small>`:''}</button>`;
function title(){let s=stored();if(s&&(!s.S||s.S.dead))s=null;hadSave=!!s;const nw=()=>1+Math.random()*9e5|0;
  dialog(`<h1>人類興亡記</h1><p>30万年前、小さな群れからすべてが始まる。人々は大陸を渡り、国を興し、やがて崩れていく。あなたは歴史の岐路で道を選び、ときに天の力を貸す。</p><div class="op">${s?B(2,'続きから',`${fy(s.S.year)}、人口${fp(s.S.pop)}`,1):''}${B(0,'地球ではじめる','アフリカから、本物の大陸の形の上を旅する',!s)}${B(1,'架空の大地ではじめる','毎回ちがう地形で、まったく別の歴史になる')}</div>`,'start',
   [()=>{load('earth',nw());close();guide()},()=>{$('dlg').querySelector('[data-k="1"] small').textContent='大地をつくっています…';setTimeout(()=>{load('rand',nw());close();guide()},30)},()=>{try{load(s.type,s.seed,s);auto=!!s.auto;close();speed=1;hud()}catch(e){toast('保存した記録を読めませんでした')}}])}
function guide(){speed=1;hud();store();dialog(`<h2>あそび方</h2><p>時間はひとりでに進みます。人々は自分たちで広がり、国をつくり、争います。</p><p>地図は指で動かし、二本指で拡大できます。国や土地をタップすると、いまの様子がわかります。</p><p>「導く」の力は時間とともに貯まります。使う場所は地図をタップして決めます。</p><p>国が滅びるおもな原因は、格差、広がりすぎ、土地の疲れ、戦です。恒星船を完成させて太陽系の外へ旅立てば、ひとつの結末を迎えます。</p><div class="op">${B(0,'時を動かす','',1)}</div>`,'info',[close])}
function menu(){const S=sim.S;dialog(`<h2>メニュー</h2><div class="op">${B(0,'ゲームに戻る','',1)}${B(1,auto?'岐路の選択：おまかせ中':'岐路の選択：自分で選ぶ',auto?'歴史は止まらず、人々が自分で道を選びます':'岐路に来ると時間が止まり、あなたが選びます')}${B(2,'あそび方を見る')}${B(3,'これまでの歩みを見る')}${B(4,'新しくはじめる','いまの歴史は、新しくはじめるまで残ります')}</div>`,'info',[close,()=>{auto=!auto;store();menu()},guide2,()=>ending(true),()=>{store();title()}])}
const guide2=()=>{guide()};
let openT=0;
function crossroads(){openT=performance.now();const c=sim.choice();if(!c)return;if(auto){sim.choose(Math.random()*c.opts.length|0);return}tool=null;hint();if(c.at>=0)go(c.at);
  dialog(`<h2>${esc(c.title)}</h2><p>${esc(c.text)}</p><div class="op">${c.opts.map((o,k)=>B(k,o.n,o.h)).join('')}</div>`,'choice',c.opts.map((_,k)=>()=>{if(performance.now()-openT<350)return;sim.choose(k);close();dirty=true;logN=sim.S.log.length;hud();pane();store()}))}
function verdict(S){const f=S.past.length;if(S.dead)return['静かな地球','最後の火が消えた。風だけが、遺跡のあいだを吹きぬけていく。'];
  if(S.won){if(S.nukes>=6)return['灰の中からの旅立ち','何度も自らを焼いた人類は、それでも船をつくりあげた。乗り込んだ者たちは、二度と同じことはしないと誓った。'];if(S.warm>2.5)return['熱い星をあとに','海に沈んだ町々の灯を見下ろしながら、船は高度を上げた。故郷を癒やす仕事は、残った者たちに託された。'];if(f>45)return['無数の興亡の果てに',`${f}もの文明が倒れ、その知恵が積みかさなって一隻の船になった。`];if(!S.nukes)return['賢き者たち','核の火を一度も使うことなく、人類は星の海へこぎ出した。'];return['星の海へ','火を囲んでいた群れの子孫が、いま別の太陽をめざす。']}
  return['いまも続く物語','人類の歩みは、まだ途中にある。']}
function ending(peek){const S=sim.S,v=verdict(S),all=[...S.past,...Object.values(S.civs).map(c=>({...c,dy:S.year}))],long=all.reduce((a,b)=>(!a||(b.dy-b.by)>(a.dy-a.by)?b:a),null),big=all.reduce((a,b)=>(!a||b.pc>a.pc?b:a),null);
  const st=[['歩んだ時間',ago(-300000,S.year)],['最大の人口',fp(S.peak)],['生まれた文明',S.born],['滅びた文明',S.past.length],['最も長く続いた国',long?`${esc(long.name)}（${ago(long.by,long.dy)}）`:'まだない'],['最も広がった国',big?esc(big.name):'まだない'],['核戦争',S.nukes+'回'],['いまの気温',(S.warm<.05?'平年なみ':'+'+S.warm.toFixed(1)+'℃')]];
  dialog(`<h2>${v[0]}</h2><p>${v[1]}</p><div class="st">${st.map(s=>`<div>${s[0]}<b>${s[1]}</b></div>`).join('')}</div><div class="op">${S.dead?'':B(0,peek?'ゲームに戻る':'この星の続きを見る','',1)}${B(1,S.dead?'もう一度、はじめから':'新しくはじめる','',S.dead)}</div>`,'info',[close,title])}

// ---------- 操作 ----------
const pts=new Map();let moved=0,pinch=0;
const cell=(x,y)=>{const Y=Math.floor((y-vh/2)/cam.z+cam.y);if(Y<0||Y>=H)return-1;return Y*W+((Math.floor((x-vw/2)/cam.z+cam.x)%W)+W)%W};
function zoomAt(x,y,f){const wx=(x-vw/2)/cam.z+cam.x,wy=(y-vh/2)/cam.z+cam.y;cam.z=clamp(cam.z*f,zmin(),48);cam.x=wx-(x-vw/2)/cam.z;cam.y=wy-(y-vh/2)/cam.z;clampCam()}
const pos=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
cv.onpointerdown=e=>{try{cv.setPointerCapture(e.pointerId)}catch(_){}pts.set(e.pointerId,pos(e));if(pts.size===1)moved=0;else{moved=99;pinch=0}};
cv.onpointermove=e=>{const o=pts.get(e.pointerId);if(!o)return;const p=pos(e);
  if(pts.size===1){moved+=Math.abs(p[0]-o[0])+Math.abs(p[1]-o[1]);if(moved>7){cam.x-=(p[0]-o[0])/cam.z;cam.y-=(p[1]-o[1])/cam.z;clampCam()}}
  pts.set(e.pointerId,p);if(pts.size===2){const[a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)zoomAt((a[0]+b[0])/2,(a[1]+b[1])/2,d/pinch);pinch=d}};
cv.onpointerup=e=>{const p=pts.get(e.pointerId);pts.delete(e.pointerId);pinch=0;if(p&&moved<=7&&!modal)tap(p)};
cv.onpointercancel=e=>{pts.delete(e.pointerId);pinch=0};
cv.onwheel=e=>{e.preventDefault();zoomAt(...pos(e),Math.exp(-e.deltaY*.0016))};
function tap(p){const i=cell(...p);if(i<0)return;
  if(tool){const er=sim.power(tool,i);if(er){$('ht').textContent=er;return}tool=null;hint();drain();dirty=true;hud();pane();store();return}
  let t=i;const near=sim.S.cities.filter(q=>!q.r).map(q=>[q.i,Math.hypot(sx(q.i%W+.5)-p[0],sy((q.i/W|0)+.5)-6-p[1])]).sort((a,b)=>a[1]-b[1])[0];if(near&&near[1]<16)t=near[0];
  sel=t;selCiv=sim.own[t];card()}
$('zi').onclick=()=>zoomAt(vw/2,vh/2,1.45);$('zo').onclick=()=>zoomAt(vw/2,vh/2,1/1.45);
$('menu').onclick=menu;
document.querySelectorAll('#spd button').forEach(b=>b.onclick=()=>{speed=+b.dataset.s;hud()});
document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>{tab=b.dataset.t;$('pane').scrollTop=0;$('pane').innerHTML='';pane()});
addEventListener('keydown',e=>{if(modal){if(e.key==='Escape'&&modal==='info'&&!sim.S.dead)close();return}if(e.key===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();speed=speed?0:1;hud()}else if('0123'.includes(e.key)&&e.key){speed=+e.key;hud()}else if(e.key==='Escape'){tool=null;sel=-1;hint();card();pane()}
  else if(e.key.startsWith('Arrow')&&e.target===document.body){const d=50/cam.z;cam.x+=e.key==='ArrowRight'?d:e.key==='ArrowLeft'?-d:0;cam.y+=e.key==='ArrowDown'?d:e.key==='ArrowUp'?-d:0;clampCam()}});
new ResizeObserver(()=>{if(sim){fit();if(tab==='hs')pane()}}).observe($('map'));
document.addEventListener('visibilitychange',()=>{if(document.hidden)store()});addEventListener('pagehide',store);

// ---------- 時間 ----------
const DUR={meteor:1500,nuke:1700,rain:2200,launch:5200,fight:500,war:900};
function drain(){const now=performance.now();for(const f of sim.fx){if(f.k==='sail'){if(boats.length<12)boats.push({a:f.f,b:f.i,t:now,d:2600});continue}if(f.k==='fight'&&(speed>2||fxs.length>40))continue;fxs.push({...f,t:now,d:DUR[f.k]||1300});if(f.k==='meteor'||f.k==='nuke')shakeT=now+700}sim.fx.length=0}
const RATE=[0,3,9,26];let last=0,acc=0,saveT=0,hudT=0,logKey=null;
function frame(now){requestAnimationFrame(frame);if(!sim)return;const dt=Math.min(.1,(now-last)/1000);last=now;
  if(!modal&&speed&&!document.hidden){acc+=dt*RATE[speed];let n=0;const t0=performance.now();
    while(acc>=1){acc--;sim.step();n++;dirty=true;if(sim.S.pending||sim.S.dead)break;if(performance.now()-t0>28){acc=0;break}}
    if(n){drain();const L=sim.S.log,at=logKey?L.lastIndexOf(logKey):-1,nw=at<0?L.slice(-1):L.slice(at+1);if(L[L.length-1]!==logKey){for(const l of nw.filter(l=>l.k!=='you'&&(l.big||speed<3)).slice(-2))toast(l.t,l.k);logKey=L[L.length-1]}
      if(now-hudT>110){hudT=now;hud()}
      if(now-lastPane>(tab==='hs'?1600:900)&&!$('pane').matches(':active')){const s=$('pane').scrollTop;pane();$('pane').scrollTop=s;if(sel>=0&&!tool){if(selCiv>=0&&sim.S.civs[selCiv])sel=sim.own[sel]===selCiv?sel:sim.S.civs[selCiv].cap;card()}}
      if(sim.S.pending){acc=0;hud();crossroads()}
      if(!endShown&&!modal&&(sim.S.dead||(sim.S.won&&sim.S.tick>=sim.S.won))){endShown=true;hud();store();if(sim.S.won){const c=sim.S.civs[sim.S.shipBy];if(c)go(c.cap);const sp=speed;speed=0;hud();setTimeout(()=>{speed=Math.min(1,sp);hud();ending()},calm?300:4200)}else ending()}
      if(now-saveT>15000){saveT=now;store()}}}
  draw(now)}

function start(d){if(d&&d.S&&d.v===1){load(d.type,d.seed,d);auto=!!d.auto;speed=d.speed||0;close();hud()}else{load('earth',77);for(let k=0;k<118;k++){sim.step();if(sim.S.pending)sim.choose(1)}sim.fx.length=0;cam.x=158;cam.y=36;cam.z=Math.max(zmin()*1.02,7);clampCam();dirty=true;hud();pane();title()}requestAnimationFrame(frame)}
const h=window.claude?.hot;h?.snapshot?.(()=>modal==='start'||!sim?{}:{...sim.save(),auto,speed});
if(h?.ready)h.ready(start);else start(h?.data??{});
window.__game={get sim(){return sim},get modal(){return modal},set speed(v){speed=v}};
}
