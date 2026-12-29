/* MGCooling V3.0.2. The public dashboard reads only the reviewed production feed. */
'use strict';
async function readFeed(path) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 16000);
    try {
      const response = await fetch(path + '?t=' + Date.now(), {
        cache: 'no-store', credentials: 'omit', signal: controller.signal
      });
      if (!response.ok) throw Error('HTTP ' + response.status);
      return await response.json();
    } catch (error) {
      if (attempt === 2) throw error;
      await new Promise(resolve => setTimeout(resolve, 500 * (attempt + 1)));
    } finally {
      clearTimeout(timer);
    }
  }
}

function startDashboard(D, config) {
const E = window.MGCIntelligence;
const ED = D.editorial;
const P = config?.company_profile || { name:'元鈦科技股份有限公司', website:'https://mg-cooling.com/', certifications:[], models:'認證資料暫時無法載入', verify_note:'請以原廠文件為準' };
const rolesOK = ['all', 'ceo', 'sales', 'engineering'].every(k => {
  const r = ED?.roles?.[k];
  return r && r.actions?.length === 3 && r.insight_titles?.length && r.sources?.length;
});
if (!E || !window.mountComparison || ED?.status !== 'reviewed' || ED.publisher !== 'ChatGPT' ||
    ED.source_generated_at !== D.generated_at || !rolesOK || !ED.insights?.length ||
    !ED.modules || !ED.topics || !ED.categories || !Array.isArray(D.official_news) ||
    !D.items?.length || !Number.isSafeInteger(D.new_count) || D.new_count < 0 ||
    !D.categories.every(c => /^[a-z][a-z0-9_]*$/.test(c.id)) ||
    !ED.insights.every(x => ['all','ceo','sales','engineering'].includes(x.role))) {
  throw Error('Invalid release');
}
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)], root=$('#app'), modal=$('#modal'), body=$('#modalBody');
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const linePaths={
 compare:'M4 4h6v16H4zM14 4h6v16h-6zM5 9h4M15 14h4',
 company:'M3 21h18M5 21V4l10-2v19M15 9h4v12M8.5 7h.5m2.5 0h.5M8.5 11h.5m2.5 0h.5M8.5 15h.5m2.5 0h.5',
 radar:'M21.5 12a9.5 9.5 0 1 1-9.5-9.5M17.5 12a5.5 5.5 0 1 1-5.5-5.5M12 12l8-8M12 11a1 1 0 1 1 0 2 1 1 0 1 1 0-2',
 checklist:'M8 5h12v16H4V5h4m0-2h8v4H8zM8 14l2.5 2.5L16 11',
 wave:'M2 12h4l3-8 5.5 16 3.5-8h4',
 
 home:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 grid:'M12 2A10 10 0 1 0 22 12M12 6a6 6 0 1 0 6 6M12 12l8-8M12 11a1 1 0 1 0 0 2a1 1 0 1 0 0-2',
 star:'M12 2q1 9 10 10q-9 1-10 10q-1-9-10-10q9-1 10-10M20 2v5m-2.5-2.5h5',
 mark:'M6 3h12q1 0 1 1v17l-7-4.8L5 21V4q0-1 1-1Z',
 list:'M9 5h12M9 12h12M9 19h12M2 5l1.5 1.5L6 3.5M2 12l1.5 1.5 2.5-3M2 19l1.5 1.5 2.5-3',
 brief:'M3 6h18v14H3zM9 6V3h6v3M3 11q9 4 18 0M12 12v3',
 layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
 chip:'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
 factory:'M3 21V4h6v9l6-4v4l6-4v12zM7 17h1m3 0h1m3 0h1',
 files:'M14 3H6v18h13V8zM14 3v5h5M9 12h7m-7 4h5',
 arrow:'M4 12h16m-6-6 6 6-6 6',right:'M9 5l7 7-7 7',down:'M5 9l7 7 7-7',upRight:'M5 19 19 5M7 5h12v12',
 close:'M5 5l14 14M19 5 5 19',check:'m4 12 5 5 11-11',
 db:'M4 6a8 3.4 0 1 0 16 0a8 3.4 0 1 0-16 0v12a8 3.4 0 1 0 16 0V6M4 12a8 3.4 0 1 0 16 0',
 chart:'M4 18V9m5 9V4m5 14v-6m5 6V7M2 21h20',trend:'M3 17l6-6 4 4 8-10M14 5h7v7',
 clock:'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 7v5l3 2',
 cal:'M4 5h16v16H4zM4 10h16M8 3v4m8-4v4',
 globe:'M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20M12 2c-6 5-6 15 0 20M12 2c6 5 6 15 0 20M2 12h20',
 meg:'M3 10l5-1 12-5v15L8 14l-5-1zM8 14l2 6H6l-2-7M8 9v5',
 gear:'M5 3l4 4-2 2-4-4C1 11 5 14 10 13l8 8 3-3-8-8c1-5-2-9-8-7Z',
 source:'M10 13a5 5 0 0 0 7 0l4-4a4.5 4.5 0 0 0-6-6l-3 3M14 11a5 5 0 0 0-7 0l-4 4a4.5 4.5 0 0 0 6 6l3-3',
 find:'M10 3a7 7 0 1 0 0 14a7 7 0 1 0 0-14m5 12 6 6',
 bulb:'M9 18h6M10 21h4M9 15c0-3-4-3-4-7a7 7 0 0 1 14 0c0 4-4 4-4 7z',
 copy:'M8 8h12v13H8zM16 5V3H4v13h1'
};
const ico=(k,s=18)=>'<svg class="ico" aria-hidden="true" width="'+s+'" height="'+s+'" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+linePaths[k]+'"/></svg>';
const tw=t=>new Date(new Date(t).getTime()+28800000).toISOString(), ymd=t=>tw(t).slice(0,10), md=t=>ymd(t).slice(5).replace('-','/'), hm=t=>tw(t).slice(11,16), t0=Date.parse(D.generated_at), today=ymd(t0);
const dayName='週'+'日一二三四五六'[new Date(today).getUTCDay()];
const total=n=>n.toLocaleString('en-US');
const pages={home:'戰情總覽',radar:'新聞雷達',compare:'CDU 比較',archive:'情報庫',company:'元鈦專區'};
const roles={all:['總覽','home'],ceo:['經營','trend'],sales:['業務','brief'],engineering:['工程與品質','chip']};
const cats=Object.fromEntries(D.categories.map(x=>[x.id,x.name])),topics=Object.fromEntries(E.topics.map(t=>[t[0],t[1]]));
const raw=D.items.map((x,i)=>({...x,idx:i}));
let grouped;
function ensureGroups(){return grouped??=E.group(raw,t0).filter(x=>x.score>=40)}
const arrivals=new Map();
for(const x of raw){const key=ymd(x.first_seen);arrivals.set(key,(arrivals.get(key)||0)+1)}

