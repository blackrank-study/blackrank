/* 答え方の部品。選ぶ・数・並べる・まちがい探し・漢字を書く・区切る・返り点・語を選ぶ・聞く
   x={q:問題, a:答え, o:選択肢の並び, h:見たヒントの数} */
{
const shuf=a=>{a=a.slice();for(let i=a.length;i>1;){const j=Math.random()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";"),bare=s=>String(s).replace(/<[^>]+>/g,"");
const kind=q=>q.c?"c":q.sp?"sp":q.ord?"ord":q.inp?"inp":q.wr?"wr":q.cut?"cut":q.kd?"kd":"pk";
const num=v=>{const t=String(v??"").normalize("NFKC").replace(/[−ー‐–—]/g,"-").replace(/[,\s]/g,"").replace(/。/g,"."),m=/^(-?\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/.exec(t);return m?+m[2]?m[1]/m[2]:NaN:/^-?(\d+\.?\d*|\.\d+)$/.test(t)?+t:NaN};
const same=(v,a)=>String(a).split("|").some(w=>Math.abs(num(v)-num(w))<1e-9);
const use=q=>q.ord.filter(o=>o[1]>=0),low=a=>a.join(" ").toLowerCase().replace(/\s+/g," ").trim();
const cuts=q=>{let n=0;return q.cut.slice(0,-1).map(w=>(n+=[...w].length)-1)};
const eq=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
const KT=window.KT={
  num,shuf,esc,kind,
  make(q){const k=kind(q),n=l=>shuf(l.map((_,i)=>i));return{q,h:0,a:"c sp wr".split(" ").includes(k)?null:k==="inp"?q.inp.map(()=>""):[],o:k==="c"?n(q.c):k==="ord"?n(q.ord):k==="pk"?n(q.pk):null}},
  full(x){const q=x.q;switch(kind(q)){case"c":case"sp":case"wr":return x.a!==null;case"ord":return x.a.length===use(q).length;case"inp":return x.a.every(v=>!isNaN(num(v)));case"cut":return x.a.length>0;case"kd":return x.a.length===q.kdo.length;default:return x.a.length===q.ans.length}},
  ok(x){const q=x.q,a=x.a;switch(kind(q)){
    case"c":return a===q.ans;
    case"sp":return[].concat(q.ans).includes(a);
    case"wr":return!!a&&a.ok;
    case"inp":return a.every((v,i)=>same(v,q.ans[i]));
    case"ord":{const n=a.map(i=>q.ord[i][1]);if(q.w){const g=low(a.map(i=>q.ord[i][0]));return[low(use(q).map(o=>o[0])),...(q.alt||[]).map(s=>low([s]))].includes(g)||n.every((v,i)=>v>=0&&(!i||v>=n[i-1]))}
      return n.every((v,i)=>v>=0&&(!i||v>=n[i-1]))}
    case"cut":return eq([...a].sort((x,y)=>x-y),cuts(q));
    case"kd":return eq(a,q.kdo);
    default:return eq([...a].sort(),[...q.ans].sort())}},
  // 正しい答えと、書いた答え
  ans(q){switch(kind(q)){case"c":return q.c[q.ans];case"sp":{const l=[].concat(q.ans);return`${l.map(i=>q.sp[i]).join(" ")} → ${q.fix}`}case"wr":return`<span class="wa">${q.wr}</span>`;
    case"inp":return q.inp.map((n,i)=>`${n.l||""} ${String(q.ans[i]).split("|")[0].replace("-","−")}${n.u||""}`).join("　");case"ord":return line(q,use(q).map(o=>o[0]));
    case"cut":return q.cut.join("／");case"kd":return q.kdo.map(i=>q.kd[i][0]).join(" → ");default:return q.ans.map(i=>q.pk[i]).join("、")}},
  my(x){const q=x.q,a=x.a;switch(kind(q)){case"c":return q.c[a];case"sp":return q.sp[a];case"wr":return a.img.map(s=>`<img class="wi" src="${s}" alt="書いた字">`).join("");
    case"inp":return q.inp.map((n,i)=>`${n.l||""} ${esc(a[i])}${n.u||""}`).join("　");case"ord":return line(q,a.map(i=>q.ord[i][0]));
    case"cut":{const t=[...q.cut.join("")];return t.map((c,i)=>c+(a.includes(i)?"／":"")).join("")}case"kd":return a.map(i=>q.kd[i][0]).join(" → ");default:return a.map(i=>q.pk[i]).join("、")}},
  html(x,i){const q=x.q,a=x.a,on=(b,s="")=>`class="${b?"on ":""}${s}" aria-pressed="${!!b}"`,au=q.au?addU(q.ap).catch(()=>{})&&`<div class="au"><button data-a="au:${i}:n">音声を聞く</button><button data-a="au:${i}:s">ゆっくり聞く</button></div><p class="s aum" id="aum${i}" role="status"></p>`:"";
    let b;switch(kind(q)){
    case"c":b=`<div class="ch ${Math.max(...q.c.map(c=>bare(c).length))<=8?"t":""}">${x.o.map(o=>`<button ${on(a===o)} data-a="a:${i}:${o}"><span>${q.c[o]}</span></button>`).join("")}</div>`;break;
    case"sp":b=`<div class="sg">${q.sp.map((t,o)=>`<button ${on(a===o)} data-a="a:${i}:${o}">${t}</button>`).join("")}</div>`;break;
    case"ord":b=q.w?`<div class="sl">${a.length?a.map(o=>`<button data-a="o:${i}:${o}">${q.ord[o][0]}</button>`).join(""):`<i>下の語を、順に選んでください</i>`}</div><div class="sg">${x.o.filter(o=>!a.includes(o)).map(o=>`<button data-a="o:${i}:${o}">${q.ord[o][0]}</button>`).join("")}</div>`
      :`<div class="ch or">${x.o.map(o=>{const n=a.indexOf(o);return`<button ${on(n>=0)} data-n="${n>=0?n+1:""}" data-a="o:${i}:${o}"><span>${q.ord[o][0]}</span></button>`}).join("")}</div>`;break;
    case"inp":b=q.inp.map((n,j)=>`<label class="in">${n.l?`<span>${n.l}</span>`:""}<input data-i="${i}" data-j="${j}" inputmode="decimal" autocomplete="off" aria-label="${esc(bare(n.l||"答え"))}" value="${esc(a[j])}">${n.u?`<span>${n.u}</span>`:""}${n.u&&!/[-/]/.test(q.ans[j])?"":`<button type="button" data-a="sg:${i}:${j}:m" aria-label="マイナス">−</button><button type="button" data-a="sg:${i}:${j}:d" aria-label="分数の線">／</button>`}</label>`).join("")+(q.inp.some(n=>/π/.test(n.u||""))?`<p class="s nt">π の前の数だけを入れてください</p>`:"");break;
    case"wr":b=`<div class="wb">${a?a.img.map(s=>`<img class="wi" src="${s}" alt="書いた字">`).join(""):[...q.wr].map(()=>`<i class="wi"></i>`).join("")}<button data-a="wr:${i}">${a?"書き直す":"漢字を書く"}</button></div>`;break;
    case"cut":{const t=[...q.cut.join("")];b=`<div class="ct">${t.map((c,k)=>`<span>${c}</span>${k<t.length-1&&!/[。、]/.test(t[k+1])?`<button ${on(a.includes(k))} data-a="cu:${i}:${k}" aria-label="${k+1}文字目のあとで区切る"></button>`:""}`).join("")}</div><p class="s nt">区切る所の、字と字の間をさわってください</p>`;break}
    case"kd":b=`<div class="kd">${q.kd.map((t,k)=>{const n=a.indexOf(k);return`<button ${on(n>=0)} data-a="kd:${i}:${k}"><b>${t[0]}</b>${t[1]?`<i>${t[1]}</i>`:""}${t[2]?`<u>${t[2]}</u>`:""}${n>=0?`<em>${n+1}</em>`:""}</button>`}).join("")}</div>`;break;
    default:b=`<p class="gp">${q.gap}</p><div class="sg">${x.o.map(k=>`<button ${on(a.includes(k))} data-a="pk:${i}:${k}">${q.pk[k]}</button>`).join("")}</div>`}
    const h=q.h||[];return(q.ask?`<p class="gp">${q.ask}</p>`:"")+au+b+(h.length?`<div class="hi">${h.slice(0,x.h).map(t=>`<p>${t}</p>`).join("")}${x.h<h.length?`<button data-a="hi:${i}">${x.h?"もう1つヒントを見る":"ヒントを見る"}</button>`:""}</div>`:"")},
  /* 画面の操作。at(i)=その問題、re()=描き直す */
  acts:(at,re)=>({
    a(i,o){at(i).a=+o;re()},
    o(i,o){const a=at(i).a,n=a.indexOf(+o),m=use(at(i).q).length;if(n>=0)at(i).q.w?a.splice(n,1):a.splice(n);else if(a.length<m)a.push(+o);re()},
    pk(i,o){const x=at(i),n=x.a.indexOf(+o);if(n>=0)x.a.splice(n,1);else{if(x.a.length>=x.q.ans.length)x.a.shift();x.a.push(+o)}re()},
    cu(i,k){const a=at(i).a,n=a.indexOf(+k);n>=0?a.splice(n,1):a.push(+k);re()},
    kd(i,k){const a=at(i).a,n=a.indexOf(+k);n>=0?a.splice(n):a.push(+k);re()},
    hi(i){at(i).h++;re()},
    sg(i,j,w){const x=at(i);let v=x.a[j];x.a[j]=w==="m"?/^[-−]/.test(v)?v.slice(1):"-"+v:v.includes("/")?v.replace("/",""):v+"/";re();const n=document.querySelector(`input[data-i="${i}"][data-j="${j}"]`);n.focus();n.setSelectionRange?.(99,99)},
    wr(i){write(at(i),re)},
    au(i,r){play(at(i).q,r,i)}}),
  stop(){el.pause()}
};
const line=(q,l)=>q.w?l.join(" ").replace(/^./,c=>c.toUpperCase())+(q.end||""):l.join(" → ");
/* 音声 */
const el=new Audio();
function play(q,r,i){if(!window.AU?.[q.au]){addU(q.ap).then(()=>AU[q.au]&&play(q,r,i),()=>{});return}const m=document.getElementById("aum"+i);el.src=AU[q.au];el.preservesPitch=true;el.playbackRate=el.defaultPlaybackRate=r==="s"?.72:1;if(m)m.textContent="";el.play().catch(e=>{if(e.name!=="AbortError"&&m)m.textContent="音が出ないときは、音量を確かめて、もう一度さわってください"})}
/* 漢字を書く画面 */
function write(x,re){const cs=[...x.q.wr],img=[],P=window.Kaki;let k=0,miss=0,short=0,pad;const d=document.createElement("div");d.className="wo";d.setAttribute("role","dialog");d.setAttribute("aria-label","漢字を書く");
  const end=()=>{pad?.destroy();d.remove();document.body.style.overflow="";re()};
  const next=()=>{d.innerHTML=`<div class="top"><button class="bk" data-w="x">もどる</button><span>${cs.length>1?`${cs.length}文字のうち${k+1}文字目`:""}</span></div><p class="qt" style="padding:0">${x.q.t}</p><div class="pd"></div><div class="two"><button class="bt o" data-w="u">1画もどす</button><button class="bt o" data-w="c">全部消す</button></div><button class="bt" data-w="n" style="margin-top:12px" disabled>${k<cs.length-1?"つぎの字へ":"書き終わる"}</button>`;
    pad=P.pad(d.querySelector(".pd"),cs[k],{label:`${k+1}文字目`,onChange:n=>{const b=d.querySelector("[data-w=n]");if(b)b.disabled=!n}});pad.start();d.pad=pad};
  d.addEventListener("click",e=>{const w=e.target.closest("[data-w]")?.dataset.w;if(!w)return;if(w==="x")end();if(w==="u")pad.undo();if(w==="c")pad.clear();
    if(w==="n"){img.push(d.querySelector(".kp-ink").toDataURL());const r=pad.grade();miss+=Math.max(0,r.miss);short+=r.short;pad.destroy();if(++k<cs.length)next();else{x.a={img,ok:!short&&miss<=cs.reduce((s,c)=>s+Math.max(1,P._strokes(c).length/6|0),0)};end()}}});
  document.body.append(d);document.body.style.overflow="hidden";P.load().then(next)}
}
