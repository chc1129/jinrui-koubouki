// 人類興亡記 — シミュレーション本体（画面には触れない）
const W=240,H=88,N=W*H;
const BIOME=['海','氷原','ツンドラ','針葉樹林','温帯の森','草原','サバンナ','砂漠','熱帯雨林','山地'];
const ERAS=['旧石器時代','火と言葉の時代','農耕時代','青銅器時代','鉄器時代','中世','大航海時代','産業時代','情報時代','宇宙時代','恒星間時代'];
// 1マス・肥沃度1あたりの養える人口（千人）と、1ステップの年数
const CAP=[.7,2,16,36,80,140,290,900,2700,3600,4200];
const YEARS=[2500,1150,95,25,15,15,8,2.9,1.2,1,1];
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v;
const lerpT=(T,t)=>{t=clamp(t,0,T.length-1);const i=Math.min(T.length-2,t|0);return T[i]+(T[i+1]-T[i])*(t-i)};

function rng(seed){let a=seed>>>0;const f=()=>{a=a+0x6D2B79F5>>>0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};f.get=()=>a;f.set=v=>{a=v>>>0};return f}
function noise3(seed){
  const h=(x,y,z)=>{let n=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,2147483647)^Math.imul(seed,1274126177);n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296};
  const s=t=>t*t*(3-2*t);
  const n=(x,y,z)=>{const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),a=s(x-X),b=s(y-Y),c=s(z-Z),m=(p,q,t)=>p+(q-p)*t;
    return m(m(m(h(X,Y,Z),h(X+1,Y,Z),a),m(h(X,Y+1,Z),h(X+1,Y+1,Z),a),b),m(m(h(X,Y,Z+1),h(X+1,Y,Z+1),a),m(h(X,Y+1,Z+1),h(X+1,Y+1,Z+1),a),b),c)};
  n.fbm=(x,y,z,o=4)=>{let v=0,a=.5,t=0;for(let i=0;i<o;i++){v+=a*n(x,y,z);t+=a;a*=.5;x*=2.03;y*=2.03;z*=2.03}return v/t};
  // 東西がつながる円筒座標
  n.map=(x,y,f,o)=>{const r=W/(2*Math.PI),t=x/r;return n.fbm(Math.cos(t)*r*f+50,Math.sin(t)*r*f+50,y*f+50,o)};
  return n}

// ---------- 世界をつくる ----------
const lonX=l=>(l+180)/1.5,latY=l=>(76-l)/1.5;
const RIDGES=[ // [高さ, 幅, 経度,緯度, ...]
 [1,2.6,73,35,80,31,88,28.5,96,29],[.8,3,82,34,92,34,100,33],[.75,1.6,68,37,76,41,84,43,92,46,98,50],[.9,1.5,-77,8,-79,-2,-76,-10,-69,-17,-68,-27,-70,-35,-72,-46],
 [.75,2.4,-150,62,-135,60,-122,52,-114,46,-108,40,-106,34],[.6,1.6,-104,28,-100,20,-92,15],[.7,1.2,6,45,12,47],[.5,1,20,48,25,46],[.65,1.2,40,43.5,47,42],[.6,1.6,45,37,51,32,57,29],
 [.5,1.2,60,66,59,56],[.5,1.3,7,61,15,67],[.6,1.8,38,13,39,8],[.45,1.5,36,0,35,-8,34,-15],[.5,1.2,-6,32,3,35],[.35,1.3,145,-18,151,-28,148,-36],[.45,1.6,120,58,135,60,145,65],[.55,1,137,36,139,37],[.35,1.2,29,-29,28,-31],[.5,1,138,-4,145,-6],[.3,1.2,-82,35,-76,41]];
const RIVERS={ナイル:[32,2,31,10,33,17,32,23,31,31],チグリス:[40,38,44,34,48,31],インダス:[73,33,70,28,68,25],ガンジス:[78,29,84,25.5,90,24],黄河:[102,36,109,39.5,111,35,118,37.5],長江:[99,29,106,29.5,113,30,121,31.5],メコン:[101,20,105,15,106,10.5],
 ドナウ:[10,48,19,47,24,44,29,45],ライン:[8,47.5,7,51],ヴォルガ:[36,57,46,56,46,49,48,46.5],ミシシッピ:[-95,46,-91,40,-90,35,-91,30],アマゾン:[-74,-5,-64,-4,-51,-1],ニジェール:[-9,11,-3,16.5,3,13,6,5],コンゴ:[26,-8,24,1,17,0,13,-6],ラプラタ:[-56,-19,-58,-27,-60,-33],オビ:[85,53,76,60,69,65],アムール:[118,50,128,49,138,51],マレー:[147,-36,140,-35],ザンベジ:[23,-15,30,-16,36,-18.5]};
const WET=[[115,28,13,8,.4],[80,18,10,10,.25],[108,12,14,12,.3],[-85,35,11,8,.35],[137,36,7,7,.35],[5,49,14,8,.25],[-60,-4,14,9,.3],[22,0,11,6,.25],[-58,-25,8,10,.3],[30,50,16,6,.1],[36,2,7,10,-.15],
 [5,24,34,9,-.7],[47,23,13,10,-.6],[58,33,10,6,-.4],[93,42,20,5,-.5],[62,43,13,6,-.4],[70,27,4,4,-.3],[130,-25,14,8,-.5],[20,-24,7,6,-.4],[-112,35,8,7,-.45],[-70,-23,3,8,-.5],[-68,-45,5,8,-.35],[-102,40,6,9,-.1],[90,33,12,4,-.3]];