const storageKey='mgc-dashboard-'+D.generated_at;
const mem=(()=>{try{return JSON.parse(localStorage.getItem(storageKey))||{}}catch{return {}}})();
let page='home',role='all',days=7,topic='all',query='',period='all',cat='all',tag='all',limit=12,ordering='rank',expanded=new Set();
const keys=Array.isArray(mem?.saved)?mem.saved:[];
const bookmarks=new Set(keys.filter(k=>typeof k==='string' && /^[ni][0-9]+$/.test(k)));
const tasks=new Set(Array.isArray(mem?.tasks)?mem.tasks:[]);
let temp=false;
function persist(){try{localStorage.setItem(storageKey,JSON.stringify({saved:[...bookmarks],tasks:[...tasks]}))}catch{temp=true}}
function url(s){try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password?esc(u.href):''}catch{return ''}}
function href(title,link,clazz=''){const u=url(link);return u?'<a class="'+clazz+'" rel="noopener noreferrer" target="_blank" href="'+u+'">'+esc(title)+ico('upRight',15)+'</a>':esc(title)}
function citations(arr){return '<div class="refs">'+(arr||[]).map(x=>'<div>'+href(x.name,x.url)+'<small>'+esc(x.date)+'　·　'+esc(x.type)+'</small></div>').join('')+'</div>'}
function refDetails(s,label='查證來源'){return s?.length?'<details class="plain"><summary>'+ico('source',15)+esc(label)+'（'+s.length+'）'+ico('down',15)+'</summary>'+citations(s)+'</details>':''}
function aiNote(x){return x?'<aside class="ainote"><div class="label">'+ico('star',16)+'AI 摘要</div><p>'+esc(x.summary)+'</p>'+refDetails(x.sources)+'</aside>':''}
function note(k){
 const x=ED.modules[k];
 if(k!=='benchmark')return aiNote(x);
 const same=['GoCool','25% PG','3,000 L/min','ATD 6、5、4°C 分別為 3、2.5、2 MW'].every(v=>x.summary.includes(v)) && x.sources.some(s=>s.url.startsWith('https://www.deltapowersolutions.com/')&&s.url.includes('3000kw'));
 if(!same)return aiNote(x);
 return '<section class="card example"><div><div class="kicker">'+ico('chart',18)+'台達 GoCool-3000　｜　同機型比較</div><h2>ATD 從 6°C 降到 4°C，額定解熱量少 1 MW</h2><p>一次側用水，二次側用 25% PG，兩側流量均為 3,000 L/min。</p></div><div class="condBars">'+[[6,3],[5,2.5],[4,2]].map(([a,b])=>'<div><span>ATD '+a+'°C</span><div><i style="width:'+b/3*100+'%"></i></div><b>'+b+' MW</b></div>').join('')+'</div><details class="plain"><summary>展開 AI 工況分析及 '+x.sources.length+' 個來源 '+ico('down',15)+'</summary>'+aiNote(x)+'</details></section>'
}
function heading(text,icon){return '<h2>'+ico(icon,21)+esc(text)+'</h2>'}
let toastTimer;
function toast(s){const n=$('#notice');n.textContent=s;n.classList.add('on');clearTimeout(toastTimer);toastTimer=setTimeout(()=>n.classList.remove('on'),2200)}
function show(title,html){$('#modalTitle').textContent=title;body.innerHTML=html;if(!modal.open)modal.showModal();body.scrollTop=0}
modal.addEventListener('click',e=>{if(e.target!==modal)return;let r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()});
modal.addEventListener('close',()=>body.replaceChildren());
function nav(){
 $('#nav').innerHTML=Object.entries(pages).map(([id,label])=>'<button data-page="'+id+'" '+(page===id?'aria-current="page"':'')+'>'+ico(({home:'home',radar:'radar',compare:'compare',archive:'db',company:'company'})[id],17)+label+'</button>').join('');
 $('#openSearch').innerHTML=ico('find')+'<span>搜尋情報</span><kbd>/</kbd>';
 $('#saved').innerHTML=ico('mark',20)+(bookmarks.size?'<b>'+bookmarks.size+'</b>':'');
 $('.modalHead button').innerHTML=ico('close',22)
}
function roleBox(){return '<div role="group" class="role" aria-label="角色視角">'+Object.entries(roles).map(([k,[n,ic]])=>'<button aria-pressed="'+(k===role)+'" data-role="'+k+'">'+ico(ic,16)+n+'</button>').join('')+'</div>'}
function titleMain(title,sub='',switcher=false){return '<div class="title"><div class="hd"><h1>'+title+'</h1><span>'+sub+'</span></div>'+(switcher?roleBox():'')+'</div>'}
function companyTicker(){
 const news=D.official_news[0];
 if(!news)return '<button class="ticker" data-page="company"><span>'+ico('meg',16)+'元鈦動態</span><b>查看元鈦公司資訊與公開認證</b>'+ico('right',14)+'</button>';
 return '<button class="ticker" data-page="company"><span>'+ico('meg',16)+'元鈦動態</span><time>'+ymd(news.published).replaceAll('-','.')+'</time><b>'+esc(news.title)+'</b><em>全部動態 '+ico('right',14)+'</em></button>'
}
function actionText(s){
 const cut='，';
 const parts=s.split(cut),first=parts[0].length;
 return parts.length===2 && first>=10 && first<=20 && parts[1].length>=6
  ? esc(parts[0])+cut+'<br class="phrase">'+esc(parts[1]) : esc(s);
}
function headlineText(headline) {
 const text=headline.replace(/。$/,'');
 const clauses=text.split('，');
 if(clauses.length===2) clauses[0]+='，';
 const wide=s=>Array.from(s).reduce((n,ch)=>n+(ch.charCodeAt(0)<128 ? 0.55 : 1),0);
 if (clauses.length===2 && clauses.every(s=>wide(s)>=5 && wide(s)<=12.5)) {
  return clauses.map(s=>'<span class="clause">'+esc(s)+'</span>').join('');
 }
 return text.split('，').map(esc).join('，<wbr>');
}

