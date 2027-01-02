// 人類興亡記 — 地図と絵
const TS=8,PS=4; // 地形と勢力図の、1マスあたりの画素数
const mkc=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const hsl=(h,s,l)=>{s/=100;l/=100;const a=s*Math.min(l,1-l),f=n=>{const k=(n+h/30)%12;return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1))))};return[f(0),f(8),f(4)]};
const civRGB=c=>hsl(c.hue,68,c.lum),civCSS=c=>`hsl(${c.hue} 72% ${Math.max(52,c.lum+8)}%)`;
const BCOL=[[0,0,0],[236,243,245],[176,186,170],[106,140,112],[111,160,86],[172,188,98],[207,186,104],[232,206,146],[62,130,74],[160,140,112]];

function paintWorld(w){
  const n=noise3(w.seed+9),R=new Float32Array(N),G=new Float32Array(N),B=new Float32Array(N),known=new Uint8Array(N);
  for(const i of w.L){const c=BCOL[w.biome[i]];R[i]=c[0];G[i]=c[1];B[i]=c[2];if(w.river[i]&&w.biome[i]===7){R[i]=150;G[i]=178;B[i]=90}known[i]=1}
  // 海のマスにも隣の陸の色を入れ、海岸がにじまないようにする
  for(let pass=0;pass<2;pass++){const add=[];for(let i=0;i<N;i++)if(!known[i]){let r=0,g=0,b=0,k=0;const x=i%W,y=i/W|0;for(let dy=-1;dy<2;dy++)for(let dx=-1;dx<2;dx++){const Y=y+dy;if(Y<0||Y>=H)continue;const j=Y*W+(x+dx+W)%W;if(known[j]){r+=R[j];g+=G[j];b+=B[j];k++}}if(k)add.push([i,r/k,g/k,b/k])}for(const[i,r,g,b]of add){R[i]=r;G[i]=g;B[i]=b;known[i]=1}}
  // 沖への距離
  const sd=new Float32Array(N).fill(9);let q=[...w.L];for(const i of q)sd[i]=0;for(let a=0;a<q.length;a++){const i=q[a],x=i%W,y=i/W|0;if(sd[i]>=7)continue;for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const Y=y+dy;if(Y<0||Y>=H)continue;const j=Y*W+(x+dx+W)%W;if(sd[j]>sd[i]+1){sd[j]=sd[i]+1;q.push(j)}}}
  for(let z=0;z<4;z++){const o=sd.slice();for(let y=1;y<H-1;y++)for(let x=0;x<W;x++){const i=y*W+x,l=y*W+(x+W-1)%W,r=y*W+(x+1)%W;sd[i]=(o[i]*2+o[l]+o[r]+o[i-W]+o[i+W])/6}}
  const CW=W*TS,CH=H*TS,cv=mkc(CW,CH),cx=cv.getContext('2d'),im=cx.createImageData(CW,CH),D=im.data,mask=new Uint8Array(CW*CH);
  // ゆがみ用の粗いノイズを先に作る
  const NW=CW/4,NH=CH/4,wn=new Float32Array((NW+1)*(NH+1)),wm=new Float32Array((NW+1)*(NH+1));
  for(let y=0;y<=NH;y++)for(let x=0;x<=NW;x++){wn[y*(NW+1)+x]=n.map(x/2%W,y/2,.55,2)-.5;wm[y*(NW+1)+x]=n.map(x/2%W,y/2+200,.3,3)-.5}
  const gn=(a,X,Y)=>{const fx=X/4,fy=Y/4,x=fx|0,y=Math.min(NH-1,fy|0),u=fx-x,v=fy-y,k=y*(NW+1)+x;return(a[k]*(1-u)+a[k+1]*u)*(1-v)+(a[k+NW+1]*(1-u)+a[k+NW+2]*u)*v};
  const bil=(A,x,y)=>{const X=Math.floor(x),Y=Math.floor(y),u=x-X,v=y-Y,a=clamp(Y,0,H-1)*W,b=clamp(Y+1,0,H-1)*W,p=(X+W)%W,q=(X+1+W)%W;return(A[a+p]*(1-u)+A[a+q]*u)*(1-v)+(A[b+p]*(1-u)+A[b+q]*u)*v};
  for(let Y=0;Y<CH;Y++)for(let X=0;X<CW;X++){
    const a=gn(wn,X,Y),b=gn(wm,X,Y),x=(X+.5)/TS-.5,y=(Y+.5)/TS-.5,c=bil(w.cov,x,y)+a*.42,o=(Y*CW+X)*4;let r,g,bl;
    const xx=x+a*2.2,yy=y+b*2.2;if(c>.46&&bil(known,xx,yy)>.99){mask[Y*CW+X]=1;r=bil(R,xx,yy);g=bil(G,xx,yy);bl=bil(B,xx,yy);
      const e=bil(w.elev,x,y),sh=(e-bil(w.elev,x-.7,y-.7))*95+a*26+b*18-(c<.56?16:0);r+=sh;g+=sh;bl+=sh*.9}
    else{const d=clamp(bil(sd,x,y)/6),t=c>.33?1:0;r=60-46*d+t*44;g=148-72*d+t*30;bl=158-64*d+t*18;r+=b*9;g+=b*12;bl+=b*12}
    D[o]=r;D[o+1]=g;D[o+2]=bl;D[o+3]=255}
  cx.putImageData(im,0,0);
  // 川
  cx.lineCap=cx.lineJoin='round';cx.strokeStyle='#3b8fa0';const rc=mkc(CW,CH),rx=rc.getContext('2d');rx.lineCap=rx.lineJoin='round';rx.strokeStyle='#3d93a6';
  for(const P of w.rivers)for(const off of[-W,0,W]){rx.beginPath();P.forEach((p,k)=>{const x=(p[0]+off)*TS,y=p[1]*TS;if(!k)rx.moveTo(x,y);else{const q=P[k-1],mx=(x+(q[0]+off)*TS)/2,my=(y+q[1]*TS)/2;rx.quadraticCurveTo(mx+(p[1]-q[1])*1.6,my-(p[0]-q[0])*1.6,x,y)}});rx.lineWidth=2.6;rx.stroke()}
  cx.drawImage(rc,0,0);
  // 勢力図の画素 → マス（境界を自然にゆがめる）
  const PW=W*PS,PH=H*PS,pm=new Int32Array(PW*PH).fill(-1);
  for(let Y=0;Y<PH;Y++)for(let X=0;X<PW;X++){if(!mask[(Y*2+1)*CW+X*2+1])continue;const a=gn(wn,X*2,Y*2),b=gn(wm,X*2,Y*2);let x=Math.round((X+.5)/PS-.5+a*2),y=clamp(Math.round((Y+.5)/PS-.5+b*2.4),0,H-1);x=(x+W)%W;let i=y*W+x;
    if(!w.land[i]){i=clamp((Y/PS)|0,0,H-1)*W+((X/PS)|0);if(!w.land[i]){let f=-1;for(let k=0;k<8&&f<0;k++){const xx=(i%W+[0,1,-1,0,1,1,-1,-1][k]+W)%W,yy=(i/W|0)+[1,0,0,-1,1,-1,1,-1][k];if(yy>=0&&yy<H&&w.land[yy*W+xx])f=yy*W+xx}i=f}}
    pm[Y*PW+X]=i}
  // 山と木
  const deco=[],r=rng(w.seed+3);
  for(const i of w.L){const b=w.biome[i],x=i%W,y=i/W|0,z=r();if((b===9&&z<.42)||(w.elev[i]>.42&&z<.16))deco.push([x+.2+r()*.6,y+.5+r()*.4,b===1||w.temp[i]<2||w.elev[i]>.85?'mtS':'mt',1.5+r()*.8]);else if(b===3&&z<.13)deco.push([x+r(),y+r(),'pine',1+r()*.3]);else if(b===4&&z<.09)deco.push([x+r(),y+r(),'tree',1+r()*.3]);else if(b===8&&z<.16)deco.push([x+r(),y+r(),'palm',1.1+r()*.3]);else if(b===7&&z<.05)deco.push([x+r(),y+r(),'dune',1.2])}
  deco.sort((a,b)=>a[1]-b[1]);
  const pol=mkc(PW,PH);return{base:cv,pol,px:pol.getContext('2d'),pi:pol.getContext('2d').createImageData(PW,PH),pm,deco}}