// type: 'gen' = 乱数の大地（新しいゲームはすべてこれ）。'earth' と 'rand' は以前の保存データを開くためだけに残す
function buildWorld(type,seed){
  const n=noise3(seed|0),r=rng(seed*7+1),land=new Uint8Array(N),cov=new Float32Array(N),elev=new Float32Array(N),temp=new Float32Array(N),moist=new Float32Array(N),biome=new Uint8Array(N),fert=new Float32Array(N),river=new Uint8Array(N);
  const earth=type==='earth',rivers=[],gen=type==='gen';
  // 大地の性格：大陸の大きさ、陸の広さ、島の多さ、乾き具合、山の多さ
  const fr=gen?.02+r()*.026:.034,fl=gen?.27+r()*.15:.34,isl=gen?r()*.28:0,wet=gen?(r()-.5)*.24:0,hill=gen?.76+r()*.07:.8;
  if(earth){for(let i=0;i<N;i++)cov[i]=parseInt(EARTH[i],16)/15;
    for(const[x,y]of[[lonX(139.5),latY(36)],[lonX(136),latY(35)],[lonX(132),latY(34)],[lonX(140.5),latY(39)],[lonX(-175),latY(66)]])cov[(y|0)*W+(x|0)]=Math.max(cov[(y|0)*W+(x|0)],.7);
  }else{
    const v=new Float32Array(N);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const e=Math.abs(y-H/2)/(H/2);v[y*W+x]=n.map(x,y,fr,5)+isl*(n.map(x+900,y+300,.13,3)-.5)-.09*e**4}
    const t=[...v].sort((a,b)=>b-a)[N*fl|0];for(let i=0;i<N;i++)cov[i]=clamp(.5+(v[i]-t)*14)}
  for(let i=0;i<N;i++)land[i]=cov[i]>=.45?1:0;
  const nb=new Int32Array(N*8).fill(-1),L=[];
  for(let i=0;i<N;i++){const x=i%W,y=i/W|0;let k=0;for(let dy=-1;dy<2;dy++)for(let dx=-1;dx<2;dx++)if(dx||dy){const Y=y+dy;if(Y>=0&&Y<H){const j=Y*W+(x+dx+W)%W;nb[i*8+k]=land[j]?j:-1}k++}if(land[i])L.push(i)}
  // 海岸からの距離
  const dist=new Int16Array(N).fill(-1);let q=[];for(const i of L){for(let k=0;k<8;k++)if(nb[i*8+k]<0){dist[i]=1;q.push(i);break}}
  for(let a=0;a<q.length;a++){const i=q[a];for(let k=0;k<8;k++){const j=nb[i*8+k];if(j>=0&&dist[j]<0){dist[j]=dist[i]+1;q.push(j)}}}
  const near=(px,py,ax,ay,bx,by)=>{const dx=bx-ax,dy=by-ay,t=clamp(((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy||1));return Math.hypot(px-ax-t*dx,py-ay-t*dy)};
  for(const i of L){const x=i%W,y=i/W|0;
    if(earth){for(const R of RIDGES){for(let k=2;k+3<R.length;k+=2){const d=near(x+.5,y+.5,lonX(R[k]),latY(R[k+1]),lonX(R[k+2]),latY(R[k+3]));elev[i]=Math.max(elev[i],R[0]*clamp(1.35-d/R[1]))}}elev[i]+=.18*n.map(x,y,.16,3)}
    else{const g=1-Math.abs(n.map(x+400,y+90,.05,4)*2-1);elev[i]=clamp((g-hill)*5)*clamp(dist[i]/3)+.15*n.map(x,y,.16,3)}
    const lat=76-(y+.5)*1.5,lon=(x+.5)*1.5-180,a=Math.abs(lat);
    let T=28-.0075*a*a-elev[i]*12,m=lerpT(gen?[.84,.6,.24,.3,.56,.6,.5,.4]:[.85,.62,.34,.4,.58,.6,.5,.4],(gen?Math.abs(a+(n.map(x+150,y+500,.05,2)-.5)*44):a)/10)+(n.map(x+70,y+33,.11,3)-.5)*(gen?.75:.5)+wet;
    if(earth){for(const[X,Y,rx,ry,v]of WET){const d=((lon-X)/rx)**2+((lat-Y)/ry)**2;if(d<1.6)m+=v*clamp((1.6-d)*1.2)}
      T+=6*clamp(1.5-Math.hypot((lon-10)/24,(lat-56)/16))-4*clamp(1.4-Math.hypot((lon-115)/45,(lat-64)/12))-5*clamp(1.4-Math.hypot((lon+85)/35,(lat-62)/14));
      if(lon>-60&&lon<-18&&lat>60)T=-25}
    temp[i]=T;moist[i]=m;
    biome[i]=T<-16?1:elev[i]>.62?9:T<-4?2:T<4?3:m<.2?7:T>22.5?(m>.72?8:m>.5&&!earth?6:6):m>.55?4:5}
  const mark=(x,y)=>{x=(Math.round(x-.5)+W)%W;y=Math.round(y-.5);const i=y*W+x;if(land[i]){river[i]=1}};
  if(earth)for(const k in RIVERS){const p=RIVERS[k],P=[];for(let a=0;a<p.length;a+=2)P.push([lonX(p[a]),latY(p[a+1])]);rivers.push(P);for(let a=0;a+1<P.length;a++)for(let t=0;t<=1;t+=.05)mark(P[a][0]+(P[a+1][0]-P[a][0])*t,P[a][1]+(P[a+1][1]-P[a][1])*t)}
  else{const src=L.filter(i=>dist[i]>=5&&temp[i]>0).sort((a,b)=>elev[b]+dist[b]*.05-elev[a]-dist[a]*.05),S=[];
    for(const s of src){if(S.length>=16)break;if(S.some(o=>Math.hypot(o%W-s%W,(o/W|0)-(s/W|0))<13))continue;S.push(s);const P=[];let i=s,px=i%W;
      for(let g=0;g<60;g++){const x=i%W;let X=x;while(X-px>W/2)X-=W;while(px-X>W/2)X+=W;px=X;P.push([X+.5,(i/W|0)+.5]);river[i]=1;if(dist[i]===1)break;let b=-1,bd=1e9;for(let k=0;k<8;k++){const j=nb[i*8+k];if(j>=0&&!river[j]){const d=dist[j]+r()*.8;if(d<bd){bd=d;b=j}}}if(b<0)break;i=b}
      rivers.push(P)}}
  const BF=[0,0,.05,.17,.78,.8,.52,.05,.4,.16];
  for(const i of L){fert[i]=BF[biome[i]]*(.75+.5*n.map(i%W+20,i/W|0,.2,2));if(river[i]&&biome[i]!==1)fert[i]=Math.max(fert[i],temp[i]>8?1.05:.5)+.1}
  // 誕生の地
  let origin=earth?(latY(4)|0)*W+(lonX(36)|0):-1;
  if(!earth){const seen=new Int32Array(N);let id=0,big=0,bs=0;for(const s of L)if(!seen[s]){id++;const Q=[s];seen[s]=id;for(let a=0;a<Q.length;a++)for(let k=0;k<8;k++){const j=nb[Q[a]*8+k];if(j>=0&&!seen[j]){seen[j]=id;Q.push(j)}}if(Q.length>bs){bs=Q.length;big=id}}
    const c=L.filter(i=>seen[i]===big&&temp[i]>20&&fert[i]>.35&&dist[i]>2);origin=(c.length?c:L.filter(i=>seen[i]===big&&fert[i]>.3))[r()*(c.length||1)|0]||L[0]}
  // 短い海を越えられる先
  const hop={};for(const i of L)if(dist[i]===1){const a=[],x=i%W,y=i/W|0;for(let dy=-4;dy<5;dy++)for(let dx=-5;dx<6;dx++){const Y=y+dy,d=Math.hypot(dx,dy);if(Y<0||Y>=H||d<1.9||d>5)continue;const j=Y*W+(x+dx+W)%W;if(land[j]&&dist[j]===1)a.push(j)}if(a.length)hop[i]=a}
  // 氷期にあったベーリングの陸橋
  if(earth){const A=L.filter(i=>dist[i]===1&&(i/W|0)>=4&&(i/W|0)<=9&&i%W>=226),B=L.filter(i=>dist[i]===1&&(i/W|0)>=4&&(i/W|0)<=10&&i%W<=16);for(const a of A)for(const b of B)if(W+b%W-a%W<19)(hop[a]=hop[a]||[]).push(b)}
  // 大きな陸のかたまり（人々が初めて着いたときに年表へ残す）
  const isle=new Int16Array(N).fill(-1),masses=[];if(gen)for(const s of L)if(isle[s]<0){const id=masses.length,Q=[s];isle[s]=id;for(let a=0;a<Q.length;a++)for(let k=0;k<8;k++){const j=nb[Q[a]*8+k];if(j>=0&&isle[j]<0){isle[j]=id;Q.push(j)}}masses.push({n:Q.length,Q})}
  const lands=masses.filter((m,k)=>m.n>=60&&k!==isle[origin]).sort((a,b)=>b.n-a.n).slice(0,6);
  return{type,seed,lands,land,cov,elev,temp,biome,fert,river,rivers,nb,L,dist,hop,coast:L.filter(i=>dist[i]===1&&fert[i]>.1),origin}}

