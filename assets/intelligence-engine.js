/* MGC Intelligence V2: transparent title-based rules, not AI verification. */
function makeEngine(){
 const topics=[
 ["ceo","經營決策",/資本支出|capex|投資|擴產|營收|revenue|關稅|出口管制|export control|市場規模/i,"觀察需求、資本支出及政策風險；確認事件來源與實際影響。"],
 ["sales","全球業務商機",/資料中心|data cent(er|re)|hyperscal|建廠|新建|擴產|commission|招標|campus|colocation/i,"確認業主、地點、建置階段及冷卻架構；不等同訂單。"],
 ["competitor","全球競品雷達",/vertiv|coolit|motivair|schneider|boyd|台達電|奇鋐|雙鴻|nvent|rittal|stulz|三星|samsung|avc|auras/i,"核對原廠產品規格、架構、量產狀態與工況。"],
 ["tech","液冷技術",/液冷|水冷|冷板|coolant distribution|\bCDU\b|liquid.cooling|cold.plate|manifold|\bQDC\b|800\s*vdc|浸沒|rack density/i,"確認技術條件、熱負載、ATD、流量與系統適用性。"],
 ["factory","工廠與供應鏈",/pump|泵浦|幫浦|heat exchanger|板熱|valve|閥|sensor|感測|filter|濾芯|供應鏈|產能|製造|manufactur|supply chain/i,"確認零件供應、可製造性、檢驗與替代料驗證。"],
 ["quality","品質與可靠度",/reliability|可靠度|潔淨|contaminat|filtration|beta ratio|corrosion|腐蝕|leak|漏水|seal|密封|cavitation|氣蝕|endurance|\bORT\b|FMEA|水質|coolant chemistry|particle/i,"取得原始試驗條件及失效證據；評估可靠度驗證。"],
 ["si","SI 案場工程",/manifold|流量平衡|flow balanc|差壓|differential pressure|commissioning|\bFAT\b|\bSAT\b|flush|沖洗|排氣|air vent|failover|群控|hot standby|pressure relief|洩壓/i,"檢查施工介面、沖洗、平衡、驗收與備援測試。"],
 ["standards","國際規範與認證",/\bOCP\b|ASHRAE|\bUL\b|\bIEC\b|\bISO\b|\bCE\b|DSX|qualification|認證|規範|standard|合規/i,"核對版本、適用範圍及原文；不將指南直接視為強制要求。"]
 ];
 const core=/液冷|水冷|冷板|散熱|coolant|\bCDU\b|liquid.cooling|cold.plate|manifold|data cent(er|re)|資料中心|伺服器|server|hyperscal/i;
 const low=/AI 玩具|AI玩具|AI toys|字型|字體|font|權證|個股概覽|星座|生成式 AI.*醫療|資安|密碼學|cryptograph|cybersecurity/i;
 const company=/元鈦|mgcooling|meta green cooling/i;
 const roles={all:topics.map(t=>t[0]),ceo:["ceo","competitor","sales"],sales:["sales","competitor","ceo"],engineering:["tech","factory","quality","si","standards"]};
 const sourceGrade=x=>/元鈦官網|^NVIDIA$|^Vertiv$|^OCP$|^ASHRAE$|^CoolIT Systems$/.test(x)?{score:80,label:"標示官方來源・原文待核"}:/DIGITIMES|經濟日報|工商時報|Reuters|路透|Bloomberg|彭博|中央社|UDN/i.test(x)?{score:60,label:"媒體報導・待核"}:{score:40,label:"聚合來源・待核"};
 const norm=s=>String(s||"").toLowerCase().replace(/[^\p{L}\p{N}]/gu,"");
 function rank(item,now=Date.now()){
  const title=String(item.title||""),tags=(item.tags||[]).join(" "), text=title+" "+tags, matched=topics.filter(t=>t[2].test(title)).map(t=>t[0]);
  const direct=core.test(title)||company.test(title), special=matched.some(x=>["quality","si","standards","tech"].includes(x));
  const engineeringContext=/data cent(er|re)|資料中心|液冷|水冷|coolant|\bCDU\b|manifold|伺服器|server/i.test(title);
  const relevance=direct?(company.test(title)?100:95):special&&engineeringContext?85:["competitors","customers","cooling_tech","datacenter","quality","si","standards","factory"].includes(item.category)?50:20;
  const impact=/\bMW\b|\d+\s*MW|擴產|建廠|量產|投資|failover|漏水|可靠度|export control|出口管制|認證|qualification/i.test(text)?90:matched.length?65:30;
  const src=sourceGrade(String(item.source||"")), age=(now-Date.parse(item.published))/3600000;
  const fresh=Number.isFinite(age)&&age>=0?age<=24?100:age<=72?85:age<=168?60:age<=720?30:0:0;
  const action=matched.length?80:20;
  let score=Math.round(relevance*.35+impact*.25+src.score*.2+action*.1+fresh*.1);
  if(!direct && !engineeringContext)score=Math.min(score,59);
  if(/ETF|月月配|配息率|權證|etf|股息|基金/.test(title)&&!/CDU|冷卻系統|液冷產品/.test(title))score=Math.min(score,29);
  if(low.test(title)&&!engineeringContext)score=Math.min(score,29);
  if(/目標價|權證|股價|盤中飆|stock price/i.test(title)&&! /建廠|量產|CDU|液冷產品|冷卻系統/i.test(title))score=Math.min(score,49);
  if(!Number.isFinite(age)||age<0)score=Math.min(score,39);
  return {...item,topics:matched,score,grade:src.label,priority:score>=80?"P0":score>=60?"P1":score>=40?"P2":"P3"};
 }
 function group(items,now=Date.now()){
  const sorted=items.filter(x=>x&&x.title&&x.link)
   .map(x=>({item:rank(x,now),time:Date.parse(x.published)}))
   .sort((a,b)=>b.item.score-a.item.score||b.time-a.time);
  // Index only group leaders. A related article must never attract a later one.
  const groups=[],byLink=new Map(),byTitle=new Map(),byGram=new Map();
  for(const {item:x,time} of sorted){
   const title=norm(x.title),grams=new Set();
   for(let i=0;i+2<title.length;i++)grams.add(title.slice(i,i+3));
   // The first matching leader wins, even if a later match is exact.
   let first=Math.min(byLink.get(x.link)??groups.length,byTitle.get(title)??groups.length);
   const overlap=new Map();
   for(const gram of grams){
    const leaders=byGram.get(gram);
    if(!leaders)continue;
    for(const leader of leaders){
     if(leader.index>=first)break;
     if(!(Math.abs(time-leader.time)<72*3600000))continue;
     const count=(overlap.get(leader)||0)+1;
     overlap.set(leader,count);
     if(2*count/(grams.size+leader.size)>.76)first=leader.index;
    }
   }
   const old=groups[first];
   if(old){
    if(x.link!==old.link&&!old.related.some(r=>r.link===x.link))old.related.push(x);
    continue;
   }
   const leader={index:groups.length,time,size:grams.size};
   byLink.set(x.link,leader.index);
   byTitle.set(title,leader.index);
   for(const gram of grams){
    if(!byGram.has(gram))byGram.set(gram,[]);
    byGram.get(gram).push(leader);
   }
   groups.push({...x,related:[]});
  }
  return groups;
 }
 return {topics,roles,rank,group};
}
if(typeof module !== 'undefined') module.exports=makeEngine;
if(typeof window !== 'undefined') window.MGCIntelligence=makeEngine();
