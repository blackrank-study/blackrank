/* レッスンの入口の絵。光の線で描き、光の粒を流す。ART(canvas, 種類, {y:絵の中心の高さ 0〜1}) */
{
const still=matchMedia("(prefers-reduced-motion:reduce)").matches,TAU=Math.PI*2;
let seed=1;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
// 点をなめらかにつなぐ（Catmull-Rom）。各点は [x, y, 太さ]
const curve=(p,n)=>{const o=[],m=p.length-1;for(let i=0;i<=n;i++){const t=i/n*m,k=Math.min(m-1,t|0),f=t-k,g=j=>p[Math.max(0,Math.min(m,j))],a=g(k-1),b=g(k),c=g(k+1),d=g(k+2);
  o.push([0,1,2].map(q=>.5*(2*b[q]+(c[q]-a[q])*f+(2*a[q]-5*b[q]+4*c[q]-d[q])*f*f+(3*b[q]-a[q]-3*c[q]+d[q])*f*f*f)))}return o};
const flip=p=>p.map(([x,y,w])=>[100-x,y,w]);
// 1本の道のまわりに、細い線を何本も流す
const bundle=(p,n,cols,al,lw,back,N=90)=>Array.from({length:n},(_,i)=>{const u=(i/(n-1)*2-1)*.98,c=curve(p,N),a=rnd()*TAU,b=rnd()*2+1;
  return {c:cols[i%cols.length],al:al*(.6+rnd()*.8),lw:lw*(.6+rnd()*.9),back:back&&i%2,pts:c.map(([x,y,w],j)=>{const q=c[Math.min(j+1,N)],r=c[Math.max(j-1,0)],dx=q[0]-r[0],dy=q[1]-r[1],l=Math.hypot(dx,dy)||1,s=(u+Math.sin(j/N*TAU*b+a)*.1)*Math.max(w,.1);return [x-dy/l*s,y+dx/l*s]})}});
const RED="#ff5a45",BLUE="#4f86ff",GOLD="#ffc873",ICE="#a9dcff",DIM="#7f8db8";
const body=(cols,al,n=1)=>{const head=[[51,62,4],[50,49,4],[50,40,3.5],[50,33,5.6],[50,25,8.6],[50,17,9],[50,10.5,7.4],[50,7.2,4.6],[50,6,.3]],arm=[[52,62,2],[40,50,5],[29,58,5],[24,82,4],[20,104,3.2],[17,121,2.6],[15,131,.6]],leg=[[52,62,3],[43,78,10],[42,100,9.5],[40,122,8],[40,150,5.6],[40,180,3.6],[37,194,3],[33,197,.5]];
  const N=v=>Math.round(v*n);return [...bundle(head,N(26),cols,al,1,1),...bundle(arm,N(20),cols,al,1,1),...bundle(flip(arm),N(20),cols,al,1,1),...bundle(leg,N(30),cols,al,1,1),...bundle(flip(leg),N(30),cols,al,1,1)]};
const tree=(x,y,a,l,d,lw,o)=>{if(!d)return;const pts=[],k=(rnd()-.5)*1.5;let X=x,Y=y,A=a;for(let i=0;i<=8;i++){pts.push([X,Y]);A+=k/8;X+=Math.cos(A)*l/8;Y+=Math.sin(A)*l/8}o.push({c:d>4?"#e9f6ff":ICE,al:.3+d*.08,lw,pts});const to=x<50?Math.PI-1.05:1.05;A+=(to-A)*.3;for(const s of[-1,1])tree(X,Y,A+s*(.32+rnd()*.42),l*(.7+rnd()*.12),d-1,lw*.74,o)};
/* 種類ごと: cam=[中心x, 中心y, 高さに入る長さ], ls=線, dots=流れる粒の数, glow=[x,y,半径,色,脈の速さ] */
const K={
heart(){return{cam:[50,98,206],ls:body([RED,BLUE],.34),dots:190,glow:[[53,62,20,"255,80,60",1.4]]}},
lung(){const ls=body([DIM],.13,.7),o=[];o.push({c:"#fff",al:.9,lw:4,pts:curve([[50,30,1],[50,42,1],[50,52,1]],20)});tree(50,51,Math.PI-.8,7,9,2.8,o);tree(50,51,.8,7,9,2.8,o);return{cam:[50,66,82],ls:[...ls,...o],dots:150,from:ls.length,glow:[[36,68,22,"60,120,200",.24],[64,68,22,"60,120,200",.24]]}},
gut(){const ls=body([DIM],.13,.7),n=ls.length,p=[[50,28,.8],[50,44,.8],[51,60,.9],[56,67,3.4],[60,74,5],[54,81,3.4],[46,82,1.6],[41,86,1.6],[48,90,1.7],[59,90,1.7],[61,95,1.7],[50,96,1.7],[40,97,1.7],[41,103,1.7],[52,102,1.7],[60,104,1.7],[56,110,1.7],[46,109,1.7],[49,116,1.2],[50,121,.6]];
  return{cam:[50,76,104],ls:[...ls,...bundle(p,17,[GOLD,"#ff9a4d","#ffe6b8"],.5,1.1,0,300)],dots:130,from:n,glow:[[51,96,24,"255,160,70",.5]]}},
kidney(){const ls=body([DIM],.13,.7),n=ls.length,o=[],V="#ff7d9d",W="#8fe0d2";for(const s of[1,-1]){const m=p=>s>0?p:flip(p);for(let k=0;k<9;k++){const r=1-k*.1;o.push({c:k%2?V:"#ffc0a8",al:.75-k*.04,lw:1.3,pts:curve(m([[41,80],[36,78],[31,83],[31,91],[36,97],[41,95],[40,90],[38.5,87.5],[40,84],[41,80]].map(([x,y])=>[37.5+(x-37.5)*r,87.5+(y-87.5)*r,1])),150)})}
    o.push(...bundle(m([[50,87,1.2],[45,87,1.4],[39,87.5,1]]),7,[RED,BLUE],.8,1.1),...bundle(m([[39,89,.9],[43,97,.8],[46,110,.8],[49,121,1.4]]),6,[W],.8,1.1))}
    o.push(...bundle([[50,56,1.6],[50,80,1.8],[50,106,1.6]],10,[RED,BLUE],.6,1.1),...bundle([[50,117,.5],[50,123,6],[50,128,5],[50,132,.5]],16,[W],.6,1));return{cam:[50,88,92],ls:[...ls,...o],dots:150,from:n,glow:[[36,88,14,"255,110,130",.7],[64,88,14,"255,110,130",.7]]}},
umbrella(){const o=[],B=["#4f8dff","#9cc4ff","#2f62e0"];for(let i=0;i<=24;i++){const u=i/24*2-1;o.push({c:B[i%3],al:.75,lw:1.3,pts:curve([[50,58,1],[50+u*20,62,1],[50+u*32,76,1],[50+u*37,94-Math.abs(Math.sin(u*Math.PI*2.5))*-3,1]],40)})}
  for(let j=1;j<=9;j++){const r=j/9;o.push({c:B[j%3],al:.25+r*.35,lw:1,pts:Array.from({length:81},(_,i)=>{const u=i/40-1;return[50+u*37*Math.sin(r*1.57),58+36*(1-Math.cos(r*1.57))+Math.abs(Math.sin(u*Math.PI*2.5))*2.4*r]})})}
  o.push(...bundle([[50,52,.4],[50,90,.5],[50,140,.6],[51,150,1],[56,152,.8],[58,146,.5]],6,["#ffd9a0","#fff"],.9,1.1));
  for(let i=0;i<46;i++){const y=160+rnd()*34,w=(4+rnd()*22)*(1-(y-160)/60),x=50+(rnd()-.5)*46;o.push({c:B[i%3],al:.12+rnd()*.3,lw:1+rnd(),pts:[[x-w/2,y],[x+w/2,y]]})}
  return{cam:[50,104,176],ls:o,dots:0,rain:150,glow:[[50,80,44,"60,110,255",.12]]}},
lines(){const X=v=>4+v*92/160,Y=v=>150-v*100/5200,L=(a,b)=>[[X(0),Y(b),1],[X(80),Y(b+a*80),1],[X(160),Y(b+a*160),1]],o=[];for(let i=0;i<=8;i++){o.push({c:"#8f93a8",al:.2,lw:.8,pts:[[X(0),Y(i*650)],[X(160),Y(i*650)]]},{c:"#8f93a8",al:.2,lw:.8,pts:[[X(i*20),Y(0)],[X(i*20),Y(5200)]]})}const n=o.length;
  const A=[[20,1500,"#5fd6b0"],[35,600,"#ff9a5a"],[0,3300,"#8fb0ff"]];for(const[a,b,c]of A)for(const w of[9,4,1.6])o.push({c:w<2?"#fff":c,al:w>5?.16:w>2?.5:.95,lw:w,pts:curve(L(a,b),60)});
  return{cam:[50,100,140],ls:o,dots:46,from:n,glow:[[X(60),Y(2700),9,"255,230,180",.5],[X(90),Y(3300),9,"255,230,180",.5]]}},
// 絵がまだない単元の、ひかえめな光の流れ
base(type){const o=[],c=BUNYA[[].concat(TANGEN[type]||[])[0]]?.c||"227,180,108",C=`rgb(${c})`;for(const y of[60,84,108]){const a=rnd()*22-11,b=rnd()*22-11,w=5+rnd()*6;o.push(...bundle([[-12,y+a,5],[20,y-b,w],[50,y+b,3],[80,y-a,w],[112,y+a,5]],16,[C,"#fff",C],.24,1))}return{cam:[50,90,150],ls:o,dots:60,glow:[[50,86,46,c,.16]]}},
kanji(){return{cam:[50,100,150],ls:[],dots:0,glyph:["適","敵","滴","摘"],glow:[[50,96,50,"227,170,90",.12]]}}
};
/* ChatGPTの絵に差しかえるところ。src を書くとその絵になり、空なら上の線の絵のまま。
   at=[横,縦] 光の中心（絵の中の割合 0〜1）、r=動かす部分の大きさ（絵の幅の割合）、
   move: beat=脈（輪が広がる） breath=呼吸 down=上から下へ up=下から上へ、every=1回の秒数、c=光の色 */
const IMG=window.ART_IMG={
heart:{src:"img/e_heart.webp",at:[.52,.205],r:.13,move:"beat",every:1.15,c:"255,120,90"},
lung:{src:"img/e_lung.webp",at:[.5,.36],r:.36,move:"breath",every:4.6,c:"170,220,255"},
gut:{src:"img/e_gut.webp",at:[.5,.5],r:.34,move:"down",every:5,c:"255,190,110"},
kidney:{src:"img/e_kidney.webp",at:[.5,.33],r:.3,move:"down",every:4,c:"255,150,150"}
};
const cvs=(w,h)=>{const c=document.createElement("canvas");c.width=Math.max(1,w|0);c.height=Math.max(1,h|0);return[c,c.getContext("2d")]};
const pics={},load=m=>pics[m.src]=pics[m.src]||new Promise(ok=>{const i=new Image;i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src=m.src});
// 絵を画面いっぱいに置き、明るい所だけに光が乗るように「明るい所の写し」を作っておく
const photo=(cv,im,m,y,s0,ims)=>{const r=Math.min(2,devicePixelRatio||1),W=cv.clientWidth*r,H=cv.clientHeight*r;if(!W)return;cv.width=W;cv.height=H;
  const s=Math.max(W/im.width,H/im.height),w=im.width*s,h=im.height*s,X=(W-w)/2,Yy=Math.min(0,Math.max(H-h,H*y-h*m.at[1])),put=(g,k=1)=>g.drawImage(im,X*k,Yy*k,w*k,h*k);
  const[bg,b]=cvs(W,H);put(b);const[hot,q]=cvs(W/2,H/2);put(q,.5);q.globalCompositeOperation="multiply";q.drawImage(hot,0,0);
  const cx=X+w*m.at[0],cy=Yy+h*m.at[1],R=w*m.r,[pt,p]=cvs(R*2,R*2);p.drawImage(bg,R-cx,R-cy);p.globalCompositeOperation="destination-in";const f=p.createRadialGradient(R,R,R*.45,R,R,R);f.addColorStop(0,"#000");f.addColorStop(1,"transparent");p.fillStyle=f;p.fillRect(0,0,R*2,R*2);
  const[tmp,tg]=cvs(W/2,H/2),o={cv,g:cv.getContext("2d"),photo:1,m,bg,hot,pt,tmp,tg,cx,cy,R,w,h,Yy,W,H,s0};if(ims){UGOKI.prep(o,m.id,ims);o.ug=1}start(o);o.t0=undefined};
function lit(o,t){const{g,m,tg,W,H}=o,u=t/m.every%1,c=(a)=>`rgba(${m.c},${Math.max(0,Math.min(1,a))})`;
  // 体の動き: 脈はトン・トンと2回、呼吸はゆっくり
  const k=m.move==="beat"?Math.exp(-(((u-.08)/.05)**2))+.55*Math.exp(-(((u-.3)/.06)**2)):m.move==="breath"?.5-.5*Math.cos(u*TAU):0,z=1+k*(m.move==="beat"?.035:.03);
  g.globalCompositeOperation="source-over";g.globalAlpha=1;g.drawImage(o.bg,0,0);if(k>.01){const S=o.R*z;g.drawImage(o.pt,o.cx-S,o.cy-S,S*2,S*2)}
  tg.globalCompositeOperation="source-over";tg.fillStyle="#000";tg.fillRect(0,0,W,H);tg.globalCompositeOperation="lighter";const cx=o.cx/2,cy=o.cy/2;
  const ball=(r,a)=>{const f=tg.createRadialGradient(cx,cy,0,cx,cy,r);f.addColorStop(0,c(a));f.addColorStop(1,c(0));tg.fillStyle=f;tg.fillRect(0,0,W,H)};
  if(m.move==="beat"){ball(o.R*.75,.25+k*.75);for(const d of[0,1]){const v=(t/m.every+d)%2/2,r=v*o.h*.42,b=o.w*.07,f=tg.createRadialGradient(cx,cy,Math.max(0,r-b),cx,cy,r+b);f.addColorStop(0,c(0));f.addColorStop(.6,c((1-v)*.95));f.addColorStop(1,c(0));tg.fillStyle=f;tg.fillRect(0,0,W,H)}}
  else if(m.move==="breath")ball(o.R*(.35+k*.6),.2+k*.8);
  else{const v=m.move==="up"?1-u:u,a=o.Yy/2+o.h*.5*(m.at[1]-m.r)+o.h*m.r*v*1.1,b=o.h*.05,f=tg.createLinearGradient(0,a-b,0,a+b);f.addColorStop(0,c(0));f.addColorStop(.6,c(Math.sin(u*Math.PI)));f.addColorStop(1,c(0));tg.fillStyle=f;tg.fillRect(0,0,W,H);ball(o.R*.6,.15)}
  tg.globalCompositeOperation="multiply";tg.drawImage(o.hot,0,0);g.globalCompositeOperation="lighter";g.drawImage(o.tmp,0,0,W,H);g.drawImage(o.tmp,0,0,W,H);g.globalCompositeOperation="source-over"}
const made={},live=new Set();let on=0;
const start=o=>{frame(o,.6);if(!still&&!o.s0){live.add(o);if(!on){on=1;requestAnimationFrame(loop)}}};
// 単元だけの絵 → 分野の絵 → 光の線の絵。読めない絵はとばして次へ進む
const DEF={at:[.5,.36],r:.3,move:"breath",every:5,c:"255,215,150"};
const picks=type=>{const t=[].concat(window.TANGEN?.[type]||[]),f=window.BUNYA?.[t[0]],o=[],own=IMG[type];if(own?.src)o.push({...DEF,...own,id:type});if(f?.src)o.push({...DEF,...f,...t[1]});return o};
window.ART=async(cv,type,opt={})=>{const ps=picks(type);if(!ps.length)return drawn(cv,type,opt);for(const m of ps){const im=await load(m);if(!cv.isConnected)return;if(im){const mv=m.id&&!still&&!opt.still&&window.UGOKI?.has(m.id),ims=mv?await Promise.all(UGOKI.src(m.id).map(src=>load({src}))):null;if(!cv.isConnected)return;return photo(cv,im,m,opt.y??.5,opt.still,ims&&ims.every(Boolean)?ims:null)}}drawn(cv,type,opt)};
const drawn=(cv,type,{y=.5,z=1,still:s0}={})=>{const d=made[type]=made[type]||(seed=[...type].reduce((a,c)=>(a*31+c.charCodeAt(0))%99991,7)+1,(K[type]||K.base)(type));const W=cv.clientWidth,H=cv.clientHeight,r=Math.min(2,devicePixelRatio||1);if(!W)return;cv.width=W*r;cv.height=H*r;
  const s=H*r/d.cam[2]*z,P=([a,b])=>[W*r/2+(a-d.cam[0])*s,H*r*y+(b-d.cam[1])*s],bg=document.createElement("canvas");bg.width=cv.width;bg.height=cv.height;
  const g=bg.getContext("2d");g.globalCompositeOperation="lighter";g.lineCap=g.lineJoin="round";
  const ls=d.ls.map(l=>({...l,pts:l.pts.map(P)}));for(const l of ls){g.globalAlpha=Math.min(1,l.al);g.strokeStyle=l.c;g.lineWidth=l.lw*r*.9;g.beginPath();l.pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke()}
  const fl=ls.slice(d.from||0),dots=Array.from({length:fl.length?d.dots:0},()=>({l:fl[rnd()*fl.length|0],t:rnd(),v:.1+rnd()*.12}));
  const rain=Array.from({length:d.rain||0},()=>[rnd()*W*r,rnd()*H*r,.5+rnd()*.8]);
  const o={cv,g:cv.getContext("2d"),bg,d,P,s,r,dots,rain,W:W*r,H:H*r,s0};start(o)};
function frame(o,t){if(o.ug)return UGOKI.frame(o,t);if(o.photo)return lit(o,t);const{g,d,r}=o;g.globalCompositeOperation="source-over";g.globalAlpha=1;g.clearRect(0,0,o.W,o.H);g.globalCompositeOperation="lighter";
  for(const[x,y,R,c,f]of d.glow){const p=o.P([x,y]),b=d.cam[2]===206?Math.pow(Math.max(0,Math.sin(t*f*TAU)),4)*.55+.35:.3+.2*Math.sin(t*f*TAU),h=g.createRadialGradient(p[0],p[1],0,p[0],p[1],R*o.s);h.addColorStop(0,`rgba(${c},${b})`);h.addColorStop(1,`rgba(${c},0)`);g.fillStyle=h;g.fillRect(0,0,o.W,o.H)}
  g.drawImage(o.bg,0,0);
  for(const q of o.dots){let u=(q.t+t*q.v)%1;if(q.l.back)u=1-u;const n=q.l.pts.length-1,i=u*n|0,a=q.l.pts[i],b=q.l.pts[Math.min(n,i+1)],f=u*n-i;g.globalAlpha=Math.sin(u*Math.PI);g.fillStyle=q.l.c;g.beginPath();g.arc(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,1.7*r,0,TAU);g.fill()}
  if(d.rain){g.strokeStyle="#a9c6ff";for(const q of o.rain){const y=(q[1]+t*q[2]*o.H*.9)%o.H;g.globalAlpha=.1+q[2]*.18;g.lineWidth=r*q[2]*.9;g.beginPath();g.moveTo(q[0],y);g.lineTo(q[0]-3*r,y+22*r*q[2]);g.stroke()}}
  if(d.glyph){const k=t/2.6,i=(k|0)%4,f=k%1,z=o.W*.68,p=o.P([50,96]);g.font=`800 ${z}px M`;g.textAlign="center";g.textBaseline="middle";const put=(c,a)=>{g.globalAlpha=a;g.fillStyle="#e3b46c";g.shadowColor="#ffb050";g.shadowBlur=26*r;g.fillText(c,p[0],p[1]);g.shadowBlur=0};const e=Math.max(0,(f-.7)/.3);put(d.glyph[i],.85*(1-e));if(e)put(d.glyph[(i+1)%4],.85*e)}
  g.globalAlpha=1}
let last=0;function loop(ms){for(const o of live)if(!o.cv.isConnected)live.delete(o);if(!live.size){on=0;return}if(ms-last>30){last=ms;for(const o of live){const b=o.cv.getBoundingClientRect();if(b.right>0&&b.left<innerWidth&&b.bottom>0&&b.top<innerHeight)frame(o,ms/1000)}}requestAnimationFrame(loop)}
}