// ---------- 名前 ----------
const SYL=[['ア','ケ','メ','テ','ヌ','セ','ラ','ホ','トゥ','ネブ'],['ウル','ニ','シャ','バ','ラガ','アッ','エラ','マル','キシ','ドゥ'],['ヴァ','マガ','カー','シュ','ラジ','ダ','パタ','ナン','ガ','リヤ'],['シン','リャ','ホウ','カン','エン','ソ','トウ','ギ','ロン','シュウ'],['ヘラ','アル','ロー','テウ','ガリ','コリ','ノル','レオ','ブリ','ダキ'],['テノ','ク','マヤ','チチ','トル','ワリ','チャン','ティワ','ナス','ミト'],['カネ','マリ','ソン','ガナ','ズル','ベニ','ルバ','ンド','アク','オヨ'],['ヤマ','ハヤ','ツク','アス','ミナ','カラ','イズ','タカ','ヒム','サキ']];
const END=['ス','ン','ム','ラ','ナ','ド','ール','ト','リア','カ','シュ','ロス'];
function region(i){const lon=(i%W+.5)*1.5-180,lat=76-((i/W|0)+.5)*1.5;return lon<-30?5:lon>127&&lat>28&&lat<50?7:lon>92?3:lon>62?2:lat<20&&lon<52?6:lon>36?1:lat>34?4:0}

// ---------- 歴史の岐路 ----------
// fx(S,sim,civ) で効果を与える。civ は関係する文明（なければ null）
const CHOICES=[
 {id:'fire',when:s=>s.top>.35,t:'火を手にした夜',d:'稲妻が落とした火を、ある群れが消さずに持ち帰った。炎を囲む人々は、この力を何に使うだろうか。',o:[
  ['食べ物を焼く','子が多く育ち、人口が増えやすくなる',s=>{s.mod.grow*=1.25}],['寒さをしのぐ','寒い土地へ早くから広がれる',s=>{s.mod.cold+=8}],['野に放って狩る','獲物は増えるが、土地が少し疲れる',s=>{s.mod.cap*=1.08;s.mod.deg*=1.2}]]},
 {id:'art',when:s=>s.top>1.25,t:'洞窟の壁の前で',d:'長い冬、手の空いた者たちがいる。赤い土と、削りかけの石と、編みかけの葦がそこにある。',o:[
  ['壁に物語を描く','人々の結びつきが強まり、社会が崩れにくい',s=>{s.mod.stab+=.07}],['石を磨きつづける','道具が進み、技術の伸びが早まる',s=>{s.mod.tech*=1.1}],['葦の舟を編む','海を越えて島や大陸へ渡りやすくなる',s=>{s.mod.sea*=3}]]},
 {id:'farm',when:s=>s.top>2.12,t:'最初の種まき',d:'こぼれた穀物が、次の年に芽を出した。人々は歩くのをやめ、土地に根を下ろそうとしている。',o:[
  ['水路を掘る','収穫は大きく増えるが、土地が疲れやすい',s=>{s.mod.cap*=1.18;s.mod.deg*=1.6}],['畑を休ませる','収穫はそのままで、土地が長もちする',s=>{s.mod.deg*=.55}],['家畜と歩く','草原の民が増え、技と作物が広く伝わる',s=>{s.mod.diff*=1.8}]]},
 {id:'write',when:s=>s.top>3.1&&s.n>1,t:'粘土板に刻むもの',d:'都市の倉が大きくなり、覚えきれないことが増えた。書記たちが、最初に何を刻むべきかと問う。',o:[
  ['掟を刻む','国が安定する。格差の広がりも遅くなる',s=>{s.mod.stab+=.05;s.mod.ineq*=.85}],['取引を刻む','交易が盛んになり、技術が早く伝わる',s=>{s.mod.tech*=1.07;s.mod.diff*=1.4}],['王の武勲を刻む','国は大きく広がるが、戦も増える',s=>{s.mod.limit*=1.3;s.mod.war*=1.35}]]},
 {id:'faith',when:s=>s.top>4.15&&s.n>1,t:'人は何を信じるか',d:'隊商路の交わる町で、いくつもの教えが出会った。',o:[
  ['ひとつの教えに集う','国の結束が強まるが、異なる国との争いが増える',s=>{s.mod.stab+=.09;s.mod.war*=1.3}],['教えを共存させる','争いが減り、平和が続きやすい',s=>{s.mod.war*=.65}],['すべてを疑う','技術が早く進むが、人々はまとまりにくい',s=>{s.mod.tech*=1.14;s.mod.stab-=.04}]]},
 {id:'sea',when:s=>s.top>6.1,t:'水平線の向こう',d:'外洋に耐える船ができた。港には船乗りと商人と兵が集まり、出航の命を待っている。',o:[
  ['商人を乗せる','遠い地とも交易し、世界の技術の差が縮まる',s=>{s.mod.diff*=1.7}],['兵を乗せる','海外へ領土が広がるが、戦が増える',s=>{s.mod.limit*=1.35;s.mod.war*=1.5;s.mod.sea*=2}],['学者を乗せる','発見が技術を押し上げる',s=>{s.mod.tech*=1.12}]]},
 {id:'coal',when:s=>s.top>7.08,t:'黒い石が燃える',d:'蒸気の機械が、百人分の仕事をこなしはじめた。煙突の列が空を覆っていく。',o:[
  ['煙突を増やす','生産も人口も急に伸びるが、大気が早く温まる',s=>{s.mod.tech*=1.15;s.mod.cap*=1.1;s.mod.co2*=1.5}],['働く者を守る','格差が広がりにくくなり、国が長く続く',s=>{s.mod.ineq*=.55}],['煙に税をかける','伸びは鈍るが、温暖化を抑えられる',s=>{s.mod.tech*=.95;s.mod.co2*=.5}]]},
 {id:'atom',when:s=>s.top>8.06,t:'原子の光',d:'砂漠に二つ目の太陽が昇った。居合わせた者は誰も、しばらく口をきかなかった。',o:[
  ['互いに持ち、にらみ合う','戦は減るが、起きたときは破滅的になる',s=>{s.mod.war*=.45;s.mod.nuke*=1.3}],['世界で管理する','核戦争の危険が大きく下がる。技術の伸びは少し鈍る',s=>{s.mod.nuke*=.2;s.mod.tech*=.95}],['電気に変える','温暖化が緩むが、核戦争の危険は残る',s=>{s.mod.co2*=.6}]]},
 {id:'warm',when:s=>s.warm>1.3,t:'海が上がってくる',d:'氷が解け、収穫の時期がずれ、沿岸の町が水につかりはじめた。',o:[
  ['燃やすのをやめる','温暖化が収まっていくが、しばらく経済が痛む',(s,m)=>{s.mod.co2*=.25;for(const c of m.civs())c.stab-=.08}],['堤と新しい作物で備える','気温は上がるが、食料の被害が小さくなる',s=>{s.mod.adapt*=.5}],['空に鏡を浮かべる','すぐに冷えるが、冷えすぎて不作になるかもしれない',(s,m)=>{s.warm*=.35;if(m.r()<.4){s.cool=30;m.log('空の鏡が効きすぎ、冷夏が続く','bad',-1,1)}}]]},
 {id:'ship',when:s=>s.top>9.05,t:'船をつくる',d:'太陽の外へ出る船の設計図が完成した。建造には、一つの文明が何世代もかける必要がある。',o:[
  ['持てる力をすべて注ぐ','恒星船の建造が早まるが、社会の負担も重い',s=>{s.mod.ship*=1.6;s.mod.stab-=.08}],['まず地球を癒やす','土地と気候が回復し、建造はゆっくり進む',s=>{s.mod.deg*=.3;s.mod.co2*=.1;s.warm*=.6;s.mod.ship*=.8}],['世界でいっしょにつくる','戦が減り、どの国が倒れても建造が失われにくい',s=>{s.mod.war*=.5;s.mod.nuke*=.5;s.mod.share=1}]]},
 // くり返し起きるもの
 {id:'dusk',rep:140,pick:(s,m)=>m.civs().find(c=>c.stab<.42&&c.cells>70&&s.tick-c.bt>40),t:c=>`${c.full}の黄昏`,d:c=>`かつて繁栄した${c.full}が揺らいでいる。${m_why(c)}都の広場には、不満を抱えた人々が集まっている。`,o:[
  ['富を分けなおす','格差を縮めて立て直す。領土の端は離れていく',(s,m,c)=>{c.ineq*=.3;c.stab=.62;m.shed(c,.25)}],['平和に国を分ける','いくつかの国に分かれ、文化と技術を残す',(s,m,c)=>m.split(c,true)],['成り行きにまかせる','導きの力を30得る。国の運命は誰にもわからない',s=>{s.energy=Math.min(100,s.energy+30)}]]},
 {id:'plague',rep:160,pick:(s,m)=>s.plagueN===60&&m.civs()[0],t:()=>'黒い船が着いた',d:()=>'港から始まった病が、街道に沿って広がっている。医者たちは手を尽くしたが、もう薬草がない。',o:[
  ['門を閉ざす','死者は減るが、国々の暮らしが苦しくなる',(s,m)=>{s.mod.pl=.45;for(const c of m.civs())c.stab-=.05}],['病を調べつくす','いまの死者は減らないが、のちの疫病に強くなる',s=>{s.mod.med*=.6}],['ともに祈る','人々の結びつきが強まる',(s,m)=>{for(const c of m.civs())c.stab=Math.min(1,c.stab+.1)}]]}
];
function m_why(c){return c.ineq>.55?'富は一部の者に集まりすぎた。':c.over>1.15?'広げすぎた領土に、命令が届かない。':c.deg>.35?'畑はやせ、収穫が年々減っている。':c.war?'長い戦が、若者と財を奪った。':'古い仕組みが、時代に合わなくなった。'}

