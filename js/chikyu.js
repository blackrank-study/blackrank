/* 地理の入口「真夜中の地球儀」。世界地図の州か、日本を押して出てくる7地方から、その単元へ入る
   地図の線は js/globe.js（あとから読む。読めないときは、いつもの単元の一覧を出す） */
{
const W={asia:["アジア","g1-asia"],europe:["ヨーロッパ","g1-europe"],africa:["アフリカ","g1-africa"],namerica:["北アメリカ","g1-namerica"],samerica:["南アメリカ","g1-samerica"],oceania:["オセアニア","g1-oceania"]};
const J={hokkaido:["北海道","g2-hokkaido"],tohoku:["東北","g2-tohoku"],kanto:["関東","g2-kanto"],chubu:["中部","g2-chubu"],kinki:["近畿","g2-kinki"],chushikoku:["中国・四国","g2-chushi"],kyushu:["九州","g2-kyushu"]};
const OFF={"g1-world":"大陸と海・緯度経度・気候・宗教","g1-region":"位置と時差・領域と海・都道府県・7地方","g2-japan":"地形・気候・人口・産業","g2-topo":"縮尺・等高線・地図記号・扇状地"};
const IDS=[...Object.values(W),...Object.values(J)].map(x=>x[1]).concat(Object.keys(OFF));
const tick=(x,y,s)=>`<path class="gck" transform="translate(${x} ${y}) scale(${s})" d="M-4 0l3 3 6-7"/>`;
/* st(id) は {p:解いた割合, u:単元}。jp は日本の地図を開いているか */
window.CHIKYU={IDS,html(st,jp){
  const G=window.BR_GLOBE;if(!G)return"";const w=G.world,j=G.japan;
  const mk=o=>Object.entries(o).map(([k,[n,id]])=>{const {p,u}=st(id);return{k,n,id,p,c:!u?"none":p>=1?"done":"open"}}),wr=mk(W),jr=mk(J),off=Object.entries(OFF).map(([id,d])=>({id,d,...st(id)})).filter(x=>x.u);
  const jc=jr.every(r=>r.c==="done")?"done":jr.some(r=>r.c!=="none")?"open":"none",jp_=jr.reduce((a,r)=>a+r.p,0)/jr.length;
  const all=[...wr,...jr,...off],lit=all.filter(x=>x.p>=1).length,b=w.jpBox,jx=(b[0]+b[2])/2,jy=(b[1]+b[3])/2;
  const reg=(r,d,gl)=>`<g class="gr_ ${r.c}" style="--p:${r.p.toFixed(2)}" ${r.c==="none"?"":`data-a="in:${r.id}:" role="button" tabindex="0"`} aria-label="${r.n}${r.p>=1?"　クリア":""}">${r.c==="none"?"":`<path class="gh" d="${d}" filter="url(#${gl})"/>`}<path class="gd" d="${d}"/><path class="gt" d="${d}"/></g>`;
  const lab=(r,x,y,f,k)=>`<g class="gb_ ${r.c}" transform="translate(${x} ${y})" ${r.c==="none"?"":`data-a="in:${r.id}:"`} aria-hidden="true"><rect x="${-r.n.length*f*.55}" y="${-f*.8}" width="${r.n.length*f*1.1}" height="${f*1.6}" fill="#0000"/><text font-size="${f}" text-anchor="middle" dominant-baseline="central">${r.n}</text>${r.c==="done"?tick(0,-f*1.05,k):""}</g>`;
  const world=`<svg class="gw" viewBox="${w.vb.join(" ")}" aria-label="世界地図" ${jp?"inert":""}><defs>
    <radialGradient id="gSea" cx="50%" cy="42%" r="62%"><stop offset="0" stop-color="#1a1b4d"/><stop offset=".7" stop-color="#101130"/><stop offset="1" stop-color="#0b0b20"/></radialGradient>
    <linearGradient id="gRim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8f7bff"/><stop offset=".5" stop-color="#d36bff"/><stop offset="1" stop-color="#ff4fb8"/></linearGradient>
    <linearGradient id="gOp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#46388f"/><stop offset="1" stop-color="#30215f"/></linearGradient>
    <linearGradient id="gDn" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a486ff"/><stop offset=".55" stop-color="#d571f4"/><stop offset="1" stop-color="#ff74c3"/></linearGradient>
    <filter id="gG" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6"/></filter><filter id="gJ" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.8"/></filter>
    <clipPath id="gC"><path d="${w.edge}"/></clipPath></defs>
    <path class="grg" d="${w.edge}" filter="url(#gG)"/><path fill="url(#gSea)" d="${w.edge}"/>
    <g clip-path="url(#gC)"><path class="ggr" d="${w.grat}"/><path class="ggr q" d="${w.eq}"/>${wr.map(r=>reg(r,w.reg[r.k],"gG")).join("")}<g class="gr_ ${jc}" style="--p:${jp_.toFixed(2)}" data-a="jp:1"><path class="gh" d="${w.jp}" filter="url(#gG)"/><path class="gd" d="${w.jp}"/></g></g>
    <path class="gri" d="${w.edge}"/>
    <g data-a="jp:1" class="gjp" role="button" tabindex="0" aria-label="日本の地図へ"><g transform="translate(${jx} ${jy})"><circle class="gpi" r="26"/><circle r="48" fill="#0000"/></g><g transform="translate(${jx+66} ${jy+4})"><rect x="-41" y="-26" width="82" height="52" rx="26"/><text font-size="31" text-anchor="middle" dominant-baseline="central">日本</text></g></g>
    ${wr.map(r=>lab(r,w.lab[r.k][0]-(r.k==="samerica"?16:0),w.lab[r.k][1],r.k==="europe"?35:37,2.8)).join("")}</svg>`;
  const i=j.inset,lead=jr.filter(r=>j.lab[r.k].length>2).map(r=>{const[x,y,a,b]=j.lab[r.k],dx=x-a,dy=y-b,L=Math.hypot(dx,dy)||1,c=Math.min(L-1,Math.abs(dx/L)*r.n.length*4.3+Math.abs(dy/L)*5.4);return`<path class="gle" d="M${a} ${b}L${(x-dx/L*c).toFixed(1)} ${(y-dy/L*c).toFixed(1)}"/><circle fill="#d9b8ff" cx="${a}" cy="${b}" r="1"/>`}).join("");
  const japan=`<svg class="gj" viewBox="${j.vb.join(" ")}" aria-label="日本地図" ${jp?"":"inert"}><rect class="gin" x="${i[0]}" y="${i[1]}" width="${i[2]}" height="${i[3]}" rx="3"/><text class="git" x="${i[0]+3}" y="${i[1]+7}" font-size="5.6">沖縄・奄美</text>${jr.map(r=>reg(r,j.reg[r.k],"gJ")).join("")}${lead}${jr.map(r=>lab(r,j.lab[r.k][0],j.lab[r.k][1],7.8,.6)).join("")}</svg>`;
  return`<section class="gl"><div class="glh"><h2>真夜中の地球儀</h2><p><b>${lit}</b>／${all.length}<small>光った場所</small></p></div>
  <div class="gst${jp?" jp":""}" style="--ox:${((jx-w.vb[0])/w.vb[2]*100).toFixed(1)}%;--oy:${((jy-w.vb[1])/w.vb[3]*100).toFixed(1)}%">${world}${japan}<button class="bk gbk" data-a="jp:0" ${jp?"":"inert"}>世界へ</button><span class="gpl">${jp?"日本":"世界"}</span></div>
  <div class="glg" aria-hidden="true">${all.some(x=>x.c==="none")?"<span><i></i>準備中</span>":""}<span class="open"><i></i>解ける</span><span class="done"><i></i>クリア</span></div>
  <h2 class="h2">地図の外の単元</h2><div class="gos">${off.map(x=>{const n=x.p>=1?100:Math.floor(x.p*100);return`<button class="go_ ${n===100?"done":""}" data-a="in:${x.id}:"><span class="gme"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17"/><circle class="v" cx="20" cy="20" r="17" pathLength="100" stroke-dasharray="${n} 100"/>${n===100?'<path d="M12.5 20.5l5 5 10-11"/>':""}</svg>${n===100?"":`<b>${n}<small>％</small></b>`}</span><span><b>${x.u.name}</b><small>${x.d}</small></span></button>`}).join("")}</div></section>`}};
}
