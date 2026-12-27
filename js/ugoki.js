// 絵ごとの動き。座標は絵の横を10、縦を10とした目もり（道具/kuro/fxsheet.py で目もり付きの絵が出る）
(()=>{const T=Math.PI*2,sin=Math.sin,cos=Math.cos,cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ease=u=>u<.5?2*u*u:1-2*(1-u)**2,hash=n=>{const s=sin(n*127.1)*43758.5453;return s-Math.floor(s)};
const cvs=(w,h)=>{const c=document.createElement("canvas");c.width=Math.max(1,w|0);c.height=Math.max(1,h|0);return[c,c.getContext("2d")]};
const soft={},puff=c=>{if(soft[c])return soft[c];const[k,g]=cvs(64,64),f=g.createRadialGradient(32,32,0,32,32,32);f.addColorStop(0,`rgba(${c},1)`);f.addColorStop(.4,`rgba(${c},.45)`);f.addColorStop(1,`rgba(${c},0)`);g.fillStyle=f;g.fillRect(0,0,64,64);return soft[c]=k};
const smooth=(p,n=60)=>{if(p.length<3)return Array.from({length:n+1},(_,i)=>[p[0][0]+(p[1][0]-p[0][0])*i/n,p[0][1]+(p[1][1]-p[0][1])*i/n]);const o=[],m=p.length-1;for(let i=0;i<=n;i++){const t=i/n*m,k=Math.min(m-1,t|0),f=t-k,g=j=>p[cl(j,0,m)],a=g(k-1),b=g(k),c=g(k+1),d=g(k+2),q=j=>.5*(2*b[j]+(c[j]-a[j])*f+(2*a[j]-5*b[j]+4*c[j]-d[j])*f*f+(3*b[j]-a[j]-3*c[j]+d[j])*f*f*f);o.push([q(0),q(1)])}return o};
const YEL="255,214,140",WHT="255,244,220",BLU="150,215,255",PUR="200,160,255",GRN="170,255,150",RED="255,110,80";
// 部品: 黒い地から切りぬいて動かす。f(t)=[かたむき,横,縦,横の倍率,縦の倍率]
const part=(q,piv,f,soft)=>({k:"part",q,piv,f,soft}),box=(a,b,c,d)=>[[a,b],[c,b],[c,d],[a,d]];
// 光が線を走る。明るい所だけに乗る
const run=(p,c=YEL,o={})=>({k:"run",p,c,T:3.6,len:.3,w:.55,ph:0,...o});
const wave=(y0,y1,a=.07,o={})=>({k:"wave",y0,y1,a,...o}),smoke=(x,y,o={})=>({k:"smoke",x,y,n:14,T:6,dx:.6,dy:-2.2,s:.9,c:"190,180,170",al:.16,...o});
const lamp=(l,c=YEL,o={})=>({k:"lamp",l,c,...o}),draw=(ps,w=1,d=1.7)=>({k:"draw",ps,w,d}),spark=(x,y,o={})=>({k:"spark",x,y,n:22,T:1.7,c:"255,190,90",vx:1.4,vy:-1.5,g:2.4,...o});
const sweep=(o={})=>({k:"sweep",T:5,ang:0,w:1.1,c:WHT,a:.8,from:-1,to:11,...o});
const STAR=[[5.1,.65],[2.25,5.2],[9,2.2],[.95,2.45],[7.75,5.3],[5.1,.65]];
const seg=p=>p.slice(1).map((q,i)=>[p[i],q]);
const FX={
"m1-solid":[draw([[[3.4,2.45],[1.2,3.2],[.6,4],[1.8,4.35],[5,4.1],[8.2,3.3],[9.4,2.4],[8.4,1.93],[7,2]]],.6,2),run([[3.4,2.45],[1.2,3.2],[.6,4],[1.8,4.35],[5,4.1],[8.2,3.3],[9.4,2.4],[8.4,1.93],[7,2]],WHT,{T:4.4,len:.28})],
"m2-expr":[part([[2,1.4],[7.2,1.1],[6.55,4.6],[.8,4.6]],[4,3],t=>gap(t,-.12,-.08)),part([[7.2,1.05],[8.85,1],[8.6,4.68],[6.6,4.62]],[8,3],t=>gap(t,.14,-.08)),part([[.7,4.62],[6.5,4.68],[6.45,6],[.3,5.75]],[3,5],t=>gap(t,-.12,.09)),part([[6.52,4.68],[8.7,4.72],[8.6,6.1],[6.35,6]],[7.5,5.4],t=>gap(t,.16,.1))],
"m2-simul":[run([[0,4.15],[4.95,3.5]],BLU,{T:3,len:.5}),run([[1.2,6],[4.95,3.5]],YEL,{T:3,len:.5}),{k:"flash",x:4.95,y:3.5,T:3,r:1.7,c:"225,235,255"},run([[4.95,3.5],[10,2.85]],BLU,{T:3,len:.5,ph:-1}),run([[4.95,3.5],[9.7,.3]],YEL,{T:3,len:.5,ph:-1})],
"m2-linear":[draw([[[1.4,5],[8.6,1.2]]],1.1,1.5),run([[1.4,5],[8.6,1.2]],WHT,{T:3.2})],
"m2-figure":[draw(seg(STAR),1.1,2.6),...seg(STAR).map((p,i)=>run(p,WHT,{T:5,len:.6,ph:-i,sp:5}))],
"m2-tri":[draw([[[1,4.9],[9,1.6]]],1,1.4),run([[1,4.9],[9,1.6]],WHT,{T:3.4}),run([[1,4.9],[3.3,1.6],[9,1.6],[7.1,4.9],[1,4.9]],BLU,{T:5,len:.25,str:1})],
"m2-prob":[part([[.3,2],[1,1],[4,1],[5.1,2.1],[4.9,3.5],[4.3,4.2],[1.8,4.4],[.4,3.2]],[2.7,2.7],t=>[.07*sin(t*1.1),0,.1*sin(t*1.5)],1),part([[4.8,3.4],[6.9,2.45],[9.6,3.1],[9.4,4.8],[7.8,6],[5,5.4],[4.8,4.4]],[7.2,4.2],t=>[.06*sin(t*.9+2),0,.1*sin(t*1.5+2.2)],1)],
"m2-box":[draw([[[1.3,1.8],[8.5,1.8]],[[.6,3.2],[9.6,3.2]],[[1.1,4.6],[8.6,4.6]]],1.5,2.2),run([[1.3,1.8],[8.5,1.8]],BLU,{T:4}),run([[.6,3.2],[9.6,3.2]],PUR,{T:4,ph:-.33}),run([[1.1,4.6],[8.6,4.6]],YEL,{T:4,ph:-.66})],
"e2-future":[wave(3.5,6.6,.06,{sp:1.6}),{k:"flash",x:5,y:3.15,T:6,r:4,c:"255,190,90",slow:1},run([[5,6.4],[5,3.3]],YEL,{T:4,len:.5,w:1.4})],
"e2-infger":[run([[2.4,7.4],[3.3,5.4],[2.9,4.1],[.4,2.95]],BLU,{T:3.6,w:.9}),run([[7.4,7.4],[6.8,5.4],[7.3,4.1],[9.6,2.95]],YEL,{T:3.6,ph:-.5,w:.9})],
"e2-modal":[lamp([[1.7,4,1.6]],GRN,{T:6,o:0}),lamp([[5,4,1.4]],YEL,{T:6,o:.33}),lamp([[8.4,4,1.6]],RED,{T:6,o:.66}),smoke(2.1,5.4,{c:"120,220,90",dx:-.9,dy:-1.2,al:.1,s:1.1,n:10})],
"e2-conj":[draw([[[2,2.9],[5,2.78],[8.1,2.9]]],1.8,1.8),run([[0,2],[2,2.9],[5,2.78],[8.1,2.9],[10,1.7]],WHT,{T:4.4,len:.25})],
"e2-there":[{k:"dust",b:[3.4,.2,6.8,4.2],n:26,c:"255,205,120"},lamp([[5,4.7,3],[5,1.2,1.6]],YEL,{T:7})],
"e2-compare":[draw([[[0,4],[1.3,3.2],[2,3.6],[3.2,2.55],[4.6,3.3],[6.45,1.85],[8,3.3],[8.8,2.95],[10,3.8]]],2.6,2),run([[0,4],[1.3,3.2],[2,3.6],[3.2,2.55],[4.6,3.3],[6.45,1.85],[8,3.3],[8.8,2.95],[10,3.8]],WHT,{T:5,len:.2,str:1}),{k:"flash",x:6.45,y:1.9,T:5,o:.5,r:1.2,c:YEL}],
"e2-passive":[{...part([[6.4,-.2],[7.2,-.2],[9.1,2],[9.9,2.6],[9.9,3.6],[7.8,3.7],[7.7,2.4]],[6.92,.4],t=>{const u=(t/2.4+.25)%1,k=u<.5?sin(u*T):0;return[.453*(1-k),.28*(1-k),.42*(1-k)]}),cap:[6.64,.02]},part([[.9,-.2],[1.35,-.2],[1.4,2.8],[1.92,3.1],[1.92,4.2],[.2,4.25],[.2,3],[1,2.8]],[1.12,-.3],t=>{const u=(t/2.4+.25)%1;return[u<.5?0:.2*sin((u-.5)*T)]})],
"e2-read":[run([[1.9,3.2],[3.4,2.9],[5,3]],WHT,{T:4,w:.5}),run([[5.2,3],[6.6,2.72],[8.5,2.7]],WHT,{T:4,ph:-.5,w:.5}),{k:"dust",b:[2.5,.6,8,3],n:20,c:"255,200,110"}],
"e2-listen":[{k:"part",q:box(2.75,2.4,7.25,4.1),piv:[5,3.55],f:t=>[0,0,0,1,.35+.65*Math.abs(sin(t*2.1)*.6+sin(t*3.7+1)*.4)],mid:1},run([[2.7,3.55],[5,3.3],[7.3,3.55]],PUR,{T:1.8,w:1.6})],
"s2-chem":[part([[1,1.6],[1.6,.7],[3.4,.7],[4.4,1.8],[4,2.3],[1.4,2.5],[1,2.3]],[2.4,1.5],t=>[.09*sin(t*.9),.05*sin(t*.7),.1*sin(t*1.2)],1),part([[5.7,2.8],[6.6,2.5],[6.6,1.5],[8.7,1.5],[8.8,2.5],[9.5,3.1],[8.9,3.7],[5.8,3.4]],[7.6,2.4],t=>[.08*sin(t*.8+2),.05*sin(t*.6+1),.1*sin(t*1.1+2)],1),part([[1.1,4.6],[2.3,3.9],[2.3,2.6],[5.4,2.6],[5.5,3.9],[6.8,4.5],[6.6,5.2],[1.4,5.3]],[3.9,3.7],t=>[.05*sin(t*.7+4),0,.08*sin(t*.9+4)],1)],
"s2-mass":[part(box(.2,1.7,3.92,3.8),[2.1,3.4],t=>[0,0,.09*sin(t*1.1)*fade(t)]),part(box(5.7,1.7,9.5,3.8),[7.6,3.4],t=>[0,0,-.09*sin(t*1.1)*fade(t)]),spark(2.1,2.9,{n:12,vx:.7,vy:-1.2,T:2.2,g:.6}),lamp([[2.1,2.8,1]],"255,150,60",{T:3})],
"s2-plant":[run([[5,6.2],[5,.5]],GRN,{T:4,len:.35,w:1}),...[[5.3,2.9],[4.2,2.7],[3.1,2.9],[2.2,3.4]].flatMap(([y,x],i)=>[run([[5,y],[x+.7,y-.6],[x+.1,y-1.1]],GRN,{T:4,ph:-(.12+i*.17),sp:2,w:.6}),run([[5,y],[9.3-x,y-.6],[9.9-x,y-1.1]],GRN,{T:4,ph:-(.12+i*.17),sp:2,w:.6})])],
"s2-nerve":[run([[5,7.4],[5,4.6],[5,2.4]],PUR,{T:3,len:.4,w:1}),...[-1,1].flatMap(s=>[run([[5+s*4.3,7],[5+s*2.4,6.4],[5+s*.5,5.6],[5,4.6]],PUR,{T:3,ph:.12,w:.6}),run([[5+s*2.6,7.3],[5+s*1,6.3],[5,5.2]],PUR,{T:3,ph:.2,w:.6})]),{k:"flash",x:5,y:1.8,T:3,o:.72,r:2.4,c:PUR}],
"s2-weather":[{k:"rain",b:[1,4.75,9.4,7.6],n:46,c:BLU},{k:"bolt",x:5.6,y:3.6,r:4,c:BLU}],
"s2-weather2":[{k:"spin",x:5.05,y:2.85,r:4.9}],
"s2-electric":[run([[0,5.7],[1.4,5.4],[2.6,4.75],[3.7,4.55]],WHT,{T:2,w:.7}),run([[10,5.7],[8.6,5.4],[7.4,4.75],[6.3,4.55]],WHT,{T:2,w:.7}),{k:"flash",x:5,y:2.1,T:2,o:.55,r:2.2,c:"255,205,110"}],
"g2-topo":[sweep({ang:-1.57,from:5,to:1,T:4.6,w:.7,c:"150,255,225",a:1})],
"g2-japan":[wave(3.62,6,.09),{k:"flash",x:8.05,y:.95,T:7,r:1.4,c:BLU,slow:1}],
"g2-kyushu":[wave(4.02,6,.09),smoke(5.2,1.9,{n:16,dx:2.2,dy:-1.9,s:1.5,al:.2,c:"120,110,115"}),spark(5.1,2.05,{n:26,T:2,vx:.9,vy:-2.4,c:"255,120,50"}),lamp([[5.1,2.05,1.3],[5,4.7,1.2]],"255,120,60",{T:3})],
"g2-chushi":[{k:"wave",y0:2.9,y1:6.8,a:.07,poly:[[3.2,6.9],[4.4,5.8],[3.9,4.9],[8.5,2.95],[10,2.95],[10,6.9]]},run([[1,4.6],[4,3.85],[8.5,2.45]],WHT,{T:3,len:.18,w:.3}),run([[8.5,2.5],[4,3.9],[1,4.65]],"255,120,90",{T:3.6,len:.14,w:.3,ph:.4})],
"g2-kinki":[lamp([[5,5.55,1.7],[5,4.55,1.4],[5,3.6,1.3],[5,2.8,1.2],[5,2.05,1.1]],YEL,{T:7,seq:1})],
"g2-chubu":[lamp([[3.9,2.2,.7],[4,3.2,1.3],[3.9,3.95,1.3],[3.2,5.05,1.5],[5.2,4.95,1],[7.9,4.95,.9]],YEL,{T:7,seq:1})],
"g2-kanto":[...[0,.33,.66].map(p=>run([[2.7,2],[4.2,2.05],[2.8,2.6],[4.6,3.1],[7.1,3.8],[7.2,4.8],[5,5.6],[2,6.5]],RED,{T:4.6,len:.12,w:.5,ph:-p,str:1})),...[.1,.5].map(p=>run([[4.4,6.5],[7.2,5.3],[8.3,4.4],[7.6,3.6],[5,3],[2.9,2.6]],WHT,{T:4.2,len:.12,w:.5,ph:-p,str:1})),{k:"dots",b:[0,.7,10,6.3],n:26,c:WHT}],
"g2-tohoku":[smoke(1.1,3,{n:18,dx:-.1,dy:-2.8,s:.75,al:.13,c:"215,190,175",curl:.5}),lamp([[5,5.7,3.4]],"255,90,40",{T:3.4})],
"g2-hokkaido":[...[[.3,5.2],[3.3,6.2],[7.8,6.2],[10,5]].map(([x,y],i)=>run([[x,y],[5.6,2.35]],GRN,{T:5,len:.4,w:1.6,ph:-i*.09})),sweep({ang:0,T:7,w:1.6,c:"200,255,170",a:.4})],
"h2-sengoku":[lamp([[2.6,4.85,.7],[6.3,4.6,.8],[8.7,4.75,.6],[6.3,3.5,.8],[8.4,3.75,.6],[5.8,2.1,.6],[4.4,2.3,.5]],YEL,{T:8,seq:1}),{k:"dust",b:[.5,.5,9.5,4],n:16,c:"255,180,90"}],
"h2-edo":[wave(3.72,6,.1),part([[-.1,-.1],[3.7,-.1],[3.3,1],[2.2,1.7],[1.2,1.1],[1,1.6],[.7,1.75],[-.1,1.75]],[1.8,-.6],t=>[.025*sin(t*1.1)+.012*sin(t*2.3),0,0]),lamp([[.5,2.4,.7],[7.4,2.6,.6],[9.2,2.6,.6],[6,2.25,.9],[8.6,1.8,1]],YEL,{T:4})],
"h2-meiji":[smoke(3,1.05,{n:20,dx:3.2,dy:-1,s:1.4,al:.13,T:5}),lamp([[2.3,2.95,1.1],[9.15,1.7,1]],YEL,{T:3})],
"h2-nisshin":[run([[6.5,4.4],[6.9,5.4],[8.4,5.75],[10,6.15]],"255,230,150",{T:1.5,len:.6,w:1.3}),run([[6.5,4.4],[6.9,5.4],[8.4,5.75],[10,6.15]],"255,190,90",{T:1.5,len:.6,w:1.3,ph:.5}),spark(7,5.4,{n:30,vx:1.8,vy:-2.6,T:1.5}),lamp([[6.6,4.8,2]],"255,120,50",{T:2.4})],
"j2-kanji":[{k:"fude",src:["img/fx_kami.webp","img/fx_fude.webp"]}],
"j2-goi":[{k:"ripple",x:2.85,y:3.4,c:BLU,ph:0},{k:"ripple",x:7.15,y:3.4,c:YEL,ph:.5},{k:"drop",x:2.85,y:3.4,c:"190,225,255",ph:0},{k:"drop",x:7.15,y:3.4,c:YEL,ph:.5}],
"j2-grammar":[[1.22,2.12,.4,1.95,5.35],[3.13,1.68,2.4,3.85,4.85],[4.98,1.12,4.25,5.75,4.35],[6.98,1.4,6.2,7.7,4.8],[8.86,.83,8.1,9.65,3.9]].map(([x,y,a,b,h],i)=>part(box(a,y+.12,b,h),[x,y],t=>[.045*sin(t*1.25-i*.7)+.02*sin(t*2.1-i),0,0])),
"j2-keigo":[smoke(3.2,2.35,{n:16,dx:.3,dy:-2.4,s:.7,al:.075,c:"235,220,195",curl:.4}),lamp([[5.1,4.4,2]],YEL,{T:6})],
"j2-setsumei":[draw([[[5,9.5],[5,-1]]],13,2.2),run([[2.8,7],[2.9,2.3]],WHT,{T:4}),run([[4.3,7],[4.3,2.5]],WHT,{T:4,ph:-.12}),run([[5.8,7],[5.8,2.5]],WHT,{T:4,ph:-.24}),run([[7.3,7],[7.1,2.3]],WHT,{T:4,ph:-.36})],
"j2-shosetsu":[lamp([[6.7,3.2,.9],[2.2,3.5,.8],[4,3,.8],[6,2.4,.9],[7.8,3.95,.8],[9,3.95,.6],[8,2.9,.6],[5.2,3.05,.6],[7.1,2.05,.5]],YEL,{T:8,seq:1}),smoke(2.65,2.1,{n:10,dx:.4,dy:-1.5,s:.5,al:.12}),smoke(8.3,2.15,{n:10,dx:.4,dy:-1.5,s:.5,al:.12,ph:.5})],
"j2-tanka":[[[[.9,1.6],[2.5,1.1],[4.9,1.2],[4.9,2.2],[4.8,3.55],[1,3.1]],[3,2.2]],[[[5.1,.7],[7,.7],[7,1.5],[5.1,1.8]],[6,1.2]],[[[7.2,1.7],[9.2,1.7],[9.2,2.5],[7.3,2.95]],[8.2,2.2]],[[[5.3,2.6],[7.1,2.6],[7,3.4],[5.3,3.85]],[6.2,3.1]],[[[1,3.6],[2.8,3.6],[2.8,4.8],[1,4.8]],[1.9,4.2]],[[[5.4,4.2],[7,3.2],[9,3.2],[9,5.3],[6.8,5.3],[5.4,4.75]],[7.5,4.3]],[[[3.7,4.5],[5.1,4.5],[5.1,5.5],[3.7,5.5]],[4.4,5]]].map(([q,c],i)=>part(q,c,t=>[.16*sin(t*(.6+i*.07)+i*2),.18*sin(t*.5+i*1.7),.16*sin(t*(.7+i*.05)+i)],1)).concat({k:"dust",b:[1,.5,9.5,6],n:26,c:"255,200,90"}),
"j2-kobun":[{k:"maki"},sweep({T:6,c:"255,240,210",a:.28,w:1.6})]};
const gap=(t,x,y)=>{const u=.5-.5*cos(t*.9);return[0,x*u,y*u]},fade=t=>.55+.45*sin(t*.35);
window.UGOKI={has:id=>!!FX[id],src:id=>FX[id].flatMap(o=>o.src||[]),
// o: art.js の photo が作った下地。P で目もりを画面の点に、U は目もり1つの幅
prep(o,id,ims){const u=o.w/10,v=o.h/10,X=(o.W-o.w)/2,P=(x,y)=>[X+x*u,o.Yy+y*v];Object.assign(o,{P,U:u,V:v,X0:X,ims,fx:FX[id].map(f=>({...f}))});
 const poly=(g,q)=>{g.beginPath();q.forEach((p,i)=>g[i?"lineTo":"moveTo"](...P(...p)));g.closePath()};
 const base=o.fx.some(f=>f.k==="part"||f.k==="maki")?cvs(o.W,o.H):null;if(base){base[1].drawImage(o.bg,0,0);o.base=base[0]}
 for(const f of o.fx){if(f.k==="part"){const xs=f.q.map(p=>P(...p)),U=u;let a=Math.floor(Math.max(0,Math.min(...xs.map(p=>p[0])))),b=Math.floor(Math.max(0,Math.min(...xs.map(p=>p[1]))));const c=Math.max(...xs.map(p=>p[0])),d=Math.max(...xs.map(p=>p[1])),e=f.soft?U*.35:0,[k,g]=cvs(c-a+1+e*2,d-b+1+e*2),off=1e4;a-=e;b-=e;f.cv=k;f.at=[a,b];/* ふちをぼかした型。影だけを使う（Safari でも動く） */const mold=(g,x,y)=>{g.save();g.translate(x,y);poly(g,f.q);g.fillStyle="#000";if(e){g.shadowColor="#000";g.shadowBlur=e;g.shadowOffsetX=off;g.translate(-off,0);poly(g,f.q)}g.fill();g.restore()};mold(g,-a,-b);g.globalCompositeOperation="source-in";g.drawImage(o.bg,-a,-b);mold(base[1],0,0)}
  if(f.p)f.pts=(f.str?f.p.slice(1).flatMap((q,i)=>smooth([f.p[i],q],24)):smooth(f.p)).map(p=>P(...p));
  if(f.ps)f.ls=f.ps.map(p=>smooth(p).map(p=>P(...p)));
  if(f.k==="draw"){[f.cv,f.g]=cvs(o.W/2,o.H/2)}
  if(f.k==="spin"){const n=16,R=f.r*u;f.rs=[];for(let i=n;i>0;i--){const r=R*i/n,[k,g]=cvs(r,r),[cx,cy]=P(f.x,f.y);g.scale(.5,.5);g.drawImage(o.bg,r-cx,r-cy);g.globalCompositeOperation="destination-in";const h=g.createRadialGradient(r,r,Math.max(0,r-R/n*1.6),r,r,r);h.addColorStop(0,"#000");h.addColorStop(1,"transparent");g.fillStyle=h;g.fillRect(0,0,r*2,r*2);f.rs.push({k,r,w:.95*(1-i/n)**1.1})}}
  if(f.k==="maki"){const q=[[8.55,.75],[9.25,.75],[10.05,2.7],[10.05,3.4],[9.2,3.45],[8.7,1.6]],[k,g]=cvs(o.W,o.H);poly(g,q);g.clip();g.drawImage(o.bg,0,0);f.cv=k;poly(base[1],q);base[1].fillStyle="#000";base[1].fill()}
  if(f.k==="fude"&&ims[1]){f.s=o.w/ims[0].width}}},
frame(o,t){const{g,tg,P,U,V,W,H}=o;o.t0??=t;const s=t-o.t0;g.globalCompositeOperation="source-over";g.globalAlpha=1;g.drawImage(o.base||o.bg,0,0);
 tg.globalCompositeOperation="source-over";tg.fillStyle="#000";tg.fillRect(0,0,W,H);tg.globalCompositeOperation="lighter";let hot=0;const add=(x,y,r,c,a)=>{if(a<=.01)return;tg.globalAlpha=cl(a);tg.drawImage(puff(c),(x-r)/2,(y-r)/2,r,r);hot=1},spr=(x,y,r,c,a)=>{if(a<=.004)return;g.globalAlpha=cl(a);g.drawImage(puff(c),x-r,y-r,r*2,r*2)};
 for(const f of o.fx){const u=f.T?(((s/f.T+(f.ph||0)+(f.o||0))%1)+1)%1:0;g.globalAlpha=1;
  if(f.k==="part"){const[a=0,dx=0,dy=0,sx=1,sy=1]=f.f(s),[x,y]=P(...f.piv);g.save();g.globalCompositeOperation="lighter";g.translate(x+dx*U,y+dy*V);g.rotate(a);g.scale(sx,sy);g.drawImage(f.cv,f.at[0]-x,f.at[1]-y);if(f.cap){const c=P(...f.cap);g.strokeStyle="rgba(170,120,62,.8)";g.lineWidth=U*.035;g.beginPath();g.moveTo(c[0]-x,c[1]-y);g.lineTo(c[0]-x-.42*U,c[1]-y-.6*V);g.stroke()}g.restore()}
  else if(f.k==="run"){const n=f.pts.length-1,sp=f.sp||1.25,h=u*sp*(1+f.len)*n;if(h<n*(1+f.len))for(let i=0;i<16;i++){const j=h-i/16*f.len*n;if(j<0||j>n)continue;const p=f.pts[j|0],r=f.w*U*(1-i/22);add(p[0],p[1],r,f.c,(1-i/16)**1.3*.9)}}
  else if(f.k==="flash"){const v=f.slow?.5-.5*cos(u*T):Math.exp(-(((u-.42)/.1)**2)),[x,y]=P(f.x,f.y);add(x,y,f.r*U*(.6+.5*v),f.c,v*.85)}
  else if(f.k==="lamp")f.l.forEach(([x,y,r],i)=>{const on=f.seq?cl((s-.3-i*.38)*3):1,n=.5+.28*sin(s*T/f.T*1.7+i*2.1)+.22*sin(s*T/f.T*3.3+i*4.7),q=f.o!=null&&!f.seq?Math.max(0,sin(u*T))**1.5:n;const p=P(x,y);if(f.seq&&on<1){g.globalCompositeOperation="source-over";spr(p[0],p[1],r*U*1.1,"4,3,2",(1-on)*.95)}add(p[0],p[1],r*U*1.25,f.c,q*.6*on)});
  else if(f.k==="sweep"){const L=f.from+(f.to-f.from)*u,vert=f.ang!==0,a=(vert?P(0,L)[1]:P(L,0)[0])/2,b=f.w*U/2,h=vert?tg.createLinearGradient(0,a-b,0,a+b):tg.createLinearGradient(a-b,0,a+b,b*.6);h.addColorStop(0,`rgba(${f.c},0)`);h.addColorStop(.5,`rgba(${f.c},${f.a})`);h.addColorStop(1,`rgba(${f.c},0)`);tg.globalAlpha=1;tg.fillStyle=h;tg.fillRect(0,0,W,H);hot=1}
  else if(f.k==="wave"){const y0=P(0,f.y0)[1],y1=Math.min(H,P(0,f.y1)[1]),st=Math.max(2,Math.round(U/14));g.save();if(f.poly){g.beginPath();f.poly.forEach((p,i)=>g[i?"lineTo":"moveTo"](...P(...p)));g.clip()}g.globalCompositeOperation="source-over";for(let y=Math.ceil(y0);y<y1;y+=st){const d=(y-y0)/(y1-y0),k=f.a*U*(.35+d)*Math.min(1,(y-y0)/(U*.4)),dx=k*sin(y/U*(9-4*d)-s*(f.sp||1.5))+k*.6*sin(y/U*17+s*2.1),hh=Math.min(st,H-y);if(hh>0)g.drawImage(o.bg,0,y,W,hh,dx,y,W,hh)}g.restore()}
  else if(f.k==="smoke"){g.globalCompositeOperation="lighter";for(let i=0;i<f.n;i++){const v=((s/f.T+i/f.n+(f.ph||0))%1),q=v**.8,p=P(f.x+f.dx*v**1.3+(f.curl||.2)*sin(v*5-s*.6+i)*v,f.y+f.dy*q*2/3);spr(p[0],p[1],f.s*U*(.25+v*.95),f.c,f.al*sin(Math.min(1,v*1.02)*Math.PI)*(.6+.4*hash(i)))}}
  else if(f.k==="spark"){g.globalCompositeOperation="lighter";for(let i=0;i<f.n;i++){const z=s/f.T+hash(i),c=z|0,v=z-c,a=hash(i*7+c),b=hash(i*3+c*5),p=P(f.x+(a-.5)*2*f.vx*v,f.y+(f.vy*(.4+.6*b)*v+f.g*v*v*.5)*2/3);spr(p[0],p[1],U*(.05+.07*b),f.c,(1-v)**1.2*1.2)}}
  else if(f.k==="dust"){g.globalCompositeOperation="lighter";const[a,b,c,d]=f.b;for(let i=0;i<f.n;i++){const v=(s*(.03+.04*hash(i))+hash(i+9))%1,p=P(a+(c-a)*hash(i*5)+.25*sin(s*.5+i),d-(d-b)*v);spr(p[0],p[1],U*(.05+.06*hash(i+3)),f.c,sin(v*Math.PI)*(.45+.4*sin(s*1.3+i)))}}
  else if(f.k==="dots"){const[a,b,c,d]=f.b;for(let i=0;i<f.n;i++){const v=sin(s*(.5+hash(i))+i*3);if(v>0){const p=P(a+(c-a)*hash(i*5+1),b+(d-b)*hash(i*11+2));add(p[0],p[1],U*.45,f.c,v)}}}
  else if(f.k==="rain"){const[a,b,c,d]=f.b;g.globalCompositeOperation="lighter";g.lineCap="round";for(let i=0;i<f.n;i++){const z=s*(.75+.5*hash(i))+hash(i+4),c0=z|0,v=z-c0,x=a+(c-a)*hash(i*7+c0),p=P(x,b+(d-b)*v),l=V*.45,h=g.createLinearGradient(0,p[1]-l,0,p[1]);h.addColorStop(0,`rgba(${f.c},0)`);h.addColorStop(1,`rgba(${f.c},1)`);g.globalAlpha=.75*Math.min(1,(1-v)*2.5,v*8);g.strokeStyle=h;g.lineWidth=U*.035;g.beginPath();g.moveTo(p[0],Math.max(P(0,b)[1],p[1]-l));g.lineTo(p[0],p[1]);g.stroke()}}
  else if(f.k==="bolt"){const c=s/5.5|0,v=s%5.5-1.5-hash(c)*2,k=v>0?Math.exp(-v*9)+(v>.16?.8*Math.exp(-(v-.16)*7):0):0,p=P(f.x+(hash(c+2)-.5)*4,f.y-hash(c+5));add(p[0],p[1],f.r*U,f.c,k)}
  else if(f.k==="spin"){const[x,y]=P(f.x,f.y);g.globalCompositeOperation="source-over";for(const h of[0,.5]){const v=(s/9+h)%1,al=h?1-Math.abs(((s/9)%1)*2-1):1;const vv=h?v:(s/9)%1;for(const r of f.rs){g.save();g.globalAlpha=al;g.translate(x,y);g.rotate((.5-vv)*r.w*3);g.drawImage(r.k,-r.r,-r.r,r.r*2,r.r*2);g.restore()}}}
  else if(f.k==="ripple"){const[x,y]=P(f.x,f.y);tg.save();for(let i=0;i<3;i++){const v=((s/4.5+f.ph+i/3)%1),r=v*2.9*U;tg.globalAlpha=(1-v)*cl(v*8);tg.strokeStyle=`rgb(${f.c})`;tg.lineWidth=U*.14;tg.beginPath();tg.ellipse(x/2,y/2,r/2,r*.36/2,0,0,T);tg.stroke()}tg.restore();hot=1;g.globalCompositeOperation="lighter";for(let i=0;i<3;i++){const v=((s/4.5+f.ph+i/3)%1),r=v*2.9*U;g.globalAlpha=(1-v)*cl(v*8)*.35;g.strokeStyle=`rgb(${f.c})`;g.lineWidth=U*.03;g.beginPath();g.ellipse(x,y,r,r*.36,0,0,T);g.stroke()}}
  else if(f.k==="drop"){const v=((s/1.5+f.ph)%1),p=P(f.x,f.y-2.2*(1-v*v));g.globalCompositeOperation="lighter";spr(p[0],p[1],U*.13,f.c,.9*cl(v*4));spr(p[0],p[1]-U*.12*v,U*.08,f.c,.5*cl(v*4))}
  else if(f.k==="maki"){const k=ease(cl((s-.25)/2)),e=.12+.88*k,x=1+(8.9-1)*e,c=x=>x<3?2.2+(3-x)*-.02:2.2-1*((x-3)/5.9)**1.15*1.02,dy=c(x)-c(8.9);if(k<1){g.globalCompositeOperation="source-over";g.globalAlpha=1;const p=P(x+.35,0);g.fillStyle="#000";g.fillRect(p[0],0,W-p[0],H)}g.save();g.globalCompositeOperation=k<1?"source-over":"lighter";g.drawImage(f.cv,(x-8.9)*U,k<1?dy*V:0);g.restore()}
  else if(f.k==="fude"&&f.s){const A=o.ims[0],B=o.ims[1],c=s%9.5,k=ease(cl((c-.45)/3.1)),x=.75+5.6*k,p0=P(0,0),down=cl(c/.45),all=cl((c-3.5)/.5),out=cl((c-8.2)/1.1);
    g.globalCompositeOperation="source-over";g.drawImage(A,p0[0],p0[1],o.w,o.h);
    if(c>.42&&all<1){g.save();g.beginPath();g.rect(p0[0],P(0,3.4)[1],P(x+.35,0)[0]-p0[0],1.6*V);g.clip();g.drawImage(o.bg,0,0);g.restore()}
    if(all<1){g.globalAlpha=cl(c/.3+.01);const jy=k>0&&k<1?.02*sin(c*11):0;g.drawImage(B,p0[0]+(x-6.35)*U,p0[1]-((1-down)*.5+jy)*V,B.width*f.s,B.height*f.s)}
    if(all>0){g.globalAlpha=all*(1-out);g.drawImage(o.bg,0,0)}g.globalAlpha=1}}
 if(hot){tg.globalAlpha=1;tg.globalCompositeOperation="multiply";tg.drawImage(o.hot,0,0);g.globalAlpha=1;g.globalCompositeOperation="lighter";g.drawImage(o.tmp,0,0,W,H);g.drawImage(o.tmp,0,0,W,H)}
 const d=o.fx.find(f=>f.k==="draw");if(d&&s<d.d+.9){const k=s/d.d,q=d.g;q.globalCompositeOperation="source-over";q.fillStyle="#000";q.globalAlpha=1;q.fillRect(0,0,W,H);q.globalCompositeOperation="destination-out";q.lineCap=q.lineJoin="round";q.globalAlpha=cl((s-d.d)/.9)*.999+.001;q.fillRect(0,0,W,H);q.globalAlpha=1;const n=d.ls.length;for(const[wd,al]of[[1,.5],[.6,1]])d.ls.forEach((l,i)=>{const e=cl(k*n-i)*(l.length-1);if(e<=0)return;q.globalAlpha=al;q.lineWidth=d.w*U*wd/2;q.beginPath();for(let j=0;j<=e;j++)q[j?"lineTo":"moveTo"](l[j][0]/2,l[j][1]/2);q.stroke()});g.globalCompositeOperation="source-over";g.globalAlpha=1;g.drawImage(d.cv,0,0,W,H)}
 g.globalAlpha=1;g.globalCompositeOperation="source-over"}};
})();
