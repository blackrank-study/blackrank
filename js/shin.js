/* 普段のレッスン（入口 → 1枚の紙 → 答え合わせ）と、単元の最後のテスト、模試の3番勝負
   単元の一覧は js/tan.js、問題は js/u/単元.js（開いたときに読む）、答え方は js/kotae.js */
{
const RULE={test:10,pass:80,hands:3,uso:9,steps:8,sheet:5}; // 数字の決まり
// ランクの名前、つぎの模試までに解く数、模試の色
const RN=["クオーツ","ガーネット","トパーズ","エメラルド","サファイア","ダイヤモンド","志望校"],NEED=[14,30,60,100,160,250],RC=["#6d7078","#6b1f2c","#6b4a14","#16724f","#1b3d8f","#5a6478","#6a5522"];
const LV=["やさしい","ふつう","むずかしい","入試"],SUB=["数学","英語","理科","社会","国語"],STG=["中1","中2","中3"],KEY="shin-tameshi.v2";
const $=s=>document.querySelector(s),app=$("#app"),still=matchMedia("(prefers-reduced-motion:reduce)").matches;
const {shuf,esc}=KT;
const U=Object.fromEntries(TAN.map(u=>[u.id,u])),ALL=new Set(TAN.flatMap(u=>u.n.flat(2))),Q={};
const S0=()=>({done:{},rank:0,at:0,stage:"中2",t:{},seen:{},last:{},card:null,pt:0,pd:[0,0],tk:0,days:{},str:{n:0,best:0},ld:0,ck:0,idle:0,back:0,lost:0,ng:{},sj:"数学",sv:"geo",gj:0,qd:{d:0,l:0,h:0,c:0,b:0,ok:0}});
let S=S0();
try{const o=localStorage.getItem(KEY),v1=JSON.parse(localStorage.getItem("shin-tameshi.v1")||"null");if(o)Object.assign(S,JSON.parse(o));else if(v1)S.done=v1.done||{}}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const nDone=()=>Object.keys(S.done).filter(i=>ALL.has(i)).length;
const top=()=>S.rank>=6,leftM=()=>top()?0:Math.max(0,NEED[S.rank]-(nDone()-S.at)),mName=()=>RN[S.rank+1]+"模試";
// 志望校の名前は、カードに入れたものを使う。偏差値は、設定で入れた人にだけ見せる（hen は、入れていなければ null）
// goal は「志望校まであと何％」。ランク6つを同じ幅に分け、つぎの模試までに解いた分だけ進む
const rn=i=>i===6&&S.card?.school?esc(S.card.school):RN[i],hen=i=>{const c=S.card||{};return c.to?Math.round((c.from||50)+(c.to-(c.from||50))*i/6):null},goal=(k=S.rank)=>k>=6?0:Math.max(.1,100-(k+(k===S.rank&&!S.back?1-leftM()/NEED[k]:0))/6*100),pct=x=>{const[a,b]=x.toFixed(1).split(".");return`${a}<small>${b==="0"?"":"."+b}％</small>`},open_=()=>!top()&&!S.back&&!leftM();
const cell=(u,k,l)=>u.n[k][l],left=a=>a.filter(i=>!S.done[i]).length,ksOf=(u,k)=>k==null?u.ks.map((_,i)=>i):[+k];
const idsOf=(u,k)=>ksOf(u,k).flatMap(i=>u.n[i].flat()),leftU=(u,k)=>left(idsOf(u,k)),leftT=u=>Math.max(0,RULE.test-(idsOf(u).length-leftU(u)));
const cat=(n,w,c="")=>`<img class="cat ${c}" src="img/cat_${n}.webp" alt="" style="width:${w}px">`;
const R="#ff7a5c",mark=o=>`<svg class="mk" width="46" height="46" aria-label="${o?"正解":"まちがい"}" role="img">${o?`<ellipse pathLength="100" cx="22" cy="24" rx="17" ry="16" fill="none" stroke="${R}" stroke-width="3" transform="rotate(-14 22 24)"/>`:`<path pathLength="100" d="M10 12L34 37M35 11L11 38" stroke="${R}" stroke-width="3" stroke-linecap="round"/>`}</svg>`;
const gem=r=>`<img class="gem" src="img/gem_${r}.webp" alt="">`;
/* 石のマス: 1行の4つの石で1本の線になる。解いた分だけ金がうまる。h=ふれ幅 */
const LINES=[h=>`M0 32C9 32 9 ${32-h} 17 ${32-h}S26 ${32+h} 34 ${32+h}S43 ${32-h} 51 ${32-h}S59 32 68 32`,h=>`M0 32C12 ${32-h*1.3} 22 ${32-h*1.3} 34 32S56 ${32+h*1.3} 68 32`,h=>`M0 32H17L24 ${32-h*.6}L33 ${32+h}L43 ${32-h*1.1}L50 32H68`,h=>`M0 32H14C14 ${32-h*1.4} 34 ${32-h*1.4} 34 32S54 ${32+h*1.4} 54 32H68`];
const was={};
const stone=(u,k,l,rate)=>{const d=LINES[k%LINES.length](9+l*4),f=was[u.id+k+","+l]??rate;return `<svg viewBox="0 0 68 64" preserveAspectRatio="none" aria-hidden="true"><path class="gr2" d="${d}"/><path class="gr" d="${d}"/>${rate||f?`<path class="au" pathLength="100" d="${d}" style="stroke-dashoffset:${100-f*100}" data-to="${100-rate*100}"/>`:""}${rate>f?`<path class="ru" pathLength="100" d="${d}"/>`:""}</svg>`};
const pour=u=>{const a=[...app.querySelectorAll(".mx .au")];if(a.length)a[0].getBoundingClientRect();a.forEach(p=>p.style.strokeDashoffset=p.dataset.to);u.ks.forEach((_,k)=>LV.forEach((_,l)=>{const c=cell(u,k,l);was[u.id+k+","+l]=c.length?1-left(c)/c.length:0}))};
const QUIET=new Set(["chk","re","au","tkt","kit","jp"]);
let acts={},run=0; // run: 画面が変わったら、前の画面の時間差の動きを止める
function draw(cls,html,a,keep,css=""){tab();run++;acts=a||{};const y=scrollY;app.innerHTML=`<div class="ph ${cls}" style="${css}">${html}</div>`;scrollTo(0,keep?y:0);fit()}
// ノートの1行に入りきらない文は、字を小さくして入れる
const fit=()=>app.querySelectorAll(".hd:not(.w),.nb button").forEach(e=>{for(let f=parseFloat(getComputedStyle(e).fontSize);f>11&&e.scrollWidth>e.clientWidth;)e.style.fontSize=(f-=.5)+"px"});
const later=(f,ms)=>{const r=run;setTimeout(()=>{if(r===run)f()},still?Math.min(ms,60):ms)};
let hold_=0;
app.addEventListener("click",e=>{const b=e.target.closest("[data-a]");if(!b||b.disabled||hold_===run)return;const [k,...v]=b.dataset.a.split(":");if(acts[k]){if(b.closest("label"))e.preventDefault();SFX.unlock();if(!QUIET.has(k))SFX.play("tap");
  // 大きなボタンは、沈んで見えてから次の画面へ（コピーは、押した瞬間でないと端末に断られる）
  if(!still&&k!=="cp"&&b.matches(".bt,.mo,.tu,.cardk,.go_,.gr_,.gb_")&&e.isTrusted){const r=run,a=acts;hold_=r;b.classList.add("pr");setTimeout(()=>{hold_=0;b.classList.remove("pr");if(r===run)a[k](...v)},90)}else acts[k](...v)}});
// 指が触れたらすぐ沈み、離れたらもどる。短く触れたときも見えるように、少しだけ残す
{let p=null,at=0;const up=()=>{if(!p)return;const b=p;p=null;setTimeout(()=>{if(b!==p)b.classList.remove("pr")},Math.max(0,110-(Date.now()-at)))};
document.addEventListener("pointerdown",e=>{if(window.GON)return;const b=e.target.closest?.("button,[data-a]");up();if(b&&!b.disabled){p=b;at=Date.now();b.classList.add("pr")}},{passive:true});for(const x of["pointerup","pointercancel"])document.addEventListener(x,up,{passive:true})}
app.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.matches("g[data-a]")){e.preventDefault();e.target.dispatchEvent(new MouseEvent("click",{bubbles:true}))}});
const top_=(back,right="")=>`<div class="top"><button class="bk" data-a="back">${back}</button><span>${right}</span></div>`;
const figH=f=>!f?"":`<div class="fig">${f.table?`<table>${f.table.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join("")}</tr>`).join("")}</table>`:f.svg||f.html||""}</div>`;

/* 問題のファイルを読む */
const got={};
window.addU=n=>got[n]=got[n]||new Promise((ok,ng)=>{const s=document.createElement("script");s.src=`js/u/${n}.js?v=3821053245`;s.onload=ok;s.onerror=()=>{delete got[n];s.remove();ng(Error(n))};document.head.append(s)});
window.U_=(id,l)=>l.forEach(q=>{q.u=id;Q[q.id]=q});window.DATA=Q;
const load=async(ids,then)=>{const r=run;try{await Promise.all(ids.map(addU));if(r===run)then()}catch(e){if(r===run)draw("",`<div class="sp"></div><h1>問題を読みこめませんでした</h1><p style="margin:10px 0 24px">電波のよい所で、もう一度ためしてください。</p><button class="bt" data-a="y">もう一度読みこむ</button><button class="bt o" style="margin-top:10px" data-a="n">ホームへ</button><div class="sp"></div>`,{y:()=>load(ids,then),n:home})}};

/* 絵 */
TAN.forEach(u=>{if(u.im)ART_IMG[u.id]={src:`img/e_${u.id}.webp`,at:u.im.slice(0,2),r:u.im[2],...u.mv}});
const paintArt=()=>app.querySelectorAll("canvas[data-t]").forEach(c=>ART(c,c.dataset.t,{y:+c.dataset.y,z:+(c.dataset.z||1),still:c.dataset.s}));
const T_=(u,k)=>k==null?u:{...u.tops[k],id:u.id},nm=(u,k)=>k==null?u.name:`${u.name}　${u.ks[k]}`;
const thumb=(t)=>t.im||t.th?`<img class="th" loading="lazy" src="img/t_${t.art||t.id}.webp" alt="">`:`<canvas data-t="${t.art||t.id}" data-y=".5" data-z="1.05" data-s="1"></canvas>`;
const hook=(t,s="<br>")=>t.hook.join(s);
const tops=u=>u.tops?u.tops.map((_,k)=>k).sort((a,b)=>u.ord.indexOf(a)-u.ord.indexOf(b)):[null];
const nowK=u=>tops(u).find(k=>leftU(u,k))??tops(u)[0];
const inS=(s,g=S.stage)=>TAN.filter(u=>u.subject===s&&u.stage===g);
const nextU=s=>{const l=inS(s),o=l.filter(u=>leftU(u));return o.filter(u=>S.last[u.id]).sort((a,b)=>S.last[b.id]-S.last[a.id])[0]||o.find(u=>u.im||u.tops)||o[0]||l[0]};
const seg=()=>`<div class="sgm" role="group" aria-label="学年">${STG.map(g=>`<button data-a="g:${g}" class="${g===S.stage?"on":""}" aria-pressed="${g===S.stage}" ${TAN.some(u=>u.stage===g)?"":"disabled"}>${g}</button>`).join("")}</div>`;

/* ホーム：カード → 月丸 → 今日のレッスン → 3つの枠 → ほかの練習 → 今日のクエスト */
const GOAL=2; // 1日のレッスンのめやす
let hs=null; // ホームで選んだ教科。選ぶまでは、しばらく解いていない教科をおまかせで出す
const lastS=s=>Math.max(0,...TAN.filter(u=>u.subject===s).map(u=>S.last[u.id]||0));
const autoS=()=>{const l=SUB.filter(s=>inS(s).some(u=>leftU(u)));return(l.length?l:SUB).sort((a,b)=>lastS(a)-lastS(b))[0]};
const cardH=()=>{const c=S.card||{},m=leftM();return `<span class="a">${rn(S.rank)}</span><span class="b"><span><small>${top()?"全部の模試に":"志望校まであと"}</small><b>${top()?`<i class="gk">合格</i>`:pct(goal())}</b></span>${c.to?`<span><small>偏差値</small><i>${hen(S.rank)}</i></span>`:""}</span><span class="d ${S.back?"dn":""}">${gem(S.rank)}</span><span class="e"><u><i style="width:${top()?100:S.back?0:Math.round(100-100*m/NEED[S.rank])}%"></i></u><span><b>${esc(c.name||"ニックネーム")}</b><b class="g">${c.school?esc(c.school):c.und?"志望校はこれから":"志望校を決める"}</b></span></span>`};
const row2=(a,ic_,t,d,x={})=>`<button class="mo ${x.c||""}" data-a="${a}"><i>${ic(ic_)}${x.n?`<em>${x.n}</em>`:""}</i><span><b>${t}</b><small>${d}</small></span>${ic("go")}</button>`;
function home(keep){from=null;
  if(!S.card){Shirase.fresh();return first()}
  const t=today(),n=S.days[t]||0,sj=hs||autoS(),u=nextU(sj),k=nowK(u),T=T_(u,k),lu=leftU(u,k),pc=nextCell(u,k),cnt=pick(cell(u,...pc)).length,m=leftM(),ng=ngs(),q=quest(),face=S.back?"sad":S.idle>2?"sulk":n>=GOAL?"happy":n?"joy":night()?"sleepy":"normal";
  draw("ho nv",`<div class="hh"><b>BLACK RANK</b><button class="ib" data-a="set" aria-label="設定">${ic("set")}</button></div>
  <div class="hb"><button class="cardk" data-a="rk">${cardH()}</button>
  ${open_()?`<button class="bt" style="margin-top:12px" data-a="moshi">${mName()}を受ける</button>`:`<p class="mt">${S.back?`${DAY.down}日以上休んだので、ランクが下がっています。<br>あと${S.back}回のレッスンで、${rn(Math.min(6,S.rank+S.lost))}にもどります。`:top()?"全部の模試に合格しました":`${mName()}まで、あと<b>${m}</b>問`}</p>`}
  <div class="tm"><img src="img/chara/cat_${face}.webp" alt="月丸" width="64" height="64"><p>${msg()}</p></div>
  ${Shirase.html()}<section class="tl"><div class="tlh"><h2>今日のレッスン</h2><span><b>${n}</b>／${GOAL}回</span></div><div class="gb" aria-hidden="true">${Array.from({length:GOAL},(_,i)=>`<i class="${i<n?"on":""}"></i>`).join("")}</div>
  <div class="cp" role="group" aria-label="教科">${SUB.map(x=>`<button data-a="hs:${x}" class="${x===sj?"on":""}" aria-pressed="${x===sj}">${x}</button>`).join("")}</div>
  <button class="tu" data-a="in:${u.id}:${k??""}"><canvas data-t="${T.art||u.id}" data-y=".4" data-z=".9"></canvas><span><em>${nm(u,k)}</em><b>${hook(T,"<wbr>")}</b><small>${u.stage}　${LV[pc[1]]}${cnt}問${hs?"":"　おまかせ"}</small></span></button>
  <button class="bt" data-a="st">${lu?"レッスンをはじめる":"もう一度解く"}</button></section>
  <div class="t3"><div>${ic("fire")}<p><b>${S.str.n}</b>日</p><small>${S.str.n?"つづいています":"連続の日数"}</small></div><div>${ic("pt")}<p><b>${S.pt}</b></p><small>ポイント</small></div><button data-a="rk">${ic("tk")}<p><b>${S.tk}</b>枚</p><small>おやすみ券</small></button></div>
  <h2 class="h2">ほかの練習</h2><div class="ml">
  ${row2("les","les","単元を選んで解く","中1から中3の5教科、135単元".replace("135",TAN.length))}
  ${row2("gm:","star","勉強ゲーム","都の地図から10本。年表、敬語、元素、数式など",{c:"pic"})}
  ${row2("in:e2-listen:","ear","英語の聞き取り","英語の音声を聞いて答える")}
  ${row2("gm:kakita","pen","漢字の書き取り","指で書いて答える。10問を何秒で書けるか")}
  ${ng.length?row2("rv","re","まちがえた問題",`もう一度解く。まずは「${U[UO[ng[0]]].name}」から`,{n:ng.length>99?"99":ng.length}):""}</div>
  <section class="tl qs"><div class="tlh"><h2>今日のクエスト</h2><span>${q.every(x=>x[1]>=x[2])?"全部できました":`全部で${QP}ポイント`}</span></div><ul>${q.map(([x,a,b])=>`<li class="${a>=b?"ok":""}"><i></i><span>${x}</span><b>${Math.min(a,b)}／${b}</b></li>`).join("")}</ul></section></div>`,
  {in:enter,nws(){Shirase.close();home(1)},hs(x){hs=x;home(1)},st(){const s=[u.id,...pc,k??""].join("|");if(!lu||sheets[s]?.res)delete sheets[s];load([u.id],()=>sheet(s))},les:()=>subj(sj),set:()=>setting(0,home),rk:()=>rank(),moshi:moshiIntro,rv:review,gm:g=>game(g||null)},keep===1);tab("home");paintArt()}
/* 教科の単元一覧 */
let from=null,sel_={};
const SV={geo:["地理",/^g/],his:["歴史",/^h/],civ:["公民",/^c/]};
const gst=id=>{const u=U[id],a=u&&idsOf(u).length;return{u,p:a?1-leftU(u)/a:0}};
function subj(s,keep){const so=s==="社会",v=so?SV[S.sv]?S.sv:"geo":"",l=(v==="civ"?inS(s,"中3"):inS(s)).filter(u=>!v||SV[v][1].test(u.id)),gl=v==="geo"?CHIKYU.html(gst,S.gj):"";S.sj=s;from=()=>subj(s);
  draw("nv",`<h1 class="h1">レッスン</h1><div class="sjt" role="group" aria-label="教科">${SUB.map(x=>`<button data-a="sub:${x}" class="${x===s?"on":""}" aria-pressed="${x===s}">${x}</button>`).join("")}</div>${so?`<div class="sgm sv" role="group" aria-label="分野">${Object.entries(SV).map(([k,[n]])=>`<button data-a="sv:${k}" class="${k===v?"on":""}" aria-pressed="${k===v}">${n}</button>`).join("")}</div>`:""}${gl||(v==="civ"?"":seg())+`<div class="ot" style="margin-top:6px">${l.map(u=>{const k=nowK(u),n=leftU(u);return row(u,k,u.name,n===idsOf(u).length?`${n}問`:n?`のこり${n}問`:"済み")}).join("")||`<p class="s" style="padding:24px 0">${S.stage}の${s}は準備中です</p>`}</div>`}`,
  {back:()=>gl&&S.gj?acts.jp(0):home(),in:enter,sub(x){S.sj=x;save();subj(x)},g(g){S.stage=g;save();subj(s,1)},sv(x){S.sv=x;save();subj(s,1)},
   jp(x){x=+x;if(x===S.gj)return;S.gj=x;save();SFX.play("whoosh");const g=app.querySelector(".gst");g.classList.toggle("jp",!!x);g.querySelector(".gw").inert=!!x;g.querySelector(".gj").inert=g.querySelector(".gbk").inert=!x;g.querySelector(".gpl").textContent=x?"日本":"世界";if(x)seeMap(still?"auto":"smooth")}},keep);tab("les");if(gl&&S.gj&&!keep)seeMap("auto");paintArt()}
// 小さい画面でも、日本の地図が下のメニューにかくれない所まで動かす
const seeMap=behavior=>{const r=app.querySelector(".gst").getBoundingClientRect(),o=Math.min(r.top-10,r.top+r.width-(innerHeight-84));if(o>0)scrollBy({top:o,behavior})};
window.globeOK=()=>{if(app.querySelector(".sv")&&!app.querySelector(".gl")&&S.sv==="geo")subj("社会",1)};
const row=(u,k,name,n)=>`<button data-a="in:${u.id}:${k??""}">${thumb(T_(u,k))}<span><em class="nm">${name}</em><b class="kp">${hook(T_(u,k),"<wbr>")}</b><small>${n}</small></span></button>`;
/* レッスンの入口 */
const LS=[["基礎から","やさしい問題から始める"],["ふつう","ふつうの問題から始める"],["得意","むずかしい問題から始める"]],LO=[[0,1,2,3],[1,2,3,0],[2,3,1,0]];
const nextCell=(u,k)=>{const ks=ksOf(u,k);for(const l of LO[S.card?.lv]||LO[0])for(const a of ks)if(left(cell(u,a,l)))return[a,l];return[ks[0],[0,1,2,3].find(l=>cell(u,ks[0],l).length)]};
function enter(id,k,keep){k=k===""||k==null?null:+k;const u=U[id],T=T_(u,k),ks=ksOf(u,k),key=id+(k??""),n=leftU(u,k),m=leftM(),t=leftT(u),all=idsOf(u,k).length,bank=u.b[0]>=5;
  let p=sel_[key];
  if(!p||left(cell(u,...p))===0&&keep!==1)p=nextCell(u,k);sel_[key]=p;
  const pc=cell(u,...p),re=!left(pc),cnt=pick(pc).length,b1=(a,l)=>{const c=cell(u,a,l),r=left(c);return c.length?`<button class="${r?"":"d"} ${a===p[0]&&l===p[1]?"p":""}" data-a="lv:${a}:${l}" aria-label="${u.ks[a]} ${LV[l]} ${r?`のこり${r}問`:"済み"}">${stone(u,a,l,1-r/c.length)}${r?`<em>${r}</em>`:""}</button>`:`<i class="no0"></i>`};
  const others=u.tops?tops(u).filter(i=>i!==k).map(i=>row(u,i,nm(u,i),leftU(u,i)?`のこり${leftU(u,i)}問`:"済み")):inS(u.subject,u.stage).filter(x=>x!==u&&leftU(x)).slice(0,3).map(x=>row(x,nowK(x),x.name,`のこり${leftU(x)}問`));
  draw("en",`<canvas class="ea" data-t="${T.art||id}" data-y=".5"></canvas>${top_(from?"もどる":"ホームへもどる",`${u.subject}　${u.stage}`)}<div class="eh"><p class="nm">${nm(u,k)}</p><h1>${hook(T)}</h1></div>
  <div class="es"><p class="cn"><small>${n?"このレッスンのあと":"できるようになったこと"}</small>${n?T.can:T.can.replace(/ようになる$/,"")}</p>
  ${ks.length===1?`<div class="mx pa">${LV.map((x,i)=>`<span>${b1(ks[0],i)}<u>${x}</u></span>`).join("")}</div>`:`<div class="mx"><u></u>${LV.map(x=>`<u>${x}</u>`).join("")}${ks.map(a=>`<span>${u.ks[a]}</span>${LV.map((_,l)=>b1(a,l)).join("")}`).join("")}</div>`}
  <div class="stk"><button class="bt" data-a="go">${ks.length>1?`<span>${u.ks[p[0]]}<br><small>${LV[p[1]]}${cnt}問を${re?"もう一度":""}解く</small></span>`:`${LV[p[1]]}${cnt}問を${re?"もう一度":""}解く`}</button></div>
  <p class="c s" style="margin-top:12px">${n?`全部で${all}問。${top()?`のこり${n}問`:m>n?`解き終わると、模試まであと${m-n}問`:m?"解き終わると、模試を受けられる":"いま、模試を受けられる"}`:`<button class="lk" data-a="ans">この単元の問いの答えを見る</button>`}</p></div>
  <div class="ot">${bank?`<button class="boss ${t?"":"on"}" ${t?"disabled":""} data-a="test">${cat(t?"think":"sulk",54)}<b>${S.t[id]?"月丸のテストに合格しました":t?`月丸のテストまで あと${t}問`:"月丸のテストを受ける"}</b></button>`:""}${others.length?`<h2 style="margin-top:28px">${u.tops?u.name+"のほかの問い":u.subject+"のほかの問い"}</h2>${others.join("")}`:""}</div>`,
  {back(){const f=from;from=null;f?f():home()},in:enter,lv(a,l){sel_[key]=[+a,+l];enter(id,k,1);
    // 始めるボタンが画面の外なら、選んだマスが見えるままで、ボタンが見える所まで動かす
    const g=app.querySelector(".stk").getBoundingClientRect(),c=app.querySelector(".mx .p").getBoundingClientRect(),d=Math.min(g.bottom+18-innerHeight,c.top-40);if(d>0)scrollBy({top:d,behavior:still?"auto":"smooth"})},ans:()=>reveal(u,k),test:()=>testIntro(u,()=>enter(id,k)),go(){const s=[id,...p,k??""].join("|");if(re)delete sheets[s];load([id],()=>sheet(s))}},keep);
  paintArt();pour(u);addU(id).catch(()=>{});if(!n&&!S.seen[key])later(()=>reveal(u,k),1500)}
/* 最後まで解くと、入口の問いの答えが出る */
function reveal(u,k){const T=T_(u,k);S.seen[u.id+(k??"")]=1;save();draw("en rv",`<canvas class="ea" data-t="${T.art||u.id}" data-y=".5"></canvas><div class="top"><span></span><span>${u.subject}　${u.stage}</span></div><div class="sp"></div><p class="nm">${nm(u,k)}</p><p class="s" style="font-size:16px">${hook(T,"")}</p><h1 style="margin:10px 0 14px">${T.ans}</h1><p style="line-height:1.9">${T.more}</p><p class="cn" style="margin-top:20px"><small>できるようになったこと</small>${T.can.replace(/ようになる$/,"")}</p><button class="bt" data-a="n">つぎの問いへ</button>`,
  {n(){const a=u.tops&&leftU(u)?u:nextU(u.subject);enter(a.id,nowK(a))}});paintArt()}
/* 1枚の紙 */
let sheets={};
const pick=ids=>{if(ids.length<=RULE.sheet+1)return ids;const o=ids.filter(i=>!S.done[i]);return(o.length?o:shuf(ids)).slice(0,RULE.sheet)};
const parse=id=>{if(id==="rv")return{u:null,ti:"まちがえた問題"};const[a,k,l,t]=id.split("|");return{u:U[a],k:+k,l:+l,t,ti:`${U[a].ks[k]}　${LV[l]}`}};
const newSheet=id=>{const{u,k,l}=parse(id);return sheets[id]={qs:(u?pick(cell(u,k,l)):ngs().slice(0,RULE.sheet)).map(i=>KT.make(Q[i]))}};
const review=()=>{delete sheets.rv;const l=ngs().slice(0,RULE.sheet);if(!l.length)return home();load([...new Set(l.map(i=>UO[i]))],()=>sheet("rv"))};
// 同じ文章の問題が続くときは、2問目から文章をたたむ
const qt=(sh,i)=>{const q=sh.qs[i].q,p=sh.qs[i-1]?.q;if(!q.p||!p||p.p!==q.p)return q.t;const n=q.t.search(/<b>問い<\/b>/);return n>0?`<details class="ps2"><summary>文章をもう一度読む</summary>${q.t.slice(0,n)}</details>${q.t.slice(n)}`:q.t};
const bindIn=(sh,f)=>app.querySelectorAll("input[data-i]").forEach(n=>n.oninput=()=>{sh.qs[n.dataset.i].a[n.dataset.j]=n.value;f(n)});
function sheet(id,keep){
  const sh=sheets[id]||newSheet(id),{u,ti}=parse(id);if(sh.res)return result(id,keep);
  const need=()=>sh.qs.map((x,i)=>KT.full(x)?0:i+1).filter(Boolean),lab=()=>{const n=need();return n.length?`のこり　${n.join("、")}番`:"答え合わせをする"};
  draw("",`${top_("もどる",ti)}${sh.qs.map((x,i)=>`<section class="q"><div class="qt"><span class="n">${i+1}</span>${qt(sh,i)}</div>${figH(x.q.fig)}${KT.html(x,i)}</section>`).join("")}<div class="sp"></div><button class="bt" id="chk" style="margin-top:18px" data-a="chk" ${need().length?"disabled":""}>${lab()}</button>`,
  {back:()=>back_(id),...KT.acts(i=>sh.qs[i],()=>sheet(id,1)),
   chk(){if(need().length)return;KT.stop();sh.res=sh.qs.map(KT.ok);sh.up=studied(sh.qs.map(x=>x.q),sh.res);if(u)S.last[u.id]=Date.now();save();SFX.play(sh.up.back?"fanfare":sh.res.every(Boolean)?"chord":"ord",3);result(id)}},keep);
  bindIn(sh,()=>{const b=$("#chk");b.disabled=!!need().length;b.textContent=lab()})}
function result(id,keep){
  const sh=sheets[id],{u,ti}=parse(id),m=leftM(),t=u?leftT(u):0,bank=u&&u.b[0]>=5,ok=sh.res.filter(Boolean).length,up=sh.up||{},nx=ngs().length,til=(h,n,z)=>`<div class="tile"><span class="s">${h}</span><br><b>${n?`あと <span class="n g">${n}</span> 問`:`<span class="g" style="font-size:18px;line-height:41px">${z}</span>`}</b></div>`;
  draw("",`${top_("もどる",`${ti}　答え合わせ`)}<div class="rs"><b>${sh.qs.length}問中 ${ok}問 正解</b><span>${up.pt?`+${up.pt}ポイント`:""}${up.qp?`　クエスト +${up.qp}ポイント`:""}${up.back?`　${rn(S.rank)}にもどりました`:up.wait?`　あと${up.wait}回でランクがもどる`:""}</span></div>${sh.qs.map((x,i)=>{const o=sh.res[i],re=sh.re===i;return `<section class="q"><div class="qt">${re?"":mark(o)}<span class="n">${i+1}</span>${qt(sh,i)}</div>${re?figH(x.q.fig)+KT.html(x,i)+`<button class="bt" style="margin-top:12px" id="chk" data-a="re" ${KT.full(x)?"":"disabled"}>この答えにする</button>`:`<div class="ex">${o?`<b class="g">${KT.ans(x.q)}</b>${x.q.wr?`<br>${KT.my(x)}`:""}`:`${KT.my(x)}<br>正しい答えは <b class="g">${KT.ans(x.q)}</b>`}<br>${x.q.e}${o?"":`<br><button class="rt" data-a="retry:${i}">もう一度答える</button>`}</div>`}</section>`}).join("")}
  <div class="sp"></div><div class="${bank?"two":""}" style="margin:18px 0 12px">${S.back?til("ランクがもどるまで",0,`あと${S.back}回`):til(top()?"志望校ランク":mName(),m,top()?"合格":"受けられます")}${bank?til("月丸のテスト",S.t[u.id]?0:t,S.t[u.id]?"合格":"受けられます"):""}</div>
  <button class="bt" data-a="next">${u?"つぎの問題を選ぶ":nx?"つづきを解く":"ホームへ"}</button>`,
  {back:()=>leave(id),next:()=>u?leave(id):review(),retry(i){sh.re=+i;sh.qs[i]={...KT.make(sh.qs[i].q),h:sh.qs[i].h};result(id,1)},...KT.acts(i=>sh.qs[i],()=>result(id,1)),
   re(){const i=sh.re,x=sh.qs[i];if(!KT.full(x))return;KT.stop();sh.res[i]=KT.ok(x);sh.re=null;if(sh.res[i]){S.done[x.q.id]=1;save()}SFX.play(sh.res[i]?"ok":"ng");result(id,1)}},keep);
  bindIn(sh,n=>{$("#chk").disabled=!KT.full(sh.qs[n.dataset.i])})}
const back_=id=>{KT.stop();const{u,t}=parse(id);u?enter(u.id,t):home()};
function leave(id){delete sheets[id];back_(id)}

/* 問題を選ぶ: 解いたことのある問題を先に出す。POOL=いまの勝負に出す問題 */
let POOL=[];
const four=q=>q.c&&q.c.length===4&&q.ans===0;
const choose=(f,n,not=[])=>{const p=shuf(POOL.filter(q=>four(q)&&f(q)&&!not.includes(q.id)));p.sort((a,b)=>(S.done[b.id]||0)-(S.done[a.id]||0));return shuf(p.slice(0,n))};
const usePool=us=>POOL=us.flatMap(u=>idsOf(u).map(i=>Q[i]));
// 模試: よく解いた単元から、教科がかたよらないように選ぶ
function moshiUnits(){const sc=u=>idsOf(u).length-leftU(u),l=shuf(TAN.filter(u=>u.b[0]&&u.b[1]&&u.b[2]&&(u.stage===S.stage||sc(u)))).sort((a,b)=>sc(b)-sc(a)),o=[],n=[0,0,0],full=()=>n[0]>=5&&n[1]>=RULE.hands&&n[2]>=12;
  for(const dup of[0,1])for(const u of l)if(!o.includes(u)&&o.length<4&&(dup?!full():!o.some(x=>x.subject===u.subject))&&(sc(u)||!full())){o.push(u);u.b.forEach((v,i)=>n[i]+=v)}return o}

/* 月丸のテスト */
function testIntro(u,back){draw("dark",`${top_("もどる",`${u.subject}　${u.name}`)}<div class="c" style="margin-top:14px"><div style="font-size:36px;font-weight:700;line-height:1.3">月丸のテスト</div><p style="margin-top:8px;font-size:17px">月丸に5問教えてください</p></div>${cat("sulk",210,"k").replace('style="','style="margin:22px auto;')}<p class="c" style="font-size:17px;line-height:1.8">月丸は、教わったとおりに答えます。<br>月丸が<b class="g">${RULE.pass}点</b>を取ると合格です。</p><div class="sp"></div><button class="bt" data-a="go">月丸に教える</button>`,
  {back:()=>back(),go:()=>load([u.id],()=>{usePool([u]);teach({title:"月丸の小テスト",u,back,end:null})})})}
function teach(T){T.qs=choose(q=>q.n,5).map(q=>({q,a:null,o:shuf([0,1,2,3])}));T.i=0;ask(T)}
function ask(T){const x=T.qs[T.i],n=5-T.i;
  draw("room",`<div class="top"><span>${T.title}</span><span>${n>1?`あと${n}問`:"最後の1問"}</span></div><div class="say">${x.q.t.replace(/答えてください。$/,"教えて。").replace(/選んでください。$/,"教えて。")}</div>${cat(["think","normal"][T.i%2],124,"k").replace('style="','style="margin:12px auto 10px;')}<div class="op">${x.o.map(o=>`<button data-a="t:${o}">${x.q.c[o]}</button>`).join("")}</div><div class="nb end" style="flex:1">${T.qs.slice(Math.max(0,T.i-1),T.i).map(line).join("")}</div>`,
  {t(o){if(x.a!==null)return;x.a=+o;app.querySelectorAll(".op button").forEach(b=>b.classList.toggle("on",b.dataset.a==="t:"+o));$(".nb").insertAdjacentHTML("beforeend",`<div class="hd w"><span>${x.q.n} → ${x.q.c[o]}</span></div>`);const w=$(".hd.w"),x_=w.firstChild;x_.style.cssText="animation:none;max-width:none";const f=w.clientWidth/x_.offsetWidth;x_.style.cssText="";if(f<1)w.style.fontSize=19*f*.97+"px";later(()=>{++T.i<5?ask(T):exam(T)},1050)}})}
const line=x=>`<div class="hd">${x.q.n} → ${x.q.c[x.a]}</div>`;
function exam(T){
  const good=T.qs.filter(x=>x.a===0).length,sc=good*20,bad=5-good,pass=sc>=RULE.pass;T.try=(T.try||0)+1;if(T.first===undefined)T.first=sc;
  draw("room",`<div class="top"><span>${T.title}</span><span>${T.try>1?T.try+"回目":""}</span></div><div class="row" id="hd">${cat("think",104)}<div class="say l">教わったとおりに書いたよ。</div></div>
  <div class="nb pp" style="flex:1"><div class="hd v" style="padding-left:0">名前　月丸</div>${T.qs.map((x,i)=>`<div class="hd r">${mark(x.a===0)}${i+1}　${x.q.c[x.a]}</div>`).join("")}<div id="sc"></div></div><div id="ft" style="min-height:66px;padding-top:12px"></div>`,
  {fix:()=>fix(T),end:()=>testEnd(T,pass)});
  const rows=[...app.querySelectorAll(".r")];rows.forEach((r,i)=>later(()=>{r.classList.add("v")},700+i*620));
  later(()=>{$("#sc").innerHTML=`<div class="sc">${sc}</div>`;const w=T.qs.map((x,i)=>x.a?i+1:0).filter(Boolean);
    $("#hd").innerHTML=`${cat(bad?pass?"surprised":"sad":"joy",104)}<div class="say l">${bad?w.length>1?`${w.length}問もちがうって。`:`${w[0]}番がちがうって。`:"全部合ってた。"}</div>`;
    $("#ft").innerHTML=T.end?`<button class="bt" data-a="end">つぎへ</button>`:bad?`<button class="bt" data-a="fix">ノートを直す</button>`:`<button class="bt" data-a="end">結果を見る</button>`},700+5*620+300)}
/* ノートのまちがいを、さわって探す */
function fix(T){T.order=T.order||shuf([0,1,2,3,4]);note(T,{msg:"どの行がまちがっているか、さわってください。"})}
function note(T,v){
  const bad=T.qs.filter(x=>x.a).length,sel=v.sel===undefined?null:T.qs[v.sel];
  draw("room",`<div class="top"><span>月丸のノート</span><span>${bad?`まちがいは、あと${bad}つ`:""}</span></div>
  <div class="nb nn" style="margin-top:4px">${T.order.map(i=>{const x=T.qs[i],s=v.sel===i;return `<button data-a="l:${i}" class="${(v.safe||[]).includes(i)?"ok":""} ${s?"x":""}">${x.q.n} → ${s?`<s>${x.q.c[x.a]}</s>`:x.fixed?`<span class="g">${x.q.c[0]}</span>`:x.q.c[x.a]}</button>`}).join("")}</div>
  ${sel?`<p style="margin:16px 0 10px;font-weight:700">正しい答えを選んでください。</p><div class="op two">${sel.o.map(o=>`<button style="font-size:15.5px;padding:6px 12px;text-align:center" data-a="c:${o}" ${o===sel.a||(sel.ng||[]).includes(o)?"disabled":""}>${sel.q.c[o]}</button>`).join("")}</div>${(sel.ng||[]).length?`<p class="s" style="margin-top:8px">ちがいます。もう一度選んでください。</p>`:""}`
  :v.why?`<div class="why"><b class="g">${v.why.n} → ${v.why.c[0]}</b><br>${v.why.e}</div><div class="row" style="margin-top:14px">${cat("joy",92)}<div class="say l">直したよ。</div></div>`
  :`<div class="row" style="margin-top:18px">${cat("think",96)}<div class="say l" style="font-size:16.5px">${v.msg}</div></div>`}
  <div class="sp"></div>${bad?"":`<button class="bt" data-a="again">もう一度テストを受ける</button>`}`,
  {l(i){i=+i;const x=T.qs[i];if(x.a)note(T,{sel:i,safe:v.safe});else note(T,{msg:x.fixed?"そこは、もう直したよ。":"そこは合っているよ。別の行をさわってください。",safe:[...new Set([...(v.safe||[]),i])]})},
   c(o){o=+o;if(o===0){sel.a=0;sel.fixed=1;note(T,{why:sel.q,safe:v.safe})}else{(sel.ng=sel.ng||[]).push(o);note(T,v)}},again:()=>exam(T)},1)}
function testEnd(T,pass){if(T.end)return T.end(pass);S.t[T.u.id]=1;save();
  draw("dark",`<div class="top"><span>${T.u.subject}　${T.u.name}</span><span>月丸のテスト</span></div><div class="c" style="margin-top:20px"><div style="font-size:42px;font-weight:700;line-height:1.3">合格です</div><p style="margin-top:10px;font-size:17px;line-height:1.8">${T.first===100?"月丸が1回で100点を取りました。":`はじめは${T.first}点でした。<br>ノートを直して、100点になりました。`}</p></div>${cat("happy",220,"k").replace('style="','style="margin:26px auto;')}<div class="sp"></div><div class="bts"><button class="bt" data-a="u">つぎの問題を選ぶ</button><button class="bt o" data-a="t">もう一度、別の問題で教える</button></div>`,{u:()=>T.back(),t:()=>teach({...T,qs:null,order:null,try:0,first:undefined})})}

/* 模試 */
let M=null;
const GAMES=[["うそを見やぶる","うそのカードをめくってください",uso],["光をとどける","光を宝石まで通してください",hikari],["月丸の本番","月丸に5問教えてください",()=>teach({title:"月丸の本番",end:done_})]];
function moshiIntro(){if(S.back)return home();if(!M||M.r.length>2)M={r:[],to:Math.min(6,S.rank+1),us:moshiUnits()};if(!M.us.length){M=null;return home()}load(M.us.map(u=>u.id),()=>{usePool(M.us);moshi()})}
const tint=(r,y=110)=>`background:radial-gradient(430px 340px at 50% ${y}px,${RC[r]},#0f1012 68%,#0a0a0c)`;
function moshi(){const n=M.r.length,win=M.r.filter(Boolean).length;
  draw("em",`${top_("ホームへもどる",n?`${n}つ終わりました`:"")}<div class="c"><div style="width:96px;margin:0 auto">${gem(M.to)}</div><div style="font-size:32px;font-weight:700;line-height:1.3">${RN[M.to]}模試</div><p style="margin-top:4px">3つのうち2つ勝つと合格です</p></div>${GAMES.map((g,i)=>`<div class="st" style="${i===n?"border-color:var(--g)":i>n?"opacity:.6":""}"><span class="n">${i+1}</span><span><b>${g[0]}</b><br><span class="s">${g[1]}</span></span><b class="${M.r[i]?"g":"s"}">${i<n?M.r[i]?"勝ち":"負け":""}</b></div>`).join("")}<div class="sp"></div><button class="bt" data-a="go">${n?`${n+1}つ目の勝負へ`:"模試を受ける"}</button>`,{back:()=>home(),go:()=>GAMES[n][2]()},0,tint(M.to))}
function done_(w){M.r.push(!!w);if(M.r.length<3)return moshi();
  const win=M.r.filter(Boolean).length,up=win>=2,old=S.rank,to=M.to;M=null;if(up&&S.rank<to){S.rank=to;S.at=nDone();save()}SFX.play(up?"fanfare":"glitch");
  draw(up?"big":"em",`<div class="top"><span>模試の結果</span><span>${win}勝${3-win}敗</span></div><div class="c"><div style="width:min(220px,34dvh);margin:22px auto 0;filter:${up?"drop-shadow(0 0 36px #ffffff44)":"grayscale(1) brightness(.6)"}">${gem(to)}</div><div style="font-size:38px;font-weight:700;line-height:1.3;margin-top:8px">${up?rn(to):"今回は不合格です"}</div><p style="font-size:17px;margin-top:4px">${up?old<to?`${rn(old)}から上がりました`:"また合格しました":"ランクは下がりません。<br>もう一度受けられます。"}</p></div>
  ${up?`<div class="two" style="margin-top:24px"><div class="tile"><span class="s">${top()?"全部の模試に":"志望校まであと"}</span><br><b class="n g pc">${top()?"合格":pct(goal())}</b></div><div class="tile"><span class="s">${top()?"解いた問題":mName()}</span><br><b style="white-space:nowrap">${top()?`<span class="n g">${nDone()}</span> 問`:`あと <span class="n g">${leftM()}</span> 問`}</b></div></div>`:""}<div class="sp"></div><div class="bts">${up?"":`<button class="bt" data-a="again">もう一度受ける</button>`}<button class="bt ${up?"":"o"}" data-a="h">ホームへ</button></div>`,{h:()=>home(),again:moshiIntro},0,tint(to,250))}

/* 勝負の終わり */
function over(cls,win,big,txt){draw(cls,`<div class="top"><span>${RN[M.to]}模試</span><span>${M.r.length+1}つ目</span></div><div class="sp"></div><div class="c"><div style="font-size:40px;font-weight:700;line-height:1.3">${win?"勝ちです":"負けです"}</div><p style="font-size:17px;margin-top:8px">${big}</p>${cat(win?"joy":"sulk",170).replace('style="','style="margin:24px auto;')}<p>${txt}</p></div><div class="sp"></div><button class="bt" data-a="n">つぎへ</button>`,{n:()=>done_(win)})}

/* うそを見やぶる */
function uso(){const U={qs:choose(q=>q.w,RULE.hands),i:0,sum:0};hand(U)}
function hand(U){const q=U.qs[U.i],o=shuf([0,1,2,3]),out=[];let end=null;const G=[0,1,3,6];
  const paint=()=>{const n=out.length;
    draw("tb",`<div class="top"><span>${U.i+1}枚目の本物　全部で${RULE.hands}枚</span><span>宝石 <b class="g">${U.sum}</b> 個</span></div><p style="font-size:18px;font-weight:700;line-height:1.55;min-height:56px">${q.b}</p>
    <div class="cds">${o.map(i=>{const x=out.includes(i),r=end!==null&&i===0;return `<button class="cd ${x?"out":r?"real":""}" ${x||end!==null?"disabled":""} data-a="f:${i}">${x?`<b>うそ</b><i>${q.c[i]}</i><span>${q.w[i]}</span>`:`${r?"<b>本物</b>":""}<span>${q.c[i]}</span>`}</button>`}).join("")}</div>
    <div class="sp"></div>${end===null?n?`<div class="two" style="align-items:center"><button class="bt o" data-a="stop">${G[n]}個でやめる</button><div class="c" style="font-size:15px;line-height:1.5"><b class="g">つぎに当てると${G[n+1]}個</b><br><span class="s">はずすと${G[n]>>1}個</span></div></div>`:`<p class="c s" style="min-height:56px;display:grid;place-items:center;font-size:16px">うそだと思うカードをめくってください</p>`
    :`<p class="c" style="margin:0 0 12px;font-weight:700">${end[1]}<br><span class="g" style="font-size:22px">宝石 ${end[0]}個</span></p><button class="bt" data-a="n">${U.i<RULE.hands-1?"つぎの4枚へ":"結果を見る"}</button>`}`,
    {f(i){i=+i;if(i===0){end=[G[out.length]>>1,"めくったのは、本物でした。"]}else{out.push(i);if(out.length===3)end=[6,"うそを全部見やぶりました。"]}if(end)U.sum+=end[0];paint()},stop(){end=[G[out.length],"ここでやめました。"];U.sum+=end[0];paint()},
     n(){if(++U.i<RULE.hands)return hand(U);const w=U.sum>=RULE.uso;over("tb",w,`宝石を${U.sum}個集めました`,w?"":`${RULE.uso}個集めると勝ちです。`)}},1)};
  paint();scrollTo(0,0)}

/* 光をとどける: 選んだ石の問題に正解すると光がそこへ進み、まちがえると別の石へ曲がる */
function hikari(){
  const N=5,HQ=POOL.filter(q=>q.hikari&&four(q)),multi=new Set(HQ.map(q=>U[q.u].subject)).size>1,lab=q=>multi?U[q.u].subject:LV[q.lv-1],TPS=[...new Set(HQ.map(lab))],w0=HQ.map(lab);
  const kind=[];for(let r=0;r<N;r++)for(let c=0;c<N;c++)kind.push(shuf(TPS.concat(w0))[0]);
  const path=[[4,2]],used=[],gems=shuf([0,1,2,3,4]).slice(0,3).sort();let left=RULE.steps,sel=null,cur=null,msg=null,end=null,o=null;
  const can=()=>{const [r,c]=path[path.length-1];return [[r-1,c],[r,c-1],[r,c+1]].filter(([a,b])=>b>=0&&b<N&&(a>=0||gems.includes(b))&&!path.some(p=>p[0]===a&&p[1]===b))};
  const X=c=>39+c*78,Y=r=>104+r*78;
  const ask_=k=>{let p=choose(q=>q.hikari&&lab(q)===k,1,used)[0]||choose(q=>q.hikari,1,used)[0]||choose(q=>q.hikari,1)[0];used.push(p.id);return p};
  const paint=()=>{const cs=end?[]:can(),col=["#e0526a","#59b98a","#5b8df0"];
    const pts=[[X(2),Y(4)+50],...path.map(([r,c])=>[X(c),r<0?46:Y(r)])],d="M"+pts.map(p=>p.join(" ")).join("L");
    draw("sky",`<div class="top"><span>光をとどける</span><span>${end?"":`のこり${left}手`}</span></div><p style="font-size:18px;font-weight:700;line-height:1.5">${end?end[1]:cur?"問題に答えてください":"光を進める白い石を選んでください"}</p>
    <svg class="bd" viewBox="0 0 390 470" role="group" aria-label="石の盤">${Array.from({length:25},(_,i)=>{const r=i/5|0,c=i%5,on=path.some(p=>p[0]===r&&p[1]===c),s=!cur&&cs.some(p=>p[0]===r&&p[1]===c),t=cur&&sel[0]===r&&sel[1]===c;return `<g class="${s?"can":""}" ${s?`data-a="s:${r}:${c}" role="button" tabindex="0" aria-label="${kind[i]}の石"`:""}><rect x="${X(c)-33}" y="${Y(r)-33}" width="66" height="66" rx="10" fill="${on?"#e3c48d30":s||t?"#f4f3f0":"#1a1c25"}" stroke="${on?"#ffe0a0":"#ffffff33"}" stroke-width="1.5"/>${on?"":`<text x="${X(c)}" y="${Y(r)+6}" text-anchor="middle" font-size="${kind[i].length>4?12.5:kind[i].length>3?14.5:17}" font-weight="700" fill="${s||t?"#0b0b0d":"#c9c8d0"}">${kind[i]}</text>`}</g>`}).join("")}
    ${gems.map((c,i)=>{const s=!cur&&cs.some(p=>p[0]<0&&p[1]===c),hit=end&&end[0]&&path[path.length-1][1]===c;return `<g class="${s?"can":""}" ${s?`data-a="s:-1:${c}" role="button" tabindex="0" aria-label="宝石"`:""}><circle cx="${X(c)}" cy="32" r="33" fill="${s||cur&&sel[0]<0&&sel[1]===c?"#ffffff26":"#0000"}"/><path d="M${X(c)} 6l24 17 -9 32h-30l-9 -32z" fill="${col[i]}" opacity="${hit||s?1:.6}" stroke="#fff" stroke-width="1.5" ${hit?`style="filter:drop-shadow(0 0 16px ${col[i]})"`:""}/></g>`}).join("")}
    <g pointer-events="none"><path d="${d}" fill="none" stroke="#ffd98a" stroke-width="18" opacity=".22" stroke-linejoin="round" stroke-linecap="round"/><path class="beam" d="${d}" fill="none" stroke="#fff0c4" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/></g></svg>
    ${msg?`<div class="pn"><b class="g">${msg[0]}</b><br>${msg[1]}</div>`:""}
    ${cur?`<div class="pn" id="qp"><p class="t">${cur.t}</p><div class="op">${o.map(i=>`<button data-a="a:${i}">${cur.c[i]}</button>`).join("")}</div></div>`:""}
    <div class="sp"></div>${end?`<button class="bt" data-a="n">結果を見る</button>`:""}`,
    {s(r,c){sel=[+r,+c];cur=ask_(r<0?shuf(TPS)[0]:kind[r*5+ +c]);o=shuf([0,1,2,3]);msg=null;paint();$("#qp").scrollIntoView({block:"nearest",behavior:still?"auto":"smooth"})},
     a(i){const good=+i===0,q=cur;let to=sel;if(!good){const x=can().filter(p=>p[0]!==sel[0]||p[1]!==sel[1]);to=x.length?shuf(x)[0]:null}
       if(to)path.push(to);left--;cur=null;
       msg=good?["正解です。光が進みました。",q.e]:[`${to?"光が別の石へ曲がりました。":"光は進みませんでした。"}`,`正しい答えは「${q.c[0]}」です。${q.e}`];
       if(to&&to[0]<0)end=[1,"宝石に光がとどきました"];else if(!can().length)end=[0,"光が行き止まりになりました"];else if(!left)end=[0,"光がとどきませんでした"];
       paint();scrollTo(0,0)},
     n:()=>over("sky",!!end[0],end[1],end[0]?`${RULE.steps-left}手でとどきました。`:"宝石のどれか1つにとどくと勝ちです。")},1);
  };paint();scrollTo(0,0)}
app.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.matches("g[data-a]")){e.preventDefault();e.target.dispatchEvent(new MouseEvent("click",{bubbles:true}))}});
/* ---------- 毎日の記録：連続・休み・ポイント・まちがえた問題 ---------- */
const DAY={down:7,back:3,price:100,max:2,ptMax:150,all:5}; // 休むと下がる日数、もどす回数、チケットの値段と枚数、1日のポイントの上限、全部正解のおまけ
const today=()=>{const d=new Date();return Math.round(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)};
const UO={};TAN.forEach(u=>u.n.flat(2).forEach(i=>UO[i]=u.id));
// まちがえた問題。古いものから
const ngs=()=>Object.keys(S.ng).filter(i=>UO[i]).sort((a,b)=>S.ng[a]-S.ng[b]);
// 今日のクエスト。l=レッスン、h=正解の数、c=いま続いている正解、b=その最高
const QP=10,qd=()=>S.qd.d===today()?S.qd:S.qd={d:today(),l:0,h:0,c:0,b:0,ok:0};
const quest=()=>{const q=qd();return[["レッスンを2回する",S.days[today()]||0,GOAL],["8問正解する",q.h,8],["5問つづけて正解する",q.b,5]]};
// 1枚解き終わるたびに呼ぶ
function studied(qs,res){const t=today();let p=0;
  qs.forEach((q,i)=>{if(!res[i]){S.ng[q.id]=t;return}if(!S.done[q.id])p+=[1,2,3,5][(q.lv||1)-1];else if(S.ng[q.id])p+=1;delete S.ng[q.id];S.done[q.id]=1});
  if(p&&res.every(Boolean))p+=DAY.all;
  const z=qd();z.l++;qs.forEach((q,i)=>{if(!res[i])return z.c=0;z.b=Math.max(z.b,++z.c);z.h++});
  if(S.pd[0]!==t)S.pd=[t,0];p=Math.min(p,DAY.ptMax-S.pd[1]);S.pd[1]+=p;S.pt+=p;hs=null;
  if(S.ld!==t){S.str.n++;S.str.best=Math.max(S.str.best,S.str.n)}S.ld=t;S.ck=t;S.idle=0;S.days[t]=(S.days[t]||0)+1;let qp=0;if(!z.ok&&quest().every(x=>x[1]>=x[2])){z.ok=1;qp=QP;S.pt+=qp}
  const o={pt:p,qp};if(S.back){if(--S.back)o.wait=S.back;else{S.rank=Math.min(6,S.rank+S.lost);S.lost=0;o.back=1}}return o}
// 開いたときと日付が変わったとき、休んだ日をたしかめる。チケットがあれば1日ずつ使う
function daily(){const t=today();if(!S.ld)return;if(S.ck>t||S.ld>t){S.ck=t;S.ld=Math.min(S.ld,t);save();return}
  let used=0,cut=0;const was=S.idle;for(let d=Math.max(S.ld+1,S.ck);d<t;d++){if(S.tk){S.tk--;used++}else{S.idle++;if(S.str.n>1)cut=S.str.n;S.str.n=0}}S.ck=t;
  const dn=was<DAY.down&&S.idle>=DAY.down&&S.rank>0;if(dn){S.rank--;S.lost++;S.back=DAY.back}save();
  if(dn)return down();if(used)say(`おやすみチケットを${used}枚使いました`);else if(cut)say(`${cut}日つづいた記録が、0にもどりました`)}
function down(){draw("em",`<div class="sp"></div><div class="c"><div style="width:min(200px,30dvh);margin:0 auto;filter:grayscale(.7) brightness(.7)">${gem(S.rank)}</div><div style="font-size:32px;font-weight:700;line-height:1.35;margin-top:18px">${rn(S.rank)}に<br>下がりました</div><p style="margin-top:10px;font-size:17px;line-height:1.8">${DAY.down}日以上休んだためです。<br>レッスンを${S.back}回すると、もとにもどります。</p></div><div class="sp"></div><button class="bt" data-a="n">わかりました</button>`,{n:()=>home()});SFX.play("glitch")}
const night=()=>{const h=new Date().getHours();return h>=22||h<5};
// 月丸のひとこと。日ごとに変わる
const msg=()=>{const n=S.days[today()]||0,p=a=>a[today()%a.length];return S.back?`おかえり。あと${S.back}回でもどるよ`:S.idle>2?`${S.idle}日ぶり。1問だけでもやろう`:n>=GOAL?p(["今日の分は、これで全部だよ","やるね。あとはゲームでもいいよ"]):n?"あと1回で、今日の分は終わり":night()?"もう遅いね。やるなら1回だけ":p(["まずは1回、5問だけやろう","今日はどの教科にする？","この問い、答えられる？"])};
let tT=0;const say=x=>{const e=$("#tst");e.textContent=x;e.classList.add("on");clearTimeout(tT);tT=setTimeout(()=>e.classList.remove("on"),3200)};

/* ---------- 下のメニュー ---------- */
const IC={go:'<path d="M9 5l7 7-7 7"/>',star:'<path d="M10 4l1.8 5.2L17 11l-5.2 1.8L10 18l-1.8-5.2L3 11l5.2-1.8zM18.5 15l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',ear:'<path d="M4 14v-2a8 8 0 0116 0v2M4 14h3v6H5a1 1 0 01-1-1zM20 14h-3v6h2a1 1 0 001-1z"/>',pen:'<path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 013 3L8 19zM14.5 6.5l3 3"/>',re:'<path d="M5 9a8 8 0 11-1 5M4 4v5h5"/>',fire:'<path d="M12 3c1 4 6 6 6 11a6 6 0 01-12 0c0-2 1-3.500 2-4.500 .3 1.500 1 2.500 2 3C10 9 10 6 12 3z"/>',pt:'<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500l1.400 3.100 3.100 1.400-3.100 1.400L12 16.500l-1.400-3.100L7.500 12l3.100-1.400z"/>',tk:'<path d="M3 7h18v3.500a1.800 1.800 0 000 3.500V17H3v-3a1.800 1.800 0 000-3.500zM14 7v2M14 11v2M14 15v2"/>',home:'<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',les:'<path d="M4 5h6a2 2 0 012 2v13a2 2 0 00-2-2H4zM20 5h-6a2 2 0 00-2 2v13a2 2 0 012-2h6z"/>',gm:'<path d="M5 20V9l7-5 7 5v11M3 20h18M9.5 20v-6h5v6M3 9h18"/>',rk:'<path d="M7 4h10l4 5-9 11L3 9zM3 9h18M9 9l3 11 3-11"/>',set:'<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.2 2.2M16.2 16.2l2.2 2.2M5.6 18.4l2.2-2.2M16.2 7.8l2.2-2.2"/>'};
const ic=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${IC[k]}</svg>`;
const NV=[["home","ホーム",()=>home()],["les","レッスン",()=>subj(S.sj)],["gm","ゲーム",()=>game()],["rk","ランク",()=>rank()]];
function tab(on){const n=$("#nv");n.hidden=!on;if(on)n.innerHTML=NV.map(([k,t])=>`<button data-n="${k}" class="${k===on?"on":""}" ${k===on?'aria-current="page"':""}>${ic(k)}<span>${t}</span></button>`).join("")}
$("#nv").addEventListener("click",e=>{const b=e.target.closest("[data-n]");if(!b)return;SFX.unlock();SFX.play("tap");NV.find(x=>x[0]===b.dataset.n)[2]()});

/* ---------- はじめの画面とカード ---------- */
const IOSW=/iP(hone|ad|od)/.test(navigator.userAgent)&&!navigator.standalone;
function first(){draw("em ft",`<div class="sp"></div><div class="c"><div class="lg">BLACK RANK</div><div style="width:min(190px,27dvh);margin:18px auto 22px">${gem(5)}</div><h1 style="font-size:min(30px,7.8vw);line-height:1.5">気になる問いから、<br>中学5教科を解く。</h1><p style="margin-top:12px;line-height:1.8">解くほど、ランクが上がる。<br>いちばん上は、あなたの志望校。</p></div><div class="sp"></div><button class="bt" data-a="n">はじめる</button>${IOSW?`<p class="s" style="margin-top:12px;line-height:1.7">続けて使うなら、先に共有ボタンから「ホーム画面に追加」をして、そこから開いてください。Safariのままだと、しばらく開かないときに記録が消えます。</p>`:""}`,{n:()=>card(1)},0,tint(5,200))}
function card(isNew){const c=S.card||{};let lv=c.lv??null,und=!!c.und;const chip=()=>{app.querySelectorAll("[data-a^='lv:']").forEach((b,i)=>{b.classList.toggle("on",i===lv);b.setAttribute("aria-pressed",i===lv)});$("#lvT").textContent=lv==null?"最初に出る問題の難しさが変わります。":LS[lv][1]+"。あとで変えられます。";const u=$("[data-a=und]"),s=$("#cS");u.classList.toggle("on",und);u.setAttribute("aria-pressed",und);s.disabled=und;s.placeholder=und?"これから決める":"例 みなと高校"};
  draw("",`${isNew?`<div class="top"><span></span></div>`:top_("もどる")}<h1>${isNew?"あなたのカードを作る":"カードを直す"}</h1><p class="s" style="margin:6px 0 4px">学年のほかは、空けたままでも始められます。</p>${seg()}
  <form class="fm" autocomplete="off" novalidate><label>ニックネーム<input id="cN" maxlength="10" value="${esc(c.name||"")}" placeholder="本名でなくて大丈夫"></label><div><label>志望校<input id="cS" maxlength="14" value="${esc(c.school||"")}"></label><div class="sg"><button type="button" data-a="und">これから決める</button></div></div><div role="group" aria-label="今の自分"><p>今の自分</p><div class="sg l3">${LS.map(([n],i)=>`<button type="button" data-a="lv:${i}">${n}</button>`).join("")}</div><p class="s" id="lvT" style="margin-top:9px"></p></div></form>
  <p class="s">入れたものは、この端末の中だけに残ります。外へは送りません。</p><div class="sp"></div><button class="bt" data-a="ok">${isNew?"このカードで始める":"これで直す"}</button>`,
  {back:()=>setting(),g(g){S.stage=g;save();app.querySelectorAll(".sgm button").forEach(b=>{const o=b.dataset.a==="g:"+g;b.classList.toggle("on",o);b.setAttribute("aria-pressed",o)})},
   lv(i){lv=lv===+i?null:+i;chip()},und(){und=!und;if(und)$("#cS").value="";chip()},
   // 偏差値（from・to）は、設定の別の画面で入れる。ここでは今あるものを残す
   ok(){const sc=$("#cS").value.trim();if(lv!==(c.lv??null))sel_={};S.card={from:null,to:null,...c,name:$("#cN").value.trim(),school:sc,und:und&&!sc?1:0,lv};save();isNew?(SFX.play("fanfare"),home()):setting()}});
  chip();$(".fm").onsubmit=e=>{e.preventDefault();acts.ok()}}
/* 偏差値：知っている人だけ */
function hensa(){const c=S.card||{},v=x=>x||"";
  draw("",`${top_("もどる")}<h1>偏差値を入れる</h1><p style="margin:8px 0 4px">知っている人だけ、模試などの結果を入れてください。両方入れると、カードとランクの表に数が出ます。空けると消えます。</p>
  <form class="fm" autocomplete="off" novalidate><div class="two"><label>今の偏差値<input id="cF" inputmode="numeric" maxlength="2" value="${v(c.from)}" placeholder="例 50"></label><label>志望校の偏差値<input id="cT" inputmode="numeric" maxlength="2" value="${v(c.to)}" placeholder="例 60"></label></div><p id="cE" role="alert"></p></form><p class="s">カードの数は、今の偏差値から志望校の偏差値までを、ランクで分けたものです。</p><div class="sp"></div><button class="bt" data-a="ok">これでよい</button>`,
  {back:()=>setting(),ok(){const num=q=>{const t=$(q).value.normalize("NFKC").trim();return t===""?null:/^\d\d$/.test(t)&&+t>=25&&+t<=80?+t:NaN},from=num("#cF"),to=num("#cT"),E=x=>{$("#cE").textContent=x;SFX.play("ng")};
    if(Number.isNaN(from)||Number.isNaN(to))return E("偏差値は、25から80までの数で入れてください。");
    if(!from!==!to)return E("今と志望校の、両方を入れてください。");
    if(to&&from>=to)return E("志望校の偏差値を、今の偏差値より大きくしてください。");
    S.card={...c,from,to};save();setting()}});
  $(".fm").onsubmit=e=>{e.preventDefault();acts.ok()}}

/* ---------- ランク ---------- */
function rank(keep){const m=leftM();
  draw("nv",`<div class="hh2"><h1 class="h1">ランク</h1><button class="ib" data-a="set" aria-label="設定">${ic("set")}</button></div>
  <div class="cardk">${cardH()}</div>
  ${open_()?`<button class="bt" style="margin-top:14px" data-a="moshi">${mName()}を受ける</button>`:`<p class="c s" style="margin-top:12px">${S.back?`レッスンをあと${S.back}回で、${rn(Math.min(6,S.rank+S.lost))}にもどります`:top()?"全部の模試に合格しました":`${mName()}まで、あと${m}問`}</p>`}
  <ol class="rk">${RN.map((_,i)=>`<li class="${i===S.rank?"on":i>S.rank?"yet":""}">${gem(i)}<span><b>${rn(i)}</b><small>${i===S.rank?"いまここ":i>S.rank?i===S.rank+1?"つぎの模試で合格すると上がる":"":"合格"}</small></span>${hen(i)?`<i>${hen(i)}</i>`:""}</li>`).reverse().join("")}</ol>
  <p class="s">「志望校まであと」${S.card?.to?"と偏差値":""}は、このアプリの中の進みぐあいです。本当の模試の結果や、合格を約束するものではありません。</p>
  <h2 class="h2">休んだとき</h2><p>${DAY.down}日つづけて休むと、ランクが1つ下がります。レッスンを${DAY.back}回すると、もとにもどります。</p>
  <div class="tk"><div><b>おやすみチケット</b><small>休んだ日に自動で使われ、連続の記録とランクを守ります。いま${S.tk}枚（${DAY.max}枚まで）</small></div><button class="bt o" data-a="tkt" ${S.tk>=DAY.max||S.pt<DAY.price?"disabled":""}>${S.tk>=DAY.max?`${DAY.max}枚そろっています`:S.pt<DAY.price?`あと${DAY.price-S.pt}ポイントで交換`:`${DAY.price}ポイントで交換`}</button></div>`,
  {set:()=>setting(0,rank),moshi:moshiIntro,tkt(){if(S.tk>=DAY.max||S.pt<DAY.price)return;S.pt-=DAY.price;S.tk++;save();SFX.play("coin");say("おやすみチケットを1枚もらいました");rank(1)}},keep);tab("rk")}

/* ---------- 設定 ---------- */
let setBack=null;
function setting(keep,b){if(b)setBack=b;const o=Store.s.set,sw=(k,t,d,v)=>`<button class="ln" role="switch" aria-checked="${v}" data-a="sw:${k}"><span><b>${t}</b>${d?`<small>${d}</small>`:""}</span><i class="sw ${v?"on":""}"></i></button>`;
  draw("",`${top_("もどる")}<h1>設定</h1><div style="margin-top:12px">${sw("sound","音","",o.sound)}${o.sound?`<div class="kt" role="group" aria-label="音の種類"><b>音の種類</b><div class="sg">${SFX.kits.map(([k,n])=>`<button aria-pressed="${k===kitOf()}" class="${k===kitOf()?"on":""}" data-a="kit:${k}">${n}</button>`).join("")}</div></div>`:""}${sw("haptic","振動","対応している端末だけ",o.haptic)}<button class="ln" data-a="card"><span><b>カードを直す</b><small>学年、名前、志望校、今の自分</small></span><em>${S.stage}</em></button><button class="ln" data-a="hen"><span><b>偏差値を入れる</b><small>知っている人だけ</small></span><em>${S.card?.to?`${S.card.from||50}→${S.card.to}`:""}</em></button></div>
  <h2 class="h2">ランクの上がり方</h2><p>問題を解くと、模試が受けられるようになります。模試は3つの勝負で、2つ勝つと合格です。合格するとランクが1つ上がります。</p>
  <h2 class="h2">記録の置き場所</h2><p>名前、志望校、解いた記録は、この端末のブラウザの中だけに残ります。外へは送りません。ブラウザの記録を消すと、いっしょに消えます。</p><p style="margin-top:8px">iPhoneのSafariは、しばらく開かないサイトの記録を自動で消します。ホーム画面に追加して、そこから開くと消えにくくなります。</p><p style="margin-top:8px">機種を変えるときや、消えたときのために、控えを取っておけます。</p><div class="two" style="margin-top:12px"><button class="bt o" data-a="out">控えを取る</button><button class="bt o" data-a="inn">控えからもどす</button></div><button class="bt o" style="margin-top:10px" data-a="del">記録を全部消す</button>
  <h2 class="h2">利用人数の数え方</h2><p>「使い始めた」「ホーム画面から初めて開いた」「その月に初めて使った」の3つだけを、このサイトのサーバーに送り、日ごとの合計を数えています。名前、志望校、解いた記録は送りません。人や端末を見分ける番号も使いません。</p><h2 class="h2">まちがいを見つけたとき</h2><p>問題や解説のまちがいは、<a href="/contact/" target="_blank" rel="noopener">お問い合わせ</a>から教えてください。単元の名前と問題文があると、早く直せます。</p><h2 class="h2">使った素材</h2><p class="cr">漢字の書き順：<a href="https://kanjivg.tagaini.net/" target="_blank" rel="noopener">KanjiVG</a>（© Ulrich Apel、<a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener">CC BY-SA 3.0</a>。使う字だけをぬき出しています）<br>熟語と読みの確認：<a href="https://www.edrdg.org/jmdict/j_jmdict.html" target="_blank" rel="noopener">JMdict / KANJIDIC</a>（© EDRDG、<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>）<br>地図：<a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener">Natural Earth</a><br>文字：Noto Serif JP、Zen Kaku Gothic New、Yuji Syuku、Cormorant Garamond、Chakra Petch（SIL Open Font License）<br>英語の音声：<a href="https://github.com/hexgrad/kokoro" target="_blank" rel="noopener">Kokoro</a>（Apache License 2.0）で作成</p>`,
  {back:()=>{const f=setBack;setBack=null;(f||rank)()},sw(k){o[k]=!o[k];Store.save();sfx();SFX.play("tap");setting(1)},kit(k){o.kit=k;Store.save();sfx();SFX.play("ok");setting(1)},card:()=>card(),hen:hensa,out:bkOut,inn:bkIn,test:()=>testIntro(U["s2-body"]||TAN[0],setting),moshi:moshiIntro,
   del(){draw("",`<div class="sp"></div><h1>記録を全部消しますか</h1><p style="margin:10px 0 24px">カード、ランク、ポイント、解いた印、ゲームの記録が消えます。元にはもどせません。</p><div class="bts"><button class="bt" data-a="n">消さない</button><button class="bt o" data-a="y">全部消す</button></div><div class="sp"></div>`,{n:()=>setting(),back:()=>setting(),y(){S=S0();save();Store.reset();sheets={};for(const k in was)delete was[k];home()}})}},keep)}
/* 記録の控え：文字にしてコピーし、別の端末や、消えたあとにもどす */
function bkText(){const u=new TextEncoder().encode(JSON.stringify({s:{...S,done:Object.keys(S.done).join(" ")},g:Store.s}));let b="";for(const c of u)b+=String.fromCharCode(c);return"BR1:"+btoa(b)}
// 形がちがう控えは受けつけない（文字のはずの所に別のものが入っていたら、もとの値を使う）
function bkRead(x){const m=x.replace(/\s/g,"").match(/^BR1:([A-Za-z0-9+/=]+)$/);if(!m)return null;try{const o=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[1]),c=>c.charCodeAt(0)))),a=o.s,z=S0(),num=v=>typeof v==="number"&&isFinite(v)&&v>=0,map=v=>Object.fromEntries(Object.entries(v&&typeof v==="object"?v:{}).filter(([,n])=>num(n)));
  if(typeof a.done!=="string")return null;a.done.split(" ").forEach(i=>{if(ALL.has(i))z.done[i]=1});
  for(const k of["rank","at","pt","tk","ld","ck","idle","back","lost"])if(num(a[k]))z[k]=Math.floor(a[k]);z.rank=Math.min(6,z.rank);z.tk=Math.min(DAY.max,z.tk);
  for(const k of["t","seen","last","days","ng"])z[k]=map(a[k]);for(const k of["str","qd"])Object.assign(z[k],map(a[k]));if(Array.isArray(a.pd)&&a.pd.every(num))z.pd=a.pd.slice(0,2);
  if(STG.includes(a.stage))z.stage=a.stage;if(SUB.includes(a.sj))z.sj=a.sj;const c=a.card||{},tx=(v,n)=>String(v??"").slice(0,n),nn=v=>num(v)?v:null;z.card={name:tx(c.name,10),school:tx(c.school,14),from:nn(c.from),to:nn(c.to),und:c.und===1?1:0,lv:[0,1,2].includes(c.lv)?c.lv:null};
  const safe=v=>typeof v==="string"?!/[<>&"'`]/.test(v):v===null||typeof v!=="object"||Object.entries(v).every(([k,x])=>safe(k)&&safe(x));return{s:z,g:o.g&&o.g.v===2&&safe(o.g)?o.g:null}}catch(e){return null}}
function bkOut(){const t=bkText();draw("",`${top_("もどる")}<h1>記録の控え</h1><p style="margin:10px 0 12px">下の文字をコピーして、メモなどに貼って残してください。名前と志望校も入っているので、人には見せないでください。</p><textarea id="bk" class="bk2" readonly aria-label="控えの文字">${t}</textarea><button class="bt" style="margin-top:12px" data-a="cp">コピーする</button><div class="sp"></div>`,{back:()=>setting(),async cp(){const e=$("#bk");e.focus();e.select();e.setSelectionRange(0,t.length);let ok=false;try{await navigator.clipboard.writeText(t);ok=true}catch(x){try{ok=document.execCommand("copy")}catch(y){}}say(ok?"コピーしました。メモなどに貼ってください":"コピーできませんでした。文字を長押しして選んでください")}})}
function bkIn(){draw("",`${top_("もどる")}<h1>控えからもどす</h1><p style="margin:10px 0 12px">取っておいた文字を貼ってください。いまこの端末にある記録は、控えの記録に入れかわります。</p><textarea id="bk" class="bk2" aria-label="控えの文字" placeholder="BR1: から始まる文字"></textarea><p id="cE" role="alert" style="margin-top:8px"></p><button class="bt" style="margin-top:12px" data-a="ok">この記録にもどす</button><div class="sp"></div>`,{back:()=>setting(),ok(){const o=bkRead($("#bk").value);if(!o){$("#cE").textContent="読み取れませんでした。文字が全部入っているか、たしかめてください。";return SFX.play("ng")}S=o.s;save();if(o.g){try{localStorage.setItem("heijo-manabi.v1",JSON.stringify(o.g))}catch(e){}Object.assign(Store.s,o.g);sfx()}sheets={};home();say("記録をもどしました")}})}
const kitOf=()=>{const k=Store.s.set.kit;return SFX.kits.some(x=>x[0]===k)?k:"stone"},sfx=()=>SFX.set({on:Store.s.set.sound,haptic:Store.s.set.haptic,kit:kitOf()});

/* ---------- ゲーム：はじめて開いたときに読みこみ、見た目のファイルを入れかえる ---------- */
let gGot=null;const GCSS=["base","games","home","play","genso"];
const add=(t,o)=>new Promise((ok,ng)=>{const e=Object.assign(document.createElement(t),o);e.onload=()=>ok(e);e.onerror=()=>{e.remove();ng(Error(o.src||o.href))};document.head.append(e)});
const gLoad=()=>gGot=gGot||(async()=>{await Promise.all(GCSS.map(f=>document.getElementById("g-"+f)||add("link",{rel:"stylesheet",href:`css/g-${f}.css?v=3821053245`,media:"not all",id:"g-"+f})));for(const f of["mondai","data","app","dan","cho","games","oboe","games2","games3","genso","home","gate"])if(!window["_g"+f]){await add("script",{src:`js/game/${f}.js?v=3821053245`,async:false});window["_g"+f]=1}await Data.load()})().catch(e=>{gGot=null;throw e});
const skin=g=>{window.GON=g;GCSS.forEach(f=>document.getElementById("g-"+f).media=g?"all":"not all");$("#css").media=g?"not all":"all";app.hidden=g;$("#G").hidden=!g;const b=document.getElementById("gmBg");if(b)b.hidden=!g;if(!g)document.body.className=""};
async function game(g){const r=run;if(!window.BR)draw("",`<div class="sp"></div><p class="c">ゲームを読みこんでいます</p><div class="sp"></div>`,{});const r2=run;
  try{await gLoad();if(r2!==run)return;draw("","");skin(true);BR.go(g||"cover")}
  catch(e){if(r2===run)draw("",`<div class="sp"></div><h1>ゲームを読みこめませんでした</h1><p style="margin:10px 0 24px">電波のよい所で、もう一度ためしてください。</p><button class="bt" data-a="y">もう一度読みこむ</button><button class="bt o" style="margin-top:10px" data-a="n">ホームへ</button><div class="sp"></div>`,{y:()=>game(g),n:()=>home()})}}
let gEnd=0;window.outGame=to=>{if(!window.GON)return;skin(false);gEnd=Date.now();setTimeout(()=>{if(!window.GON)try{history.replaceState({s:1},"",location.pathname+location.search)}catch(e){}},60);sfx();to==="set"?setting():home()};

/* ---------- 開く ---------- */
// 端末の「もどる」で、前の画面へ
try{history.pushState({s:1},"")}catch(e){}
addEventListener("popstate",()=>{if(window.GON||Date.now()-gEnd<400)return;if(acts.back){acts.back();try{history.pushState({s:1},"")}catch(e){}}});
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&!$("#nv").hidden&&S.ck!==today()&&S.ld){const r=run;daily();if(r===run)home()}});
// 前の版から入れかわっても記録が残るよう、足りない所だけ補う
for(const[k,v]of Object.entries(S0()))if(S[k]===undefined||(v&&typeof v==="object"&&(!S[k]||typeof S[k]!=="object")&&k!=="card"))S[k]=v;
function start_(){sfx();const r=run;if(S.card)daily();if(r===run)home()}

start_();
}