function paintPolity(P,sim,view){
  const{pm,pi}=P,D=pi.data,PW=W*PS,PH=H*PS,{own,pop,tech,deg,K}=sim,C=sim.S.civs,col={};for(const k in C)col[k]=civRGB(C[k]);
  for(let o=0,X=0,Y=0;o<pm.length;o++,X++){if(X===PW){X=0;Y++}const i=pm[o],d=o*4;if(i<0){D[d+3]=0;continue}let r=0,g=0,b=0,a=0;
    if(view==='civ'){const c=own[i];
      if(c>=0&&col[c]){const q=col[c];r=q[0];g=q[1];b=q[2];a=118;const e=pm[X?o-1:o+PW-1],f=Y?pm[o-PW]:-1,h=pm[X<PW-1?o+1:o+1-PW],v=Y<PH-1?pm[o+PW]:-1;if((e>=0&&own[e]!==c)||(f>=0&&own[f]!==c)||(h>=0&&own[h]!==c)||(v>=0&&own[v]!==c)){r*=.55;g*=.55;b*=.55;a=235}}
      else if(pop[i]>0){r=206;g=70;b=38;a=34+70*Math.min(1,pop[i]/(K[i]+.01))*Math.min(1,pop[i]/1.2+.25)}}
    else if(view==='pop'){if(pop[i]>0){const t=clamp((Math.log10(pop[i])+1.3)/5);r=255;g=225-175*t;b=150-120*t;a=70+175*t}else{r=8;g=48;b=63;a=150}}
    else if(view==='tech'){if(pop[i]>0){const t=clamp(tech[i]/10);r=40+215*t;g=50+190*t;b=120+40*t;a=215}else{r=8;g=48;b=63;a=150}}
    else{const t=deg[i];r=t<.3?90+460*t:225;g=t<.3?175:175-200*(t-.3);b=70;a=pop[i]>0?205:70}
    D[d]=r;D[d+1]=g;D[d+2]=b;D[d+3]=a}
  P.px.putImageData(pi,0,0)}