function home(){
 const brief=ED.roles[role], actions=brief.actions;
 const sel=ED.insights.map((x,i)=>({...x,i})).filter(x=>brief.insight_titles.includes(x.title));
 const title=headlineText(brief.headline);
 const rows=sel.map(x=>'<article class="insrow"><button class="ins" data-insight="'+x.i+'"><span class="pill '+x.role+'">'+({ceo:'經營',sales:'業務',engineering:'工程'}[x.role]||'綜合')+'</span><b>'+esc(x.title)+'</b><small>'+ico('source',13)+x.sources.length+' 來源</small>'+ico('right',16)+'</button>'+saveBtn('i'+x.i,x.title)+'</article>').join('');
 return companyTicker()+titleMain('每日戰情','<span class="dateLabel">'+ico('cal',16)+today.replaceAll('-','.')+' '+dayName+'</span><span class="timestamp">'+hm(t0)+' 更新<span class="zone">（台北）</span></span>',true)+
 '<div class="board"><section class="lead"><div class="rackPhoto" aria-hidden="true"></div><div class="leadText"><div class="kicker">'+ico('star',20)+'AI 決策摘要<span class="roleLabel">'+roles[role][0]+'</span></div><h2>'+title+'</h2><p>'+esc(brief.summary)+'</p></div>'+
 '<div class="leadfoot"><button data-do="roleRefs">'+ico('source',17)+'查閱 '+brief.sources.length+' 個來源</button><button data-do="copy" title="複製目前角色的摘要和行動">'+ico('copy',15)+'複製摘要</button></div></section>'+
 '<section class="card actions"><div class="sectionHd">'+heading('優先行動','checklist')+'<span id="taskCount" title="僅限這個瀏覽器的個人標記"></span></div><div class="steps">'+actions.map((x,i)=>'<label><input type="checkbox" class="tick" data-index="'+i+'" '+(tasks.has(role+i)?'checked':'')+'><span>'+ico('check',14)+'</span><p>'+actionText(x)+'</p></label>').join('')+'</div></section>'+
 '<section class="card insight"><div class="sectionHd">'+heading('關鍵情報','layers')+'<span class="count">'+sel.length+'</span><button class="txtbtn push" data-do="allInsights">閱讀全部 '+ico('arrow',16)+'</button></div><div class="rows">'+rows+'</div></section>'+
 '<section class="card trend" id="trend">'+trend()+'</section></div>'+
 '<section class="card latest"><div class="sectionHd">'+heading('新聞雷達','radar')+'<span class="muted">近 72 小時<span class="method"> · 標題關聯排序</span></span><button class="txtbtn push" data-page="radar">查看全部 '+ico('arrow',16)+'</button></div><div class="newsRows">'+ (scope().filter(x=>x.score>=60&&t0-Date.parse(x.published)<=72*3600000).slice(0,3).map(x=>newsRow(x,true)).join('')||empty('近 72 小時沒有符合此角色的高關聯新聞')) +'</div></section>'
}
function taskCount(){
 const n=$('#taskCount');if(!n)return;
 const done=$$('.tick:checked').length;
 n.innerHTML='<span class="progressSteps" aria-hidden="true">'+[0,1,2].map(i=>'<i class="'+(i<done?'filled':'')+'"></i>').join('')+'</span>'+done+' / 3 已完成';
 n.setAttribute('aria-live','polite');
}
function saveBtn(key,title){return '<button class="save" data-save="'+key+'" aria-pressed="'+bookmarks.has(key)+'" aria-label="收藏 '+esc(title)+'" title="收藏">'+ico('mark',17)+'</button>'}
function toggleSave(key){
 bookmarks.has(key)?bookmarks.delete(key):bookmarks.add(key);persist();
 $$('[data-save="'+key+'"]').forEach(el=>el.setAttribute('aria-pressed',String(bookmarks.has(key))));
 nav();if(modal.open&&$('#savedList'))savedView();
 toast((bookmarks.has(key)?'已加入收藏':'已取消收藏')+(temp?' · 僅在本次瀏覽有效':' · 只儲存在此瀏覽器'))
}
function trend(){
 const hist=Array.from({length:days},(_,j)=>{
   const t=t0-(days-j-1)*864e5,date=ymd(t);
   return {date,label:md(t),n:arrivals.get(date)||0}
 });
 const max=Math.max(1,...hist.map(x=>x.n)),now=hist.at(-1).n;
 const pts=hist.map(({n},i)=>[i*600/(days-1),150-116*n/max]);
 // Cubic joins stay between the two actual sample values.
 let line='M'+pts[0].join(' ');
 for(let i=1;i<pts.length;i++){
   const [x,y]=pts[i], [px,py]=pts[i-1], d=(x-px)*.4;
   const slope=k=>{
     if(!k||k===pts.length-1)return 0;
     const a=pts[k][1]-pts[k-1][1],b=pts[k+1][1]-pts[k][1];
     return a*b>0 ? .4*Math.sign(a)*Math.min(Math.abs(a),Math.abs(b)):0
   };
   line+=' C'+[px+d,py+slope(i-1),x-d,y-slope(i),x,y].join(' ');
 }
 // At two weeks, pair the full trend with a keyboard-accessible two-row date index.
 const area='<svg aria-hidden="true" viewBox="0 0 600 150" preserveAspectRatio="none"><defs><linearGradient id="series" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#317dff" stop-opacity=".24"/><stop offset="1" stop-color="#317dff" stop-opacity=".015"/></linearGradient></defs>'+
 '<path fill="url(#series)" d="'+line+' L600 150H0Z"/><path fill="none" stroke="currentColor" stroke-width="2.6" vector-effect="non-scaling-stroke" d="'+line+'"/></svg>';
 return '<div class="sectionHd">'+heading('收錄趨勢','wave')+'<div class="seg push">'+[7,14].map(d=>'<button data-days="'+d+'" aria-pressed="'+(days===d)+'">'+d+' 日</button>').join('')+'</div></div>'+
 '<div class="trendTop"><button class="todayNum" data-day="'+today+'"><b>'+now+'</b>則<span>'+(ymd(Date.now())===today?'今日收錄':md(t0)+' 收錄')+'</span></button><button class="latestNum" data-day="batch">本批 +'+D.new_count+ico('right',14)+'</button></div>'+
 '<div class="plot n'+days+'" style="--step:'+100/(days-1)+'%">'+area+
 (days===14?'<div class="dayIndex">':'')+
 hist.map(({date,label,n},i)=>'<button data-day="'+date+'" aria-label="'+label+' 首次收錄 '+n+' 則" title="查看 '+label+' 首次收錄的 '+n+' 則" class="barCol '+(days===7?'dot ':'dayKey ')+(date===today?'current':'')+'" style="--x:'+pts[i][0]/6+'%;--point:'+pts[i][1]/150+';--y:'+pts[i][1]*2/3+'%"><span><b>'+n+'</b></span><small>'+label+'</small></button>').join('')+
 (days===14?'</div>':'')+'</div>'+
 '<div class="trendFoot">依首次收錄日統計<span>截至 '+hm(t0)+'（台北）</span></div>'
}
function insightDetail(i){
 const x=ED.insights[i];
 return '<article class="detail"><div class="detailMeta">'+({ceo:'經營',sales:'業務',engineering:'工程'}[x.role]||'綜合')+'　·　可信度'+({high:'高',medium:'中',low:'低'}[x.confidence]||'待核')+saveBtn('i'+i,x.title)+'</div><h3>'+esc(x.title)+'</h3>'+[['fact','已知事實'],['analysis','AI 判讀'],['action','建議行動'],['uncertainty','待確認事項']].map(([k,label])=>'<section class="'+k+'"><b>'+label+'</b><p>'+esc(x[k])+'</p></section>').join('')+'<h4>查證來源</h4>'+citations(x.sources)+'</article>'
}
function scope(){
 const filtered=ensureGroups().filter(x=>role==='all'||x.topics.some(t=>E.roles[role].includes(t)));
 if(role==='all')return filtered;
 const w={ceo:{ceo:8,competitor:4,sales:2},sales:{sales:8,ceo:2,competitor:3},engineering:{tech:5,factory:4,quality:8,si:8,standards:6}}[role];
 const score=x=>x.score+Math.max(0,...x.topics.map(t=>w[t]||0));return filtered.sort((a,b)=>score(b)-score(a))
}
function newsRow(x,ranked=false){
 const when=md(x.published);
 return '<article class="newsRow">'+(ranked?'<span class="grade '+x.priority+'" title="標題規則評分 '+x.score+'">'+x.priority+'</span>':'')+
 '<div>'+href(x.title,x.link,'newsTitle')+'<div class="meta"><span>'+esc(x.source)+'</span><span>'+when+' 刊登</span><span>'+md(x.first_seen)+' 收錄</span><span>'+esc(cats[x.category])+'</span></div>'+
 (ranked?'<details class="plain reason"><summary>追蹤依據'+ico('down',14)+'</summary><p>'+esc(x.grade)+'　·　依標題評分 '+x.score+'，尚待核對事件日期。</p>'+E.topics.filter(t=>x.topics.includes(t[0])).map(t=>'<p>'+esc(t[1])+' · '+esc(t[3])+'</p>').join('')+(x.related?.length?'<h4>相似報導</h4>'+x.related.map(r=>href(r.title,r.link)).join('<br>'):'')+'</details>':'')+
 '</div>'+saveBtn('n'+x.idx,x.title)+'</article>'
}
const watchlists={'CDU 與散熱':['Vertiv','Schneider','Motivair','CoolIT','Boyd','台達電','奇鋐','雙鴻','nVent','Rittal','STULZ','三星'],'AI 與 ODM':['NVIDIA','AMD','緯創','緯穎','廣達','鴻海','英業達','技嘉','Supermicro','Dell','HPE'],'CSP 與資料中心':['Microsoft','AWS','Google','Meta','Oracle','CoreWeave','Equinix','Digital Realty','NTT','Vantage','AirTrunk']};
function searchField(label,txt,id='query'){return '<label class="field">'+ico('find',19)+'<input type="search" id="'+id+'" placeholder="'+label+'" aria-label="'+label+'" value="'+esc(txt)+'"></label>'}
function options(kv,active){return Object.entries(kv).map(([k,v])=>'<option '+(k===active?'selected':'')+' value="'+esc(k)+'">'+esc(v)+'</option>').join('')}
function meta(id,txt,kv,k){return '<label class="select"><select aria-label="'+txt+'" id="'+id+'">'+options(kv,k)+'</select></label>'}
function radar(){
 const pool=scope();
 return titleMain('新聞雷達','依新聞標題與關聯性篩選，原文待核',true)+
 '<div class="topics topicList">'+Object.entries({all:'全部主題',...Object.fromEntries(Object.entries(topics).filter(([k])=>E.roles[role].includes(k)))}).map(([k,name])=>'<button data-topic="'+k+'" aria-pressed="'+(k===topic)+'">'+esc(name)+' <small>'+total((k==='all'?pool:grouped.filter(x=>x.topics.includes(k))).length)+'</small></button>').join('')+'</div>'+
 aiNote(topic==='all'?(role==='all'?ED.modules.radar:ED.roles[role]):ED.topics[topic])+
 '<div class="controls">'+searchField('搜尋公司、技術或來源',query)+meta('order','排序',{rank:'關聯優先',time:'刊登日優先'},ordering)+'<button class="util" data-do="watch">'+ico('brief')+'企業追蹤</button></div><div id="results"></div>'
}
const matches=(x,term)=>!term||[x.source,x.title,...x.tags,cats[x.category],...(x.topics||[]).map(k=>topics[k])].join(' ').toLowerCase().includes(term.trim().toLowerCase());
function empty(txt='找不到符合條件的情報'){return '<div class="empty">'+ico('find',25)+esc(txt)+'</div>'}
function radarList(){
 let list=scope().filter(x=>(topic==='all'||x.topics.includes(topic))&&matches(x,query));
 if(ordering==='time')list.sort((a,b)=>Date.parse(b.published)-Date.parse(a.published));
 $('#results').innerHTML='<div class="resultTitle">符合條件的情報　'+total(list.length)+' 則</div><section class="card newsRows">'+(list.slice(0,limit).map(x=>newsRow(x,true)).join('')||empty())+'</section>'+(list.length>limit?'<button class="util more" data-do="more">再顯示 '+Math.min(12,list.length-limit)+' 則 '+ico('down')+'</button>':'')
}
function archive(){
 const periods={all:'全部日期',batch:'本批新增',h24:'刊登近 24 小時',h72:'刊登近 3 天',h168:'刊登近 7 天',h720:'刊登近 30 天'};
 for(let i=0;i<14;i++)periods[ymd(t0-i*864e5)]=md(t0-i*864e5)+' 收錄';
 return titleMain('情報庫','共 '+total(raw.length)+' 則　／　'+D.categories.length+' 個分類')+note('archive')+
 '<div class="controls">'+searchField('搜尋原始報導',query)+meta('cat','分類',{all:'全部分類',...cats},cat)+meta('period','日期',periods,period)+meta('tag','商機標籤',{all:'全部標籤',...Object.fromEntries(D.tags.map(x=>[x.name,x.name]))},tag)+'<button class="util" data-do="reset">清除篩選</button></div><div id="results"></div>'
}
function archiveList(){
 let filtered=raw.filter(x=>matches(x,query)&&(tag==='all'||x.tags.includes(tag))&&(cat==='all'||x.category===cat)&&(period==='all'||(period==='batch'?Date.parse(x.first_seen)===t0:period.startsWith('h')?(t0-Date.parse(x.published)<=Number(period.slice(1))*3600e3):ymd(x.first_seen)===period)));
 const showEmpty=cat==='all'&&period==='all'&&tag==='all'&&!query;
 let groups=D.categories.filter(c=>cat==='all'||c.id===cat).map(c=>{
 let list=filtered.filter(x=>x.category===c.id);
 if(!list.length&&!showEmpty&&cat==='all')return '';
 let key=c.id, count=list.length, n=expanded.has(key)?count:3;
 return '<section class="card catBlock" id="group-'+key+'"><div class="sectionHd"><h2>'+esc(c.name)+'</h2><span class="count">'+count+'</span><button data-catnote="'+key+'" class="txtbtn push">'+ico('star',14)+'分類摘要</button></div><div class="newsRows">'+(count?list.slice(0,n).map(x=>newsRow(x)).join(''):empty('此分類沒有符合的新聞'))+'</div>'+(count>3?'<button data-expand="'+key+'" class="txtbtn expand">'+(n===3?'展開其餘 '+(count-3)+' 則':'收合')+ico(n===3?'down':'right',15)+'</button>':'')+'</section>'
 }).join('');
 $('#results').innerHTML='<div class="resultTitle" role="status">符合篩選　'+total(filtered.length)+' 則</div><div class="categoryGrid '+(cat==='all'?'':'one')+'">'+(groups||empty())+'</div>'
}
function company(){
 const groups=[['NVIDIA 技術部落格','https://developer.nvidia.com/blog/'],['OCP','https://www.opencompute.org/'],['ASHRAE','https://www.ashrae.org/'],['UL Product iQ','https://productiq.ulprospector.com/'],['IEC','https://www.iec.ch/'],['ISO','https://www.iso.org/'],['公開資訊觀測站','https://mops.twse.com.tw/'],['Data Center Dynamics','https://www.datacenterdynamics.com/'],['Uptime Institute','https://uptimeinstitute.com/']];
 const report=x=>'<div class="official"><time>'+ymd(x.published).replaceAll('-','.')+'</time>'+href(x.title,x.link)+'</div>';
 return titleMain('元鈦專區',href(P.name,P.website)) +note('company')+'<div class="board companyBoard"><section class="card"><div class="sectionHd">'+heading('官網動態','meg')+'<span class="count">'+D.official_news.length+'</span></div>'+D.official_news.slice(0,3).map(report).join('')+(D.official_news.length>3?'<details class="plain"><summary>較早消息（'+(D.official_news.length-3)+'）'+ico('down',16)+'</summary>'+D.official_news.slice(3).map(report).join('')+'</details>':D.official_news.length?'':empty('尚無官網消息'))+'</section><section class="card certs">'+heading('公開認證資料','files')+'<p>適用型號及效期請依原廠文件核對。</p>'+P.certifications.map(x=>'<details class="plain"><summary>'+esc(x.badge)+ico('down',14)+'</summary><p>'+esc(x.name)+'<br>'+esc(x.detail)+'</p>'+(x.link?href('查閱 UL Product iQ',x.link):'')+'</details>').join('')+'<small>'+esc(P.models)+'。'+esc(P.verify_note)+'。</small></section></div><section class="card sourcePanel">'+heading('規範與情報來源','globe')+note('sources')+'<div class="topics">'+groups.map(g=>href(...g)).join('')+'</div></section>'
}
function updateResults(){if(page==='archive')archiveList();else if(page==='radar')radarList()}
function render(){
 nav();
 document.documentElement.dataset.page=page;
 if(page==='compare'){
 root.innerHTML=titleMain('CDU 比較','<span class="specDates"><span>規格查閱 2026.12.08</span><span>AI 分析 '+today.replaceAll('-','.')+'</span><span>不同工況不作效能排名</span></span>')+'<div id="comparison"></div>';
 mountComparison($('#comparison'), note, esc)
 }else{
 root.innerHTML=page==='home'?home():page==='company'?company():page==='radar'?radar():archive();
 updateResults();taskCount()
 }
}
function remember(){
 try{history.replaceState({page,role,days,topic,query,period,cat,tag,limit,ordering,expanded:[...expanded],pos:window.scrollY},'')}catch{}
}
function go(dest,params={}){
 remember();
 if(modal.open)modal.close();page=dest;topic='all';cat='all';query=params.q||'';tag='all';period=params.day||'all';limit=12;expanded.clear();
 try{history.pushState(null,'','#'+dest)}catch{}
 render();window.scrollTo(0,0)
}
function searchView(){
 show('搜尋情報',searchField('搜尋全部 '+total(raw.length)+' 則報導','','globalQuery')+'<div id="quick"></div>');quick();$('#globalQuery').focus()
}
function quick(){
 let q=$('#globalQuery').value.trim();
 let items=raw.filter(x=>matches(x,q));
 $('#quick').innerHTML='<h4>'+(q?'搜尋結果　'+total(items.length)+' 則':'最新收錄')+'</h4>'+(items.length?items.slice(0,6).map(x=>newsRow(x)).join(''):'<p>沒有符合條件的新聞。</p>')+(items.length>6?'<button data-do="fullSearch" class="util more">查看全部 '+total(items.length)+' 則 '+ico('arrow',15)+'</button>':'')
}
function savedView(){
 let content=[...bookmarks].reverse().map(k=>{let i=Number(k.slice(1)),x=ED.insights[i];if(k.startsWith('i')&&x)return '<div class="insrow"><button data-insight="'+i+'" class="ins">'+esc(x.title)+ico('right',15)+'</button>'+saveBtn(k,x.title)+'</div>';return raw[i]?newsRow(raw[i]):''}).join('');
 show('我的收藏','<div id="savedList">'+(content||empty('點情報旁的書籤，即可加入收藏。'))+'</div><p class="muted">收藏與行動勾選僅存於此瀏覽器，依發布批次分開記錄。</p>')
}
async function copyRole(){
 const r=ED.roles[role];const t=['MGCooling 每日戰情　'+today+' '+hm(t0)+'（台北）','【'+roles[role][0]+'】'+r.headline,r.summary,'',...r.actions.map((s,i)=>(i+1)+'. '+s),'','公開資料分析，非公司正式聲明。'].join('\n');
 try{await navigator.clipboard.writeText(t);toast('已複製目前角色摘要與優先行動')}catch{show('選取後複製摘要','<textarea readonly rows="12">'+esc(t)+'</textarea>');$('#modal textarea').select()}
}
function routeClick(e){
 let el=e.target.closest('button');if(!el)return;let a=el.dataset;
 if(a.page){go(a.page);$('#nav [aria-current]').focus({preventScroll:true});return}
 if(a.role){role=a.role;topic='all';query='';limit=12;render();$('[data-role="'+role+'"]').focus({preventScroll:true});return}
 if(a.insight!=null){show('關鍵情報',insightDetail(Number(a.insight)));return}
 if(a.save)return toggleSave(a.save);
 if(a.days){days=Number(a.days);$('#trend').innerHTML=trend();$('[data-days="'+days+'"]').focus({preventScroll:true});return}
 if(a.day)return go('archive',{day:a.day});
 if(a.topic){topic=a.topic;if(topic!=='all'&&!E.roles[role].includes(topic))role='all';query='';limit=12;render();$('[data-topic="'+topic+'"]').focus({preventScroll:true});return}
 if(a.catnote)return show(cats[a.catnote],aiNote(ED.categories[a.catnote]));
 if(a.expand){const key=a.expand;const was=expanded.has(key);was?expanded.delete(key):expanded.add(key);archiveList();$('#group-'+key).scrollIntoView({block:'start'});return}
 if(a.watch){role='all';return go('radar',{q:a.watch})}
 switch(a.do){
 case 'roleRefs':show(roles[role][0]+' · 引用來源','<p class="muted">ChatGPT 分析於 '+ymd(ED.analyzed_at)+' '+hm(ED.analyzed_at)+'　／　收錄於 '+today+' '+hm(t0)+'（台北）</p>'+citations(ED.roles[role].sources));break;
 case 'allInsights':show('關鍵情報 · '+roles[role][0],ED.insights.map((x,i)=>ED.roles[role].insight_titles.includes(x.title)?insightDetail(i):'').join(''));break;
 case 'close':modal.close();break;
 case 'watch':show('企業追蹤',note('watchlist')+'<p class="muted">以下為公開研究對象，並未確認與元鈦有客戶關係。</p>'+Object.entries(watchlists).map(([k,v])=>'<h4>'+esc(k)+'</h4><div class="topics">'+v.map(n=>'<button data-watch="'+esc(n)+'">'+esc(n)+'</button>').join('')+'</div>').join(''));break;
 case 'more':limit+=12;radarList();break;
 case 'reset':go('archive');break;
 case 'search':searchView();break;
 case 'fullSearch':go('archive',{q:$('#globalQuery').value});break;
 case 'saved':savedView();break;
 case 'copy':copyRole();break;
 }
}
document.addEventListener('click',routeClick);
document.addEventListener('input',e=>{const i=e.target;if(i.id==='query'){query=i.value;expanded.clear();limit=12;updateResults()}if(i.id==='globalQuery')quick()});
document.addEventListener('change',e=>{
 let k=e.target;
 if(k.matches('.tick')){const key=role+k.dataset.index;k.checked?tasks.add(key):tasks.delete(key);persist();taskCount();return}
 if(!['period','cat','tag','order'].includes(k.id))return;
 if(k.id==='period')period=k.value;if(k.id==='cat')cat=k.value;if(k.id==='tag')tag=k.value;if(k.id==='order')ordering=k.value;
 limit=12;expanded.clear();updateResults()
});
document.addEventListener('keydown',e=>{
 if(e.key==='/'&&!modal.open&&!e.ctrlKey&&!e.metaKey&&!e.target.closest('input,textarea,select')){e.preventDefault();searchView()}
 if(e.key==='Enter'&&e.target.id==='globalQuery'&&!e.isComposing){e.preventDefault();go('archive',{q:e.target.value})}
});
document.querySelector('.skip').addEventListener('click',e=>{e.preventDefault();$('#report-layout').focus()});
window.addEventListener('popstate',e=>{
 if(modal.open)modal.close();
 const v=e.state;
 page=Object.hasOwn(pages,location.hash.slice(1))?location.hash.slice(1):'home';
 if(v&&v.page===page){({role,days,topic,query,period,cat,tag,limit,ordering}=v);expanded=new Set(v.expanded)}
 render();window.scrollTo(0,v?.pos||0)
});

