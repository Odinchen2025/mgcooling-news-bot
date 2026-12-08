/* V2 role dashboard; uses existing public news.json only. */
function mountMGC(data){
 const E=window.MGCIntelligence,root=document.getElementById("intelligence-v2");if(!E||!root)return;
 const ranked=E.group(data.items||[],Date.parse(data.generated_at)||Date.now());
 const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
 const add=(p,tag,cls,txt)=>{const n=el(tag,cls,txt);p.append(n);return n};
 const link=(p,txt,url)=>{try{const u=new URL(url,location.href);if(!["https:","http:"].includes(u.protocol))return;const n=add(p,"a","v2-link",txt);n.href=u.href;n.target="_blank";n.rel="noopener noreferrer";return n}catch{}};
 const date=x=>{const d=new Date(x);return Number.isFinite(d.getTime())?d.toLocaleDateString("zh-TW",{timeZone:"Asia/Taipei"}):"未提供"};
 const title=(p,t,s)=>{add(p,"h2","v2-heading",t);if(s)add(p,"p","v2-muted",s)};
 const topics=E.topics,roleDefs=[["all","總覽"],["ceo","董事長／經營"],["sales","業務／商機"],["engineering","RD／工廠／QA／SI"]];
 let role="all",active="all",query="",limit=12;
 const hero=add(root,"div","v2-hero");add(hero,"p","v2-kicker","MGC INTELLIGENCE  /  V2.1");
 add(hero,"h2","","全球 AI 液冷產業戰情室");
 add(hero,"p","","經營決策 × 業務商機 × 技術品質　｜　公開情報研究用途");
 const stats=add(hero,"div","v2-stats");for(const [n,v] of [["已收錄新聞",data.items.length],["優先情報 P0",ranked.filter(x=>x.score>=80).length],["事件候選",ranked.length],["更新日期",date(data.generated_at)]]){const b=add(stats,"div","");add(b,"strong","",String(v));add(b,"span","",n)}

 const editorial=add(root,"section","v2-panel");
 const ed=data.editorial;
 if(ed && ed.source_generated_at===data.generated_at && ed.publisher==="ChatGPT" && ed.status==="reviewed" && Array.isArray(ed.insights) && ed.insights.length){
  title(editorial,"AI 決策分析｜ChatGPT", "分析時間："+new Date(ed.analyzed_at).toLocaleString("zh-TW",{timeZone:"Asia/Taipei"})+"｜蒐集批次："+new Date(data.generated_at).toLocaleString("zh-TW",{timeZone:"Asia/Taipei"}));
  add(editorial,"p","",ed.summary);
  const grid=add(editorial,"div","v2-grid");
  for(const x of ed.insights){const card=add(grid,"article","v2-card");add(card,"div","v2-meta",x.role+"｜可信度："+x.confidence);add(card,"h3","",x.title);for(const [label,value] of [["已知事實",x.fact],["AI 解讀",x.analysis],["建議行動",x.action],["反面證據／待確認",x.uncertainty]]){const p=add(card,"p","");add(p,"strong","",label+"：");add(p,"span","",value)}for(const s of x.sources||[]){const p=add(card,"p","v2-muted");link(p,s.name,s.url);add(p,"span",""," · "+s.date+" · "+s.type)}}
 }else{title(editorial,"AI 決策分析｜等待正式驗收","目前尚無對應本批資料的正式 AI 分析，不以規則式摘要冒充。")}
 const nav=add(root,"nav","v2-nav");nav.setAttribute("aria-label","角色視角");const roleBtns=[];
 for(const [id,name] of roleDefs){const b=add(nav,"button","v2-btn",name);b.type="button";roleBtns.push([b,id]);b.addEventListener("click",()=>{role=id;active="all";limit=12;render()})}
 const briefing=add(root,"section","v2-panel");const topicsPanel=add(root,"section","v2-panel");const listPanel=add(root,"section","v2-panel");
 const companyPanel=add(root,"section","v2-panel"),benchmark=add(root,"section","v2-panel"),sources=add(root,"section","v2-panel");
 function item(p,x){const card=add(p,"article","v2-card");const top=add(card,"div","v2-meta");add(top,"span",x.score>=80?"v2-score high":"v2-score",`${x.priority} · ${x.score} 分`);add(top,"span","",x.source+" · "+date(x.published));const h=add(card,"h3","");link(h,x.title,x.link);add(card,"p","v2-muted",`${x.grade}｜事件日期待核｜標題規則評分，非 AI 查證`);
 const labels=add(card,"div","v2-labels");for(const t of topics.filter(t=>x.topics.includes(t[0])))add(labels,"span","",t[1]);
 const d=add(card,"details","");add(d,"summary","","MGC Insight｜建議追蹤方向");for(const t of topics.filter(t=>x.topics.includes(t[0])))add(d,"p","",t[1]+"："+t[3]);if(!x.topics.length)add(d,"p","","目前未辨識出直接研究方向。");if(x.related.length){add(d,"p","v2-muted","相似標題候選來源（需人工確認同一事件）");for(const r of x.related)link(d,r.source+"｜"+r.title,r.link)}}
 const form=add(listPanel,"div","v2-controls"),search=add(form,"input","v2-search");search.type="search";search.placeholder="搜尋企業、技術與關鍵字";search.setAttribute("aria-label","搜尋戰情情報");search.addEventListener("input",()=>{query=search.value.trim().toLowerCase();limit=12;renderList()});
 const heading=add(form,"span","v2-muted");const list=add(listPanel,"div","v2-grid");const more=add(listPanel,"button","v2-btn","顯示更多");more.type="button";more.addEventListener("click",()=>{limit+=12;renderList()});
 function scope(){return ranked.filter(x=>x.score>=40&&(role==="all"||x.topics.some(t=>E.roles[role].includes(t))))}
 function renderList(){const items=scope().filter(x=>(active==="all"||x.topics.includes(active))&&(!query||(x.title+" "+x.source+" "+x.topics.map(id=>topics.find(t=>t[0]===id)?.[1]).join(" ")).toLowerCase().includes(query)));heading.textContent=`${topics.find(t=>t[0]===active)?.[1]||"全部相關情報"}｜${items.length} 則候選`;list.replaceChildren();for(const x of items.slice(0,limit))item(list,x);if(!items.length)add(list,"p","v2-muted","目前無符合條件的公開情報。");more.hidden=items.length<=limit}
 function render(){for(const [b,id] of roleBtns)b.setAttribute("aria-pressed",String(role===id));briefing.replaceChildren();title(briefing,"新聞雷達｜規則排序","依標題相關性排序，與上方 ChatGPT 分析分開。");const grid=add(briefing,"div","v2-grid");const fresh=scope().filter(x=>Date.parse(data.generated_at)-Date.parse(x.published)<=72*3600000&&x.score>=60).slice(0,5);for(const x of fresh)item(grid,x);if(!fresh.length)add(grid,"p","v2-muted","近三日無高關聯情報。");
 topicsPanel.replaceChildren();title(topicsPanel,"八大情報中心","點選專區即可篩選；以實際新聞數量呈現。");const tiles=add(topicsPanel,"div","v2-topic-grid");for(const t of topics){const b=add(tiles,"button","v2-topic");b.type="button";b.setAttribute("aria-pressed",String(active===t[0]));add(b,"strong","",t[1]);add(b,"span","",`${ranked.filter(x=>x.score>=40&&x.topics.includes(t[0])).length} 則候選`);b.addEventListener("click",()=>{if(!E.roles[role].includes(t[0]))role="all";active=active===t[0]?"all":t[0];limit=12;render();listPanel.scrollIntoView({block:"start",behavior:"smooth"})})}renderList()}
 title(companyPanel,"企業與商機追蹤池","選擇企業即可搜尋現有新聞。名單為公開研究對象，非 MGC 客戶關係證明。");
 for(const [label,names] of [["CDU／散熱",["Vertiv","Schneider","Motivair","CoolIT","Boyd","台達電","奇鋐","雙鴻","nVent","Rittal","STULZ","三星"]],["AI／ODM",["NVIDIA","AMD","緯創","緯穎","廣達","鴻海","英業達","技嘉","Supermicro","Dell","HPE"]],["CSP／資料中心",["Microsoft","AWS","Google","Meta","Oracle","CoreWeave","Equinix","Digital Realty","NTT","Vantage","AirTrunk"]]]){add(companyPanel,"h3","",label);const g=add(companyPanel,"div","v2-nav");for(const n of names){const b=add(g,"button","v2-btn",n);b.type="button";b.addEventListener("click",()=>{role="all";active="all";query=n.toLowerCase();search.value=n;limit=12;render();listPanel.scrollIntoView({block:"start",behavior:"smooth"})})}}
 title(benchmark,"CDU 公開產品 Benchmark","原廠公布資料（2026-12-07 查閱）；不同工況不得直接比較，未確認欄位留空。");
 const wrap=add(benchmark,"div","v2-table-wrap"),table=add(wrap,"table","v2-table");const head=add(table,"thead",""),tr=add(head,"tr","");for(const x of ["原廠／產品","架構","冷卻能力","流量／差壓","備援／其他","ATD／來源"])add(tr,"th","",x);
 const body=add(table,"tbody","");for(const row of [
 ["Vertiv CoolChip CDU 2300","L2L","2.3 MW","待查","待查","待查","https://www.vertiv.com/en-us/products-catalog/thermal-management/high-density-solutions/vertiv-coolchip-cdu/"],
 ["Motivair (Schneider Electric) MCDU-70","待查","2.5 MW","目標 1.5 LPM/kW","雙板熱／並聯過濾","待查","https://www.motivaircorp.com/news/motivair-by-schneider-electric-announces-new-cdu/"],
 ["CoolIT CHx3000","L2L","3 MW","4,500 LPM / 50 psi（原廠標示）","N+1／ATS","待查","https://www.coolitsystems.com/cdu-product/chx3000/"]]){const r=add(body,"tr","");row.slice(0,6).forEach((v,i)=>{const c=add(r,"td","",v);if(i===5){add(c,"br","");link(c,"原廠資料",row[6])}})}
 title(sources,"規範與原始情報來源","公開入口；規範須核對最新版本及適用條件。來源目錄不代表已自動抓取全文。");
 const sg=add(sources,"div","v2-nav");for(const [n,u] of [["NVIDIA 技術部落格","https://developer.nvidia.com/blog/"],["OCP","https://www.opencompute.org/"],["ASHRAE","https://www.ashrae.org/"],["UL Product iQ","https://productiq.ulprospector.com/"],["IEC","https://www.iec.ch/"],["ISO","https://www.iso.org/"],["公開資訊觀測站","https://mops.twse.com.tw/"],["Data Center Dynamics","https://www.datacenterdynamics.com/"],["Uptime Institute","https://uptimeinstitute.com/"]])link(sg,n,u);
 add(sources,"p","v2-muted","資料安全：本網站僅發布公開情報，不代表公司正式對外聲明。未核實的新聞、產品或認證不得作為規格承諾。");
 render();
}
window.mountMGC=mountMGC;