// ---------- 小さな絵（64×64 の枠、足もとは y=58） ----------
const ART={
  mt(c){poly(c,'#8d7558',[4,58,30,12,60,58]);poly(c,'#5f4c3c',[30,12,60,58,34,58,38,38]);poly(c,'#a98f6d',[4,58,30,12,24,40])},
  mtS(c){ART.mt(c);poly(c,'#f7fbfb',[30,12,19,32,25,29,30,36,35,28,42,31]);poly(c,'#c9d8de',[30,12,42,31,35,28])},
  pine(c){c.fillStyle='#4b3524';c.fillRect(29,46,6,12);poly(c,'#2f6650',[32,8,50,48,14,48]);poly(c,'#21503f',[32,8,50,48,32,48])},
  tree(c){c.fillStyle='#5b4029';c.fillRect(29,42,6,16);disc(c,'#477f3e',32,28,19);disc(c,'#67a04e',27,23,12)},
  palm(c){c.fillStyle='#5b4029';c.fillRect(29,34,5,24);disc(c,'#1f6140',32,26,20);disc(c,'#2f8250',25,20,12);disc(c,'#2f8250',42,22,9)},
  dune(c){c.fillStyle='#cfae70';c.beginPath();c.moveTo(4,56);c.quadraticCurveTo(30,26,60,56);c.fill();c.fillStyle='#efd9a4';c.beginPath();c.moveTo(4,56);c.quadraticCurveTo(24,26,36,42);c.quadraticCurveTo(24,48,26,56);c.fill()},
  man(c){ // 洞窟画ふうの狩人
    c.strokeStyle='#5a1e10';c.fillStyle='#5a1e10';c.lineCap='round';c.lineWidth=5;disc(c,'#5a1e10',30,14,7);line(c,30,20,30,38);line(c,30,38,20,57);line(c,30,38,41,57);line(c,30,25,46,30);line(c,30,25,18,34);c.lineWidth=3;line(c,46,6,46,57);poly(c,'#5a1e10',[46,0,50,11,42,11])},
  c0(c){shadow(c);poly(c,'#b9814c',[8,56,28,18,46,56]);poly(c,'#8c5b33',[28,18,46,56,30,56]);poly(c,'#3d2413',[24,56,28,38,32,56]);poly(c,'#ff7a3d',[48,56,53,40,58,56]);poly(c,'#ffd568',[51,56,53,47,55,56])},
  c1(c){shadow(c);for(const[x,y,s]of[[18,40,1],[44,44,.9],[31,54,1.05]]){c.fillStyle='#d9b27c';c.fillRect(x-10*s,y-6,20*s,11);c.fillStyle='#b98d58';c.fillRect(x+2,y-6,10*s-2,11);poly(c,'#8a6432',[x-14*s,y-4,x,y-21*s,x+14*s,y-4]);poly(c,'#c0954f',[x-14*s,y-4,x,y-21*s,x-2,y-4])}},
  c2(c){shadow(c);[[6,46,52],[13,35,38],[20,24,24]].forEach(([x,y,w])=>{c.fillStyle='#e0b878';c.fillRect(x,y,w,12);c.fillStyle='#a87d48';c.fillRect(x+w*.62,y,w*.38,12)});c.fillStyle='#f2e2bb';c.fillRect(27,13,10,12);c.fillStyle='#7c5930';c.fillRect(29,26,6,32)},
  c3(c){shadow(c);poly(c,'#f4efe2',[5,26,32,9,59,26]);poly(c,'#cbbfa6',[32,9,59,26,32,26]);c.fillStyle='#b8533a';c.fillRect(6,26,52,4);c.fillStyle='#8f8470';c.fillRect(10,30,44,22);c.fillStyle='#fbf7ec';for(const x of[9,20,31,42,50])c.fillRect(x,30,5,22);c.fillStyle='#e4dcc8';c.fillRect(4,52,56,6)},
  c4(c){shadow(c);c.fillStyle='#b9b3a6';c.fillRect(12,32,40,26);c.fillStyle='#8b8579';c.fillRect(34,32,18,26);for(const x of[6,44]){c.fillStyle='#cfc9bb';c.fillRect(x,22,14,36);c.fillStyle='#8b8579';c.fillRect(x+8,22,6,36);poly(c,'#b5432c',[x-2,23,x+7,6,x+16,23])}c.fillStyle='#cfc9bb';c.fillRect(25,18,14,20);poly(c,'#d4573b',[22,19,32,2,42,19]);c.fillStyle='#3c2a1c';c.beginPath();c.arc(32,50,6,Math.PI,0);c.fillRect(26,50,12,8);c.fill()},
  c5(c){shadow(c);c.fillStyle='#ead9b4';c.fillRect(6,36,52,22);c.fillStyle='#c4ac7e';c.fillRect(38,36,20,22);disc(c,'#4b8f9c',32,30,13);disc(c,'#73b6bd',28,27,7);c.fillStyle='#ead9b4';c.fillRect(19,31,26,8);c.fillStyle='#caa24c';c.fillRect(30.500,6,3,13);poly(c,'#b5432c',[3,37,14,24,24,37]);poly(c,'#b5432c',[41,37,51,24,61,37]);c.fillStyle='#5c4630';for(const x of[11,22,32,44,52])c.fillRect(x-2,44,4,7)},
  c6(c){shadow(c);c.fillStyle='#8c4a38';c.fillRect(5,34,54,24);c.fillStyle='#673325';c.fillRect(38,34,21,24);for(const x of[5,19])poly(c,'#b4654c',[x,35,x,24,x+14,35]);for(const[x,h]of[[38,30],[49,24]]){c.fillStyle='#7a3c2d';c.fillRect(x,58-h-20,7,h+20);c.fillStyle='#e8ded0';c.fillRect(x,58-h-20,7,4)}c.globalAlpha=.75;disc(c,'#e9ecea',45,7,6);disc(c,'#e9ecea',56,5,8);c.globalAlpha=1;c.fillStyle='#ffd77d';for(const x of[10,20,30,42,51])c.fillRect(x,43,5,6)},
  c7(c){shadow(c);for(const[x,y,w,a,b]of[[6,28,13,'#9fc3cf','#6d95a4'],[20,8,13,'#d4e6ea','#8fb2bd'],[34,20,12,'#7fb0c0','#4f7f90'],[47,32,12,'#c7dde2','#87a8b3']]){c.fillStyle=a;c.fillRect(x,y,w,58-y);c.fillStyle=b;c.fillRect(x+w*.6,y,w*.4,58-y);c.fillStyle='#ffe39a';for(let k=y+5;k<53;k+=7)c.fillRect(x+2,k,3,3)}},
  c8(c){shadow(c);c.fillStyle='#e8f4f2';c.beginPath();c.moveTo(28,58);c.quadraticCurveTo(27,20,34,2);c.quadraticCurveTo(41,20,40,58);c.fill();c.fillStyle='#9fc9c8';c.beginPath();c.moveTo(34,58);c.lineTo(34,2);c.quadraticCurveTo(41,20,40,58);c.fill();for(const[x,r]of[[15,13],[51,11]]){c.fillStyle='#bfe9df';c.beginPath();c.arc(x,56,r,Math.PI,0);c.fill();c.fillStyle='#4f9d6b';c.beginPath();c.arc(x,56,r*.6,Math.PI,0);c.fill()}c.fillStyle='#ff5b3a';c.fillRect(27,34,14,3)},
  ruin(c){shadow(c);for(const[x,h]of[[10,22],[22,34],[35,15],[48,27]]){c.fillStyle='#c6bda9';c.fillRect(x,56-h,7,h);c.fillStyle='#8f8775';c.fillRect(x+4,56-h,3,h)}c.fillStyle='#aaa18d';c.fillRect(5,54,54,4);c.save();c.translate(29,24);c.rotate(-.25);c.fillRect(-10,-3,18,5);c.restore()},
  boat(c){poly(c,'#6b3f22',[8,42,56,42,46,54,17,54]);poly(c,'#fff8e6',[31,6,31,38,8,38]);poly(c,'#e7d3a6',[34,10,34,38,54,38]);c.fillStyle='#4a2b16';c.fillRect(31,4,3,39)},
  rocket(c){poly(c,'#ffb43d',[25,50,32,64,39,50]);c.fillStyle='#f7f7f2';c.beginPath();c.moveTo(24,50);c.quadraticCurveTo(20,18,32,0);c.quadraticCurveTo(44,18,40,50);c.fill();c.fillStyle='#c9d4d3';c.beginPath();c.moveTo(32,50);c.lineTo(32,0);c.quadraticCurveTo(44,18,40,50);c.fill();poly(c,'#ff5b3a',[24,34,12,52,24,50]);poly(c,'#ff5b3a',[40,34,52,52,40,50]);disc(c,'#2b7f96',32,23,5)},
  // 力のアイコン
  rain(c){disc(c,'#e9f4f4',23,24,13);disc(c,'#e9f4f4',40,22,15);c.fillStyle='#e9f4f4';c.fillRect(14,24,38,13);c.strokeStyle='#5cc0e0';c.lineWidth=5;c.lineCap='round';for(const x of[19,32,45])line(c,x,45,x-4,56)},
  idea(c){disc(c,'#ffd568',32,25,18);disc(c,'#fff0bd',26,20,7);c.fillStyle='#a9c8cf';c.fillRect(24,42,16,5);c.fillRect(26,49,12,5);c.fillStyle='#e0a93c';c.fillRect(25,34,14,7)},
  hero(c){poly(c,'#e0a93c',[8,50,6,18,20,32,32,10,44,32,58,18,56,50]);poly(c,'#ffd568',[8,50,6,18,20,32,32,10,32,50]);disc(c,'#ff5b3a',32,40,5)},
  guide(c){ART.boat(c)},
  peace(c){c.fillStyle='#f6faf7';c.beginPath();c.moveTo(6,36);c.quadraticCurveTo(22,40,30,28);c.quadraticCurveTo(28,10,46,6);c.quadraticCurveTo(42,18,48,24);c.lineTo(58,28);c.lineTo(48,32);c.quadraticCurveTo(42,50,22,48);c.fill();c.strokeStyle='#7fd6a4';c.lineWidth=4;line(c,55,30,60,46)},
  plague(c){disc(c,'#b98fd0',32,30,16);c.strokeStyle='#b98fd0';c.lineWidth=4;for(let k=0;k<8;k++){const a=k*Math.PI/4;line(c,32+15*Math.cos(a),30+15*Math.sin(a),32+24*Math.cos(a),30+24*Math.sin(a));disc(c,'#b98fd0',32+25*Math.cos(a),30+25*Math.sin(a),3.500)}disc(c,'#6f4788',27,26,4);disc(c,'#6f4788',38,34,5)},
  meteor(c){poly(c,'#ff8a3d',[58,2,30,26,46,42]);poly(c,'#ffd568',[50,10,30,30,40,38]);disc(c,'#7c5b4a',25,41,16);disc(c,'#a17c66',20,36,7);disc(c,'#573c30',31,47,4)}
};
function poly(c,f,p){c.fillStyle=f;c.beginPath();for(let k=0;k<p.length;k+=2)c.lineTo(p[k],p[k+1]);c.fill()}
function disc(c,f,x,y,r){c.fillStyle=f;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
function line(c,a,b,x,y){c.beginPath();c.moveTo(a,b);c.lineTo(x,y);c.stroke()}
function shadow(c){c.fillStyle='#1a2a1a55';c.beginPath();c.ellipse(36,57,28,6,0,0,7);c.fill()}
const sprC={};
function spr(name,px){const s=px<=22?24:px<=46?48:px<=90?96:160,k=name+s;if(!sprC[k]){const c=mkc(s,s),x=c.getContext('2d');x.scale(s/64,s/64);ART[name](x);sprC[k]=c}return sprC[k]}
const stage=t=>t<2?0:t<2.7?1:t<4?2:t<5?3:t<6?4:t<7?5:t<8?6:t<9.2?7:8;