if ('scrollRestoration' in history)history.scrollRestoration='manual';
const previousPage = {
  'decision':'home', 'role-navigation':'home','spot':'company','source-directory':'company',
  'news-radar':'radar','topic-centers':'radar','topic-feed':'radar','company-watch':'radar',
  'cdu-benchmark':'compare','raw-archive':'archive'
};
const route = location.hash.slice(1);
if (Object.hasOwn(pages,route)) page=route;
else if (Object.hasOwn(previousPage, route)) page=previousPage[route];
else if (/^(cat|h|q|tag)=/.test(route)) {
  const fields=new URLSearchParams(route);
  page='archive';
  if (Object.hasOwn(cats,fields.get('cat'))) cat=fields.get('cat');
  if (D.tags.some(t=>t.name===fields.get('tag'))) tag=fields.get('tag');
  if (['24','72','168','720'].includes(fields.get('h'))) period='h'+fields.get('h');
  query=fields.get('q') || '';
}
document.title='MGCooling 液冷戰情室 ｜ '+today.replaceAll('-','.');
document.getElementById('edition').textContent='V3.0.2　·　'+today.replaceAll('-','.')+' '+hm(t0)+' 更新（台北時間）';
if (Date.now()-t0>30*3600e3) {
  const warning=document.getElementById('stale');
  warning.hidden=false;
  warning.textContent='資料已超過 30 小時未更新，最後收錄於 '+today+' '+hm(t0)+'（台北）。';
}
render();
}

Promise.all([readFeed('data/news.json'), readFeed('config.json').catch(()=>null)])
  .then(([data, config])=>startDashboard(data, config))
  .catch(()=>{
    const app=document.getElementById('app');
    app.innerHTML='<section class="card loading" role="alert"><h1>暫時無法載入最新戰情</h1><p>請稍後重試，或查看上次發布的正式資料。</p><a class="util" href="./">重新載入</a>　<a href="data/news.json" target="_blank" rel="noopener noreferrer">正式資料</a></section>';
  });