// ---------- シミュレーション ----------
const POWERS=[
 {id:'rain',n:'恵みの雨',c:18,d:'周りの土地を癒やし、しばらく豊作にする'},
 {id:'idea',n:'ひらめき',c:30,d:'周りの人々の技術を進める'},
 {id:'hero',n:'英雄の誕生',c:28,d:'その文明を立て直し、黄金期へ導く'},
 {id:'guide',n:'旅立ち',c:12,d:'人のいない土地へ、最初の民を渡らせる'},
 {id:'peace',n:'停戦',c:20,d:'その文明の戦をすべて終わらせる'},
 {id:'plague',n:'疫病',c:15,d:'人の多い土地に病を広める'},
 {id:'meteor',n:'隕石',c:40,d:'一帯を焼き払い、冷たい夏を招く'}];

function makeSim(type,seed,saved){
  const w=buildWorld(type,seed),{L,nb,fert,temp,hop}=w,r=rng(seed*31+5);
  const pop=new Float32Array(N),tech=new Float32Array(N),own=new Int32Array(N).fill(-1),deg=new Float32Array(N),K=new Float32Array(N),boon=new Uint8Array(N),inf=new Uint8Array(N),imm=new Uint8Array(N);
  let S={tick:0,year:-300000,top:0,ever:0,energy:60,pop:0,peak:0,peakYear:0,n:0,next:0,civs:{},past:[],wars:{},truce:{},cities:[],log:[],hist:[],done:{},warm:0,nat:0,cool:0,winter:0,ship:0,shipBy:-1,won:0,dead:0,plagueN:0,plagueAt:0,nukes:0,born:0,pending:null,seen:{},
    mod:{grow:1,cold:0,cap:1,deg:1,stab:0,tech:1,sea:1,diff:1,ineq:1,limit:1,war:1,co2:1,nuke:1,ship:1,adapt:1,med:1,pl:1,share:0}};
  const fx=[]; // 画面演出用 {k,i}
  const civs=()=>Object.values(S.civs).sort((a,b)=>b.pop-a.pop);
  const log=(t,k='',i=-1,big=0)=>{S.log.push({y:S.year,t,k,i,big});if(S.log.length>260){const x=S.log.findIndex(e=>!e.big);S.log.splice(x<0||x>200?0:x,1)}};
  const key=(a,b)=>a<b?a+'|'+b:b+'|'+a;
  const atWar=(a,b)=>S.wars[key(a,b)]!==undefined;
  const dXY=(a,b)=>{let dx=Math.abs(a%W-b%W);if(dx>W/2)dx=W-dx;return Math.hypot(dx,(a/W|0)-(b/W|0))};
  const around=(i,R,f)=>{const x=i%W,y=i/W|0;for(let dy=-R;dy<=R;dy++)for(let dx=-R;dx<=R;dx++)if(dx*dx+dy*dy<=R*R+1){const Y=y+dy;if(Y>=0&&Y<H){const j=Y*W+(x+dx+W)%W;if(w.land[j])f(j,Math.hypot(dx,dy))}}};
  function name(i){const A=SYL[w.type==='earth'?region(i):(i%W/40|0)+((i/W|0)>44?2:0)],used=new Set([...S.past,...Object.values(S.civs)].map(c=>c.name));for(let k=0;k<30;k++){const a=A[r()*A.length|0];let b=r()<.4?A[r()*A.length|0]:'';if(b===a)b='';const n=a+b+END[r()*END.length|0];if(!used.has(n)&&n.length<7)return n}return A[0]+END[r()*9|0]+'・'+(S.next%90+2)}
  function title(c){const t=c.tech,s=c.cells;const g=t<3?(s>14?'王国':'の都'):t<5?(s>70?'帝国':c.trait===1?'都市同盟':'王国'):t<7?(s>130?'帝国':c.trait===1?'商業共和国':c.trait===3?'教国':'王国'):t<9?(s>260?'連邦':c.trait===2?'人民国':c.trait===0?'王国':'共和国'):(s>260?'惑星連合':'共同体');c.full=c.name+g}
  const limit=c=>(16+11*Math.max(0,c.tech-2)**2.05)*S.mod.limit*(c.trait===2?1.25:1);
  function found(i,t,parent,col){
    const id=S.next++,c={id,name:name(i),hue:(id*137.5+(seed%360))%360,lum:[46,58,38][id%3],cap:i,tech:t,cells:0,pop:0,stab:.75,ineq:.05+r()*.1,ir:.0019+r()*.0034,trait:r()*4|0,bt:S.tick,by:S.year,gold:0,peak:0,pc:0,over:0,deg:0,war:0,food:1,con:{},era:t|0};
    S.civs[id]=c;S.born++;own[i]=id;title(c);if(!S.cities.some(q=>q.i===i))S.cities.push({i,b:S.tick,r:0});return c}
  function bury(c,why,by){
    S.past.push({id:c.id,name:c.name,full:c.pf||c.full,hue:c.hue,lum:c.lum,bt:c.bt,by:c.by,dt:S.tick,dy:S.year,peak:c.peak,pc:c.pc,why,by2:by||''});
    delete S.civs[c.id];for(const k in S.wars)if(k.split('|').includes(''+c.id))delete S.wars[k];if(S.shipBy===c.id){S.shipBy=-1;S.ship*=S.mod.share?.95:.55}}
  function mine(c){return L.filter(i=>own[i]===c.id)}
  function shed(c,f){const m=mine(c).sort((a,b)=>dXY(b,c.cap)-dXY(a,c.cap));for(let k=0;k<m.length*f;k++)own[m[k]]=-1}
  function split(c,soft){
    const m=mine(c),n=Math.min(4,2+(m.length/90|0)),seeds=[c.cap];
    const cs=S.cities.filter(q=>own[q.i]===c.id&&q.i!==c.cap).map(q=>q.i).sort(()=>r()-.5).concat(m.slice().sort((a,b)=>pop[b]-pop[a]).slice(0,40));
    for(const i of cs){if(seeds.length>=n)break;if(seeds.every(s=>dXY(s,i)>4))seeds.push(i)}
    if(seeds.length<2)return false;
    const old=c.full,kids=seeds.slice(1).map(i=>{const k=found(i,c.tech-(soft?0:.08),c.id);k.stab=.66;k.ineq=c.ineq*.35;return k});
    for(const i of m){let b=0,bd=1e9;seeds.forEach((s,k)=>{const d=dXY(s,i)+(i*7919%13)/9;if(d<bd){bd=d;b=k}});if(b)own[i]=kids[b-1].id;if(!soft)pop[i]*=.9}
    c.ineq*=.4;c.stab=.6;c.pc=Math.max(c.pc,c.cells);for(const k of kids)S.truce[key(c.id,k.id)]=S.tick+50;
    log(soft?`${old}は話し合いで${seeds.length}つの国に分かれた`:`${old}が分裂。${kids.map(k=>k.name).join('、')}が独立した`,soft?'':'bad',c.cap,c.pop>3000?1:0);fx.push({k:'break',i:c.cap});return true}
  function collapse(c){
    const m=mine(c),hi=c.tech>7,f=hi?.78:.62;for(const i of m){own[i]=-1;pop[i]*=f+r()*.15;tech[i]=Math.max(Math.min(tech[i],1.5),tech[i]-(hi?.25:.3)-r()*.2);deg[i]*=.8}
    log(`${c.full}が崩壊した。${m_why(c)}`,'bad',c.cap,1);fx.push({k:'break',i:c.cap});bury(c,c.ineq>.55?'格差':c.over>1.15?'拡大しすぎ':c.deg>.35?'土地の荒廃':c.war?'戦争':'混乱')}
  function declare(a,b){S.wars[key(a.id,b.id)]=S.tick;if(a.pop+b.pop>S.pop*.13)log(`${a.full}が${b.full}に戦をしかけた`,'war',b.cap,0);fx.push({k:'war',i:b.cap})}
  const might=c=>Math.sqrt(c.pop+1)*1.75**c.tech*(.35+c.stab)*(c.trait===2?1.25:1)*(c.gold?1.3:1)/(.6+Math.max(.4,c.over));
  function startPlague(i){inf[i]=7;S.plagueN=60;S.plagueAt=S.tick;S.mod.pl=1;log(`${placeName(i)}で疫病が発生した`,'bad',i,1);fx.push({k:'plague',i})}
  function placeName(i){return own[i]>=0?S.civs[own[i]].name:BIOME[w.biome[i]]+'の集落'}
  function nuke(a,b){S.nukes++;for(const c of[a,b]){for(const i of mine(c))if(r()<.34||i===c.cap){pop[i]*=.25;deg[i]=Math.min(1,deg[i]+.35);if(r()<.2||i===c.cap)fx.push({k:'nuke',i})}c.stab*=.35;c.tech-=.45;for(const i of mine(c))tech[i]=Math.min(tech[i],c.tech)}S.winter=28;delete S.wars[key(a.id,b.id)];S.truce[key(a.id,b.id)]=S.tick+90;log(`${a.name}と${b.name}のあいだで核戦争が起きた。灰が空を覆い、核の冬が来る`,'bad',b.cap,1)}

  function step(){
    if(S.dead)return;const M=S.mod;S.tick++;const dy=S.top<2?clamp(lerpT([-298000,-72000,-9500],S.top)-S.year,60,4000)*(.6+r()*.5):lerpT(YEARS,S.top);S.year+=S.top<2?Math.round(dy/10)*10:Math.max(1,Math.round(dy));
    // 気候
    const ice=S.year<-11000?-.55-.45*Math.sin(S.year/16000):0;S.nat+=((ice+(S.cool>0?-.9:0))-S.nat)*.15;if(S.cool)S.cool--;if(S.winter)S.winter--;
    if(S.top>2.5&&!S.cool&&r()<.0035){S.cool=12+r()*22|0;log('冷たい夏が続き、各地で不作となった','bad',-1,0)}
    if(S.top>.93&&!S.seen.vol&&S.top<2){S.seen.vol=1;S.cool=14;for(const i of L)pop[i]*=.3+r()*.25;log('巨大火山が噴火し、空が何年も曇った。人類は大きく数を減らした','bad',-1,1)}
    let em=0;for(const k in S.civs){const c=S.civs[k];if(c.tech>6.8)em+=c.pop*(c.tech<9?Math.min(1,(c.tech-6.8)*1.2):Math.max(.03,1-(c.tech-9)*2.2))}
    S.warm=clamp(S.warm+em/1e6*.016*M.co2-S.warm*.0025,0,6);
    const hot=Math.max(0,S.warm-.8),cf=clamp(1-.085*hot**1.4*M.adapt,.15)*(1+.13*S.nat)*(S.winter?.55:1);
    for(const k in S.civs){const c=S.civs[k];c._c=0;c._p=0;c._d=0;c._f=0;c.coast=-1}
    let tot=0,top=0,infN=0;const n=L.length,o0=r()*n|0,step7=1;
    for(let q=0;q<n;q++){
      const i=L[(q+o0)%n];let p=pop[i];if(p<=0){if(deg[i])deg[i]=Math.max(0,deg[i]-.003);continue}
      let t=tech[i];const o=own[i],c=o>=0?S.civs[o]:null;
      // 養える人口
      const tol=-2-t*7-M.cold+(t<1?10:0),T=temp[i]+S.nat*3+hot*.8,coldF=T>=tol?1:clamp(1-(tol-T)/12,.04);
      let k=fert[i]*lerpT(CAP,t)*(1-.72*deg[i])*cf*coldF*M.cap;if(boon[i]){k*=1.5;boon[i]--}if(c){if(i===c.cap)k*=3.2;if(c.trait===0)k*=1.08}K[i]=k;
      const g=(t<2.2?.34:.085)*M.grow;if(p<k)p+=g*p*(1-p/k);else p-=(p-k)*.13;
      // 土地の疲れ
      if(t>=2){const use=p/(k+.01);deg[i]=clamp(deg[i]+(t<8.5?.0021:.0006)*M.deg*use*(.4+t*.1)-.0013*(1+deg[i])-(t>8.5?.002:0),0,.95)}
      // 疫病
      if(inf[i]){infN++;p*=1-(t>8?.02:.075)*M.pl*M.med;if(--inf[i]===0)imm[i]=90;for(let z=0;z<2;z++){const j=nb[i*8+(r()*8|0)];if(j>=0&&!inf[j]&&!imm[j]&&pop[j]>1.5&&r()<.5*(t>8?.5:1))inf[j]=7}if(r()<.012&&S.cities.length){const j=S.cities[r()*S.cities.length|0].i;if(!imm[j]&&!inf[j]&&pop[j]>2)inf[j]=7}}else if(imm[i])imm[i]--;
      // 移動と伝播
      if(t<3.2&&!c&&p>k*.18&&k>.015)for(let z=0;z<8;z++){const j=nb[i*8+z];if(j>=0&&pop[j]<=0&&fert[j]>.03&&temp[j]>tol-9&&r()<.085+.095*t&&p>.01){const mv=p*.2;p-=mv;pop[j]=Math.max(mv,fert[j]*lerpT(CAP,t)*.25,.015);tech[j]=t}}
      let j=nb[i*8+(r()*8|0)];if(t<3.5)for(let z=0;z<3&&(j<0||pop[j]>0);z++)j=nb[i*8+(r()*8|0)];
      if(j>=0){
        if(pop[j]<=0){if(k>.02&&p>k*.2&&fert[j]>.03&&r()<.95){const f=fert[j]*lerpT(CAP,t);if(temp[j]>tol-9&&f>.03){const mv=p*(t<2.2?.42:.24);p-=mv;pop[j]=mv;tech[j]=t;if(c)own[j]=o}}}
        else{if(K[j]>0&&p/k>pop[j]/K[j]+.15){const mv=p*.02;p-=mv;pop[j]+=mv}
          if(tech[j]<t&&own[j]<0)tech[j]+=(t-tech[j])*.035*M.diff}
        if(c){const oj=own[j];
          if(oj<0){if(pop[j]>0&&c._over<1.7&&r()<(.1+.16*c.stab)){own[j]=o}}
          else if(oj!==o){const e=S.civs[oj];c.con[oj]=S.tick;
            if(atWar(o,oj)){const a=might(c)*(.5+r()),b=might(e)*(.5+r())*(j===e.cap?2.2:1.12);if(a>b&&r()<.42){own[j]=o;pop[j]*=.86;e.stab-=.005;if(r()<.12)fx.push({k:'fight',i:j});
              if(j===e.cap){e.stab-=.2;const m=mine(e);if(!m.length){}else{e.cap=m.reduce((a,b)=>pop[b]>pop[a]?b:a)}if(!(e.sack>S.tick)&&e.peak>S.pop*.03){e.sack=S.tick+60;log(`${c.name}が${e.name}の都を攻め落とした`,'war',j,0)}}}else p*=.995}}}
      }
      const H_=hop[i];
      if(H_&&p>k*.35&&t>.55&&r()<(t<3?.07:.03)*M.sea*(1+t*.5)){const h=H_[r()*H_.length|0];if(pop[h]<=0&&fert[h]>.03&&temp[h]>tol-9){pop[h]=p*.15;p*=.85;tech[h]=t;if(c)own[h]=o}else if(own[h]>=0&&c&&own[h]!==o)c.con[own[h]]=S.tick}
      if(c){
        t+=(c.tech-t)*.07;c._c++;c._p+=p;c._d+=deg[i];c._f+=p>k*1.12?1:0;if(H_||w.dist[i]===1)if(r()<.1||c.coast<0)c.coast=i}
      else{const sp=t<2?1:t<2.7?.55:.12;t+=.0112*sp*(temp[i]>11&&temp[i]<24.5?1.22:1)*(.35+fert[i]*.75)*(.5+r())*M.tech*Math.min(1,p/k);
        // 文明のはじまり
        if(t>2.25&&p>k*.5){const s=fert[i]*(w.river[i]?1.6:.75);if(s>.72&&S.n<26&&r()<.0022*s*(S.n<4?3:1)*(t>3?.6:1)){let ok=1;around(i,4,j=>{if(own[j]>=0)ok=0});if(ok){const c=found(i,t,-1);c._c=1;c._p=p;c._d=c._f=0;if(S.born===1){log(`最初の文明、${c.full}が生まれた`,'good',i,1);c.gold=30}else if(S.n<14)log(`${c.full}が興った`,'good',i,0);fx.push({k:'birth',i})}}}}
      if(p<.006){p=0;if(c&&c.cap!==i)own[i]=-1}
      tech[i]=t;pop[i]=p;tot+=p;if(t>top&&p>.1)top=t}
    S.pop=tot;if(tot>S.peak){S.peak=tot;S.peakYear=S.year}
    // 文明ごとの処理
    let cn=0;const list=Object.values(S.civs);
    for(const c of list){if(!S.civs[c.id])continue;
      if(!c._c){const k=Object.keys(S.wars).find(k=>k.split('|').includes(''+c.id)),b=k&&S.civs[k.split('|').find(x=>x!=c.id)];log(b?`${c.full}は${b.full}に征服され、滅びた`:`${c.full}は歴史から姿を消した`,'bad',c.cap,c.peak>2000?1:0);bury(c,b?'征服':'消滅',b&&b.name);continue}
      cn++;c.cells=c._c;c.pop=c._p;c.deg=c._d/c._c;c.food=1-c._f/c._c;if(c.pop>c.peak){c.peak=c.pop;c.pf=c.full}c.pc=Math.max(c.pc,c.cells);
      const was=c.full;title(c);c._over=c.over=c.cells/limit(c);
      if(own[c.cap]!==c.id){const m=mine(c);if(m.length)c.cap=m.reduce((a,b)=>pop[b]>pop[a]?b:a)}
      if(!S.cities.some(q=>q.i===c.cap))S.cities.push({i:c.cap,b:S.tick,r:0});
      const wr=Object.keys(S.wars).filter(k=>k.split('|').includes(''+c.id)).length;c.war=wr;
      c.ineq=clamp(c.ineq+c.ir*M.ineq*(c.trait===1?1.15:1)*(c.tech>7?.7:1));
      const tg=1.02-.42*Math.max(0,c.over-.85)-.78*c.ineq-.5*c.deg-.1*wr-.4*(1-c.food)+M.stab+(c.trait===3?.05:0)+(c.gold?.15:0);
      c.stab=clamp(c.stab+(tg-c.stab)*.045+(r()-.5)*.035);
      if(c.gold){c.gold--}else if(c.stab>.72&&c.cells>20&&r()<.0035){c.gold=34;if(c.pop>S.pop*.05)log(`${c.full}が黄金期を迎えた`,'good',c.cap,0);fx.push({k:'gold',i:c.cap})}
      // 技術
      let ct=0,bt=0;for(const k in c.con){if(!S.civs[k]||S.tick-c.con[k]>25){delete c.con[k];continue}ct++;bt=Math.max(bt,S.civs[k].tech)}
      c.tech+=.0089*(.55+.13*Math.log10(c.pop+10))*(.35+c.stab*.9)*(1+.035*Math.min(8,ct))*(c.gold?1.5:1)*(c.trait===1?1.06:1)*M.tech*(c.tech>9?.75:1);
      if(bt>c.tech)c.tech+=(bt-c.tech)*.012*M.diff;if(c.tech>5.8&&S.top>c.tech)c.tech+=(S.top-c.tech)*.006*M.diff;
      c.tech=Math.min(10,c.tech);if(c.tech>top)top=c.tech;
      if((c.tech|0)>c.era){c.era=c.tech|0;if(c.era>S.ever){S.ever=c.era;S.energy=Math.min(100,S.energy+25);log(`${c.full}が${ERAS[c.era]}の扉を開いた`,'good',c.cap,1);fx.push({k:'era',i:c.cap})}}
      // 都市
      if(S.tick%8===c.id%8){const cs=S.cities.filter(q=>own[q.i]===c.id);if(cs.length<1+c.cells/13&&cs.length<14){let b=-1,bp=0;for(let z=0;z<60;z++){const i=L[r()*n|0];if(0)b=i}const m=mine(c);for(let z=0;z<24;z++){const i=m[r()*m.length|0];if(pop[i]*(w.dist[i]===1?1.4:1)>bp&&cs.every(q=>dXY(q.i,i)>3.2)){bp=pop[i];b=i}}if(b>=0)S.cities.push({i:b,b:S.tick,r:0})}}
      // 海外進出
      if(c.tech>5.9&&c.coast>=0&&r()<.05*M.sea**.5){const i=w.coast[r()*w.coast.length|0];if(own[i]<0&&c.over<1.5){if(pop[i]<=0){pop[i]=1;tech[i]=c.tech-.5}own[i]=c.id;tech[i]=Math.max(tech[i],c.tech-1);around(i,2,j=>{if(own[j]<0&&pop[j]>0&&r()<.6)own[j]=c.id});S.cities.push({i,b:S.tick,r:0});if(!S.seen.col){S.seen.col=1;log(`${c.full}の船が海を渡り、遠い岸に町を開いた`,'good',i,1)}fx.push({k:'sail',i,f:c.coast})}else if(own[i]>=0&&own[i]!==c.id)c.con[own[i]]=S.tick}
      // 戦争
      if(ct&&r()<.016*M.war*(c.trait===2?1.8:1)*(c.tech>8?.5:1)){const ks=Object.keys(c.con),e=S.civs[ks[r()*ks.length|0]],k=e&&key(c.id,e.id);if(e&&S.wars[k]===undefined&&!(S.truce[k]>S.tick)&&might(c)>might(e)*.8&&c.stab>.4)declare(c,e)}
      // 恒星船
      if(c.tech>=9&&c.stab>.4&&(S.shipBy<0||S.shipBy===c.id||!S.civs[S.shipBy])){if(S.shipBy<0&&!S.seen.ship){S.seen.ship=1;log(`${c.full}が恒星船の建造を始めた`,'good',c.cap,1)}S.shipBy=c.id;S.ship=Math.min(100,S.ship+.42*(c.stab+.2)*M.ship);if(S.ship>=100&&!S.won){S.won=S.tick;S.wonBy=c.full;log(`${c.full}の恒星船が、太陽系の外へ旅立った`,'good',c.cap,1);fx.push({k:'launch',i:c.cap})}}
      // 危機
      if(c.stab<.3&&S.tick-c.bt>25&&r()<.045){const z=r();
        if(z<.22+(c.tech>7?.2:0)){c.ineq*=.35;c.stab=.6;shed(c,.12);log(`${c.full}で改革が起こり、国が立ち直った`,'good',c.cap,0)}
        else if(c.cells>22&&z<(S.n<40?.7:.4)){if(!split(c))collapse(c)}else collapse(c)}}
    for(const k in S.wars){const[a,b]=k.split('|').map(x=>S.civs[x]);if(!a||!b){delete S.wars[k];continue}
      if(a.tech>8&&b.tech>8&&r()<.0045*M.nuke){nuke(a,b);continue}
      if(S.tick-S.wars[k]>12&&r()<.05){delete S.wars[k];S.truce[k]=S.tick+45}}
    S.n=cn;S.top=top;if(S.pop>0&&(top|0)>S.ever){S.ever=top|0;if(S.ever<3){S.energy=Math.min(100,S.energy+25);log(S.ever===1?'人々は火を囲み、言葉で語りあうようになった':'人々が種をまきはじめた。農耕のはじまり','good',-1,1)}}
    for(const q of S.cities)if(own[q.i]<0){if(!q.r)q.r=S.tick}else q.r=0;S.cities=S.cities.filter(q=>!(q.r&&S.tick-q.r>130)&&pop[q.i]>=0);
    // 疫病の発生
    if(S.plagueN)S.plagueN--;if(S.top>3.2&&!infN&&S.tick-S.plagueAt>90&&r()<(S.top<8?.0055:.002)){const c=S.cities.filter(q=>pop[q.i]>4);if(c.length)startPlague(c[r()*c.length|0].i)}
    S.infN=infN;
    for(const k in S.truce)if(S.truce[k]<S.tick)delete S.truce[k];
    // 旅の記録
    if(w.type==='earth')for(const[id,lon,lat,t]of[['as',100,30,'人々がアジアの奥へたどり着いた'],['eu',5,46,'人々が寒いヨーロッパに住みついた'],['au',134,-24,'舟に乗った人々がオーストラリアへ渡った'],['jp',138,36,'人々が日本列島に渡った'],['am',-110,45,'人々が北の陸橋を越え、アメリカ大陸に入った'],['sa',-60,-30,'人々が南アメリカの南へ達した']])if(!S.seen[id]){const i=(latY(lat)|0)*W+(lonX(lon)|0);let f=0;around(i,3,j=>{if(pop[j]>0)f=1});if(f){S.seen[id]=1;log(t,'good',i,1);fx.push({k:'birth',i})}}
    w.lands.forEach((m,k)=>{if(!S.seen['m'+k]&&(S.tick+k)%4===0){const i=m.Q.find(i=>pop[i]>0);if(i!==undefined){S.seen['m'+k]=1;log(m.n>=450?'人々が海を越え、新しい大陸に渡った':'人々が海を越え、大きな島に渡った','good',i,1);fx.push({k:'birth',i})}}});
    S.energy=Math.min(100,S.energy+.16);
    if(S.tick%2===0){S.hist.push([S.tick,S.year,Math.round(S.pop*10)/10,+S.top.toFixed(2),S.n]);if(S.hist.length>900)S.hist=S.hist.filter((_,i)=>i%2===0||i>700)}
    if(S.pop<.5){S.dead=1;log('最後の火が消え、人類は絶滅した','bad',-1,1)}
    // 岐路
    if(!S.pending)for(const c of CHOICES){if(c.rep){if(S.done[c.id]&&S.tick-S.done[c.id]<c.rep)continue;const v=c.pick(S,api);if(v){S.done[c.id]=S.tick;S.pending={id:c.id,civ:v.id};break}}else if(!S.done[c.id]&&c.when(S)){S.done[c.id]=S.tick;S.pending={id:c.id,civ:-1};break}}
  }
  function choice(){if(!S.pending)return null;const c=CHOICES.find(c=>c.id===S.pending.id),v=S.civs[S.pending.civ]||null;if(c.rep&&!v){S.pending=null;return null}const f=x=>typeof x==='function'?x(v):x;return{title:f(c.t),text:f(c.d),opts:c.o.map(o=>({n:o[0],h:o[1]})),at:v?v.cap:-1}}
  function choose(k){const p=S.pending;if(!p)return;const c=CHOICES.find(c=>c.id===p.id),v=S.civs[p.civ]||null,x=choice();S.pending=null;if(!x)return;c.o[k][2](S,api,v);log(`岐路「${x.title}」で、「${c.o[k][0]}」を選んだ`,'you',x.at,1)}
  function power(id,i){ // 失敗したら理由の文字列を返す
    const P=POWERS.find(p=>p.id===id);if(S.energy<P.c)return'導きの力が足りません';if(!w.land[i])return'陸の上を選んでください';const c=S.civs[own[i]];
    if(id==='rain'){around(i,6,j=>{deg[j]*=.35;boon[j]=45});log(`${placeName(i)}の一帯に恵みの雨が降った`,'you',i)}
    else if(id==='idea'){let any=0;around(i,6,j=>{if(pop[j]>0)any=1});if(!any)return'近くに人がいません';const cs=new Set;around(i,6,(j,d)=>{if(pop[j]>0){tech[j]=Math.min(9.9,tech[j]+.22*(1-d/9));if(own[j]>=0)cs.add(own[j])}});for(const k of cs)S.civs[k].tech=Math.min(10,S.civs[k].tech+(k===own[i]?.22:.07));log(`${placeName(i)}の人々に、新しい考えがひらめいた`,'you',i)}
    else if(id==='hero'){if(!c)return'文明のある土地を選んでください';c.stab=Math.min(1,c.stab+.35);c.ineq*=.5;c.gold=40;log(`${c.full}に英雄が現れた`,'you',c.cap,1)}
    else if(id==='guide'){if(pop[i]>0)return'もう人が住んでいます';if(w.biome[i]===1)return'氷の上では暮らせません';let b=-1,bd=34;for(const j of L)if(pop[j]>.1){const d=dXY(i,j);if(d<bd){bd=d;b=j}}if(b<0)return'人の住む土地から遠すぎます';pop[i]=Math.max(.3,pop[b]*.3);pop[b]*=.7;tech[i]=Math.max(tech[b],.9);fx.push({k:'sail',i,f:b});log(`導かれた人々が、${BIOME[w.biome[i]]}の新天地に着いた`,'you',i)}
    else if(id==='peace'){if(!c)return'文明のある土地を選んでください';const k=Object.keys(S.wars).filter(k=>k.split('|').includes(''+c.id));if(!k.length)return`${c.name}はいま戦をしていません`;for(const x of k){delete S.wars[x];S.truce[x]=S.tick+90}c.stab=Math.min(1,c.stab+.08);log(`${c.full}の戦が止んだ`,'you',c.cap)}
    else if(id==='plague'){if(pop[i]<=.3)return'人の多い土地を選んでください';around(i,2,j=>{imm[j]=0;if(pop[j]>0)inf[j]=7});startPlague(i)}
    else if(id==='meteor'){around(i,6,(j,d)=>{pop[j]*=d<3?.03:.35;deg[j]=Math.min(.95,deg[j]+.5*(1-d/8));if(own[j]>=0)S.civs[own[j]].stab-=.01});S.cool=Math.max(S.cool,26);log(`${placeName(i)}に隕石が落ちた。塵が日をさえぎる`,'bad',i,1)}
    S.energy-=P.c;fx.push({k:id,i});return''}
  function info(i){const c=S.civs[own[i]];return{i,land:w.land[i],biome:w.biome[i],river:w.river[i],pop:pop[i],tech:tech[i],deg:deg[i],fert:fert[i],inf:inf[i],civ:c||null,city:S.cities.find(q=>q.i===i&&!q.r),ruin:S.cities.find(q=>q.i===i&&q.r)}}
  function save(){const f=(a,m)=>{let o='';for(const i of L)o+=Math.round(a[i]*m).toString(36)+',';return o};return{v:1,type,seed,rs:r.get(),S,a:[f(pop,100),f(tech,1000),f(own,1),f(deg,100),f(boon,1),f(inf,1),f(imm,1)]}}
  const api={w,get S(){return S},pop,tech,own,deg,K,inf,fx,r,civs,log,step,choice,choose,power,info,save,split,shed,mine,around,might,limit};
  if(saved){S=saved.S;r.set(saved.rs);[[pop,100],[tech,1000],[own,1],[deg,100],[boon,1],[inf,1],[imm,1]].forEach(([a,m],k)=>{const v=saved.a[k].split(',');L.forEach((i,x)=>a[i]=parseInt(v[x],36)/m)})}
  else{around(w.origin,1,j=>{if(fert[j]>.05)pop[j]=.3});pop[w.origin]=.5;S.pop=2;log('アフリカの大地に、ヒトが生まれた'.replace('アフリカの',w.type==='earth'?'アフリカの':'名もない'),'good',w.origin,1)}
  return api}
if(typeof module!=='undefined')module.exports={makeSim,buildWorld,W,H,ERAS,CHOICES};
