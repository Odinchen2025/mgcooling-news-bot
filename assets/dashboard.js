/* MGCooling V3.0.11. The public dashboard reads only the reviewed production feed. */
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
 pauseWire:'M8 5v14M16 5v14',playWire:'M6 4l13 8-13 8Z',
 sun:'M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
 moon:'M20 15A9.3 9.3 0 0 1 9 3a9.2 9.2 0 1 0 11 12Z',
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
function show(title,html){clearPreview();$('#modalTitle').textContent=title;body.innerHTML=html;if(!modal.open)modal.showModal();body.scrollTop=0}
modal.addEventListener('click',e=>{if(e.target!==modal)return;let r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()});
modal.addEventListener('close',()=>body.replaceChildren());
function themeLabel(){
 const light=document.documentElement.dataset.theme==='light';
 const control=$('#theme');
 control.setAttribute('aria-label',light?'切換深色模式':'切換淺色模式');
 control.title=control.getAttribute('aria-label');
 control.innerHTML=ico(light?'moon':'sun',20)+'<span>'+(light?'深色模式':'淺色模式')+'</span>';
}

try{if(localStorage.getItem('mgc-theme')==='light')document.documentElement.dataset.theme='light'}catch{}
function nav(){
 themeLabel();
 $('#nav').innerHTML=Object.entries(pages).map(([id,label])=>'<button data-page="'+id+'" '+(page===id?'aria-current="page"':'')+'>'+ico(({home:'home',radar:'radar',compare:'compare',archive:'db',company:'company'})[id],17)+label+'</button>').join('');
 $('#openSearch').innerHTML=ico('find')+'<span>搜尋情報</span><kbd>/</kbd>';
 $('#saved').innerHTML=ico('mark',20)+'<span>我的收藏</span>'+(bookmarks.size?'<b>'+bookmarks.size+'</b>':'');
 $('.modalHead button').innerHTML=ico('close',22)
}
const order=Object.keys(roles);
const indexOfRole=k=>order.indexOf(k);
const easeOut='cubic-bezier(.18,.76,.22,1)';
const slides=new Set();
let plateMove,inkMove;
const moving=()=>!paused&&!reducedMotion?.matches&&typeof Element.prototype.animate==='function';
function tabsMarkup(){
 const ink=order.map(k=>'<span class="roleInk">'+ico(roles[k][1],21)+'<span>'+esc(roles[k][0])+'</span></span>').join('');
 return '<div class="role" role="tablist" aria-label="戰情視角"><span class="rolePlate" aria-hidden="true"><span class="plateText">'+ink+'</span></span>'+order.map(k=>{
   const [name,icon]=roles[k];
   return '<button type="button" role="tab" id="tab-'+k+'" aria-controls="panel-'+k+'" aria-pressed="'+(k===role)+'" aria-selected="'+(k===role)+'" tabindex="'+(k===role?0:-1)+'" data-role="'+k+'">'+ico(icon,21)+'<span>'+esc(name)+'</span></button>';
 }).join('')+'</div>';
}
function movePlate(key,animate){
 const tabs=$('.role'),plate=$('.rolePlate'),tab=$('#tab-'+key);
 if(!tabs||!plate||!tab)return;
 const from=plate.getBoundingClientRect(),prev=getComputedStyle(plate).backgroundColor;
 const target=tab.getBoundingClientRect(),box=tabs.getBoundingClientRect();
 const overlay=plate.firstElementChild;
 const pad=tabs.querySelector('button').getBoundingClientRect().left;
 const last=tabs.lastElementChild.getBoundingClientRect().right;
 const fromInk='translateX('+(pad-from.left)+'px)';
 const toInk='translateX('+(pad-target.left)+'px)';
 plateMove?.cancel();inkMove?.cancel();
 overlay.style.width=(last-pad)+'px';
 overlay.style.transform=toInk;
 tabs.dataset.active=key;
 root.dataset.view=key;
 plate.style.width=target.width+'px';
 plate.style.transform='translateX('+(target.left-box.left-tabs.clientLeft)+'px)';
 if(!animate||!moving()||!from.width)return;
 const slideOptions={duration:315,easing:'cubic-bezier(.23,.8,.24,1)'};
 inkMove=overlay.animate([{transform:fromInk},{transform:toInk}],slideOptions);
 plateMove=plate.animate([
  {transform:'translateX('+(from.left-box.left-tabs.clientLeft)+'px)',width:from.width+'px',backgroundColor:prev},
  {transform:plate.style.transform,width:plate.style.width,backgroundColor:getComputedStyle(plate).backgroundColor}
 ],slideOptions);
}
function finishSlides(){
 for(const a of slides)a.cancel();
 slides.clear();
 for(const n of root.querySelectorAll('[data-old-view]'))n.remove();
 root.removeAttribute('data-crossing');
}
function animatePart(el,frames,options,after){
 const a=el.animate(frames,options);
 slides.add(a);
 a.onfinish=()=>{
    if(!slides.delete(a))return;
    after?.();
    a.cancel();
    if(!slides.size)root.removeAttribute('data-crossing');
 };
}
function briefMarkup(k){
 const r=ED.roles[k];
 return '<h2>'+headlineText(r.headline)+'</h2><p>'+esc(r.summary)+'</p>';
}
// Reserve only the tallest copy for the current width so the image and plot stay fixed.
function measureCopy(){
 const live=$('.leadCopy');
 if(!live||!live.clientWidth)return;
 const probe=document.createElement('div');
 probe.inert=true;probe.setAttribute('aria-hidden','true');
 probe.className='probeCopy';
 probe.style.width=live.clientWidth+'px';
 probe.innerHTML=order.map(k=>'<div>'+briefMarkup(k)+'</div>').join('');
 live.parentElement.append(probe);
 const height=Math.ceil(Math.max(...[...probe.children].map(c=>c.getBoundingClientRect().height)));
 probe.remove();
 live.style.minHeight=height+'px';
}
function activateTab(k,focus=true,offset=0){
 if(!order.includes(k))return;
 const btn=$('#tab-'+k);
 if(!btn||page!=="home")return;
 if(focus)btn.focus({preventScroll:true});
 clearPreview();
 if(k===role)return;
 stopScrollMotion();
 const interrupted=slides.size>0;
 const dir=indexOfRole(k)>indexOfRole(role)?1:-1;
 finishSlides();
 const board=$('.board'),old=role;
 const motion=moving();
 const panels=['.leadCopy','.rows','.steps'];
 const parts=panels.map(s=>board.querySelector(s));
 const before=parts.map(n=>n.getBoundingClientRect());
 const oldNodes=motion&&!interrupted?parts.map(n=>n.cloneNode(true)):[];
 const prevHeader=$('.leadText').offsetHeight;
 role=k;
 const template=document.createElement('template');
 template.innerHTML=home();
 const pick=s=>template.content.querySelector(s);
 const blank=$('#panel-'+role);
 blank.id='panel-'+old;
 blank.setAttribute('aria-labelledby','tab-'+old);
 board.id='panel-'+role;
 board.setAttribute('aria-labelledby','tab-'+role);
 movePlate(k,true);
 for(const t of $$('.role button')){
    const on=t.dataset.role===role;
    t.setAttribute('aria-pressed',String(on));t.setAttribute('aria-selected',String(on));t.tabIndex=on?0:-1;
 }
 for(const s of ['.leadCopy','.roleLabel','.leadfoot','.rows','.steps','.insight .count']){
    board.querySelector(s).replaceChildren(...pick(s).childNodes);
 }
 $('.latest .newsRows').replaceChildren(...pick('.latest .newsRows').childNodes);
 taskCount();
 wireSizer?.disconnect();wireVisibility?.disconnect();
 $('.wire').replaceWith(pick('.wire'));
 mountWire(false);
 if(!motion)return;
 root.dataset.crossing=dir===1?'next':'prev';
 const duration=310,travel=innerWidth<741?65:116;
 const stagger=dir>0?[0,27,52]:[0,52,27];
 const after=parts.map(n=>n.getBoundingClientRect());
 for(let i=0;i<parts.length;i++){
    const el=parts[i],ghost=oldNodes[i],d=stagger[i],dist=Math.min(travel,after[i].width*.26);
    if(ghost){
    const container=el.parentElement;
    const rect=container.getBoundingClientRect();
    ghost.setAttribute('data-old-view','');ghost.inert=true;ghost.setAttribute('aria-hidden','true');
    for(const node of [ghost,...ghost.querySelectorAll('*')]){
       for(const attr of [...node.attributes])if(attr.name==='id'||attr.name.startsWith('data-')&&attr.name!=='data-old-view')node.removeAttribute(attr.name);
    }
    Object.assign(ghost.style,{position:'absolute',top:before[i].top-rect.top-container.clientTop+'px',left:before[i].left-rect.left-container.clientLeft+'px',width:before[i].width+'px',height:before[i].height+'px',margin:'0',pointerEvents:'none'});
    container.append(ghost);
    animatePart(ghost,[{opacity:1,transform:'translateX('+(i===0?offset:0)+'px)'},{opacity:0,transform:'translateX('+(-dir*dist*.61)+'px)'}],{duration:112,delay:d,easing:'cubic-bezier(.45,0,.8,.6)',fill:'both'},()=>ghost.remove());
    }
    animatePart(el,[{opacity:0,transform:'translateX('+(dir*dist*(interrupted ? .58 : 1))+'px)'},{opacity:1,transform:'translateX(0px)'}],{delay:interrupted?0:112+d,duration,easing:easeOut,fill:'both'});
    if(i>0&&Math.abs(before[i].height-after[i].height)>1){
      animatePart(el,[{height:before[i].height+'px'},{height:after[i].height+'px'}],{duration:365,easing:easeOut});
    }
 }
 const foot=$('.leadfoot');
 animatePart(foot,[{opacity:.3,transform:'translate('+dir*18+'px,'+(prevHeader-$('.leadText').offsetHeight)+'px)'},{opacity:1,transform:'none'}],{duration:330,easing:easeOut});
 animatePart($('.wireView'),[{opacity:.2},{opacity:1}],{duration:310,easing:easeOut});
}
let panelSizer;
function unmountHome(){
 distribution?.close();distribution=null;
 clearPreview();finishSlides();
 plateMove?.cancel();inkMove?.cancel();
 wireSizer?.disconnect();wireVisibility?.disconnect();panelSizer?.disconnect();
 wireSizer=wireVisibility=panelSizer=plateMove=inkMove=null;
 delete root.dataset.view;
}
function initRolePanel(){
 const board=$('.board');
 board.id='panel-'+role;board.setAttribute('role','tabpanel');board.setAttribute('aria-labelledby','tab-'+role);
 root.dataset.view=role;
 for(const k of order.filter(x=>x!==role)){
    const panel=document.createElement('div');
    panel.id='panel-'+k;panel.hidden=true;panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby','tab-'+k);
    root.append(panel);
 }
 const tabs=$('.role');
 tabs.addEventListener('keydown',e=>{
    const current=e.target.closest('[role="tab"]')?.dataset.role;
    if(!current||e.ctrlKey||e.metaKey||e.altKey)return;
    const i=indexOfRole(current),n=order.length;
    const idx={ArrowRight:(i+1)%n,ArrowLeft:(i+n-1)%n,Home:0,End:n-1}[e.key];
    if(idx==null)return;
    e.preventDefault();activateTab(order[idx]);
 });
 const refresh=()=>{
   if(!board.isConnected)return;
   finishSlides();movePlate(role,false);measureCopy();
 };
 refresh();
 if(window.ResizeObserver){
   const widths=new WeakMap();
   panelSizer=new ResizeObserver(entries=>{
     let resized=false;
     for(const e of entries){
       if(widths.get(e.target)!==e.contentRect.width)resized=true;
       widths.set(e.target,e.contentRect.width);
     }
     if(resized)refresh();
   });
   panelSizer.observe(tabs);panelSizer.observe($('.leadCopy'));
 }
 document.fonts?.ready.then(refresh);
 initSwipe();
}
// A swipe starts only on non-interactive copy. Let the browser own vertical pan and zoom.
function initSwipe(){
 const copy=$('.leadCopy');
 let drag=null,restore;
 function release(e,commit){
   if(!drag||e.pointerId!==drag.id)return;
   const state=drag;
   drag=null;
   const delta=e.clientX-state.x,vertical=e.clientY-state.y;
   const next=indexOfRole(role)+(delta<0?1:-1);
   const ok=commit&&state.locked&&Math.abs(delta)>Math.max(44,Math.min(86,copy.clientWidth*.15))&&Math.abs(delta)>Math.abs(vertical)*1.65&&order[next];
   copy.style.transform='';
   if(ok){
     activateTab(order[next],false,state.offset);
     if(document.activeElement?.matches('.role button'))$('#tab-'+role).focus({preventScroll:true});
   }else if(state.offset&&moving()){
     restore=copy.animate([{transform:'translateX('+state.offset+'px)'},{transform:'none'}],{duration:170,easing:easeOut});
   }
 }
 copy.addEventListener('pointerdown',e=>{
   if(e.pointerType!=='touch'||!e.isPrimary||e.target.closest('a,button,input'))return;
   restore?.cancel();finishSlides();
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,offset:0,locked:false};
 });
 copy.addEventListener('pointermove',e=>{
   if(!drag||drag.id!==e.pointerId)return;
   const x=e.clientX-drag.x,y=e.clientY-drag.y;
   if(!drag.locked){
      if(Math.max(Math.abs(x),Math.abs(y))<9)return;
      if(Math.abs(x)<Math.abs(y)*1.65){drag=null;return}
      drag.locked=true;
      copy.setPointerCapture(e.pointerId);
   }
   if(moving()){
      const hasNext=order[indexOfRole(role)+(x<0?1:-1)];
      drag.offset=Math.sign(x)*Math.min(35,Math.abs(x)*(hasNext ? .36 : .1));
      copy.style.transform='translateX('+drag.offset+'px)';
   }
 });
 copy.addEventListener('pointerup',e=>release(e,true));
 copy.addEventListener('pointercancel',e=>release(e,false));
 copy.addEventListener('lostpointercapture',e=>{if(e.target===copy)release(e,false)});
}
function roleBox(){if(page==="home")return tabsMarkup();return '<div role="group" class="role" aria-label="角色視角">'+Object.entries(roles).map(([k,[n,ic]])=>'<button aria-pressed="'+(k===role)+'" data-role="'+k+'">'+ico(ic,16)+n+'</button>').join('')+'</div>'}
function titleMain(title,sub='',switcher=false){return '<div class="title"><div class="hd"><h1>'+title+'</h1><span>'+sub+'</span></div>'+(switcher?roleBox():'')+'</div>'}
function companyTicker(){
 const news=D.official_news[0];
 if(!news)return '<button class="ticker" data-page="company"><span>'+ico('meg',16)+'元鈦動態</span><b>查看元鈦公司資訊與公開認證</b>'+ico('right',14)+'</button>';
 return '<button class="ticker" data-page="company"><span>'+ico('meg',16)+'元鈦動態</span><time>'+ymd(news.published).replaceAll('-','.')+'</time><b>'+esc(news.title)+'</b><em>全部動態 '+ico('right',14)+'</em></button>'
}
function headlineText(headline) {
 const text=headline.replace(/。$/,'');
 const separator=text.includes('，')?'，':'、';
 const clauses=text.split(separator);
 if(clauses.length===2) clauses[0]+=separator;
 const wide=s=>Array.from(s).reduce((n,ch)=>n+(ch.charCodeAt(0)<128 ? 0.55 : 1),0);
 if (clauses.length===2 && clauses.every(s=>wide(s)>=5 && wide(s)<=15.5)) {
  return clauses.map(s=>'<span class="clause">'+esc(s)+'</span>').join('');
 }
 return text.split('，').map(esc).join('，<wbr>');
}

function insightHeading(title){
 const clauses=title.split('，');
 if(clauses.length!==2 || clauses.some(s=>s.length<5 || s.length>19))return esc(title);
 return '<span>'+esc(clauses[0])+'，</span><span>'+esc(clauses[1])+'</span>';
}
function briefTime(){
 const analyzed=Date.parse(ED.analyzed_at);
 const date=today.replaceAll('-','.')+' '+dayName;
 const ai=Number.isFinite(analyzed)?'<span class="reviewClock">AI 分析 '+(ymd(analyzed)===today?'':md(analyzed)+' ')+hm(analyzed)+'</span>':'';
 return '<span class="dateLabel">'+ico('cal',16)+date+'</span><span class="timestamp">資料收錄 '+hm(t0)+'</span>'+ai+'<span class="timeZone">台北時間</span>';
}
// Keep the moving headlines secondary to the stationary, fully readable list.
const reducedMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
let paused=!!reducedMotion?.matches;
let wireSizer,wireVisibility;
let stopScrollMotion=()=>{};
function setMotion(hold){
 paused=hold;
 distribution?.measure();
 if(hold)stopScrollMotion();
 if(hold){finishSlides();plateMove?.cancel();inkMove?.cancel()}
 if(hold) $('.board[data-spread]')?.removeAttribute('data-spread');
 document.documentElement.dataset.motion=hold?'paused':'running';
 const btn=$('.wireControl');
 if(!btn)return;
 btn.title=hold?'播放跑馬燈與動態':'暫停跑馬燈與動態';
 btn.setAttribute('aria-label',btn.title);
 btn.innerHTML=ico(hold?'playWire':'pauseWire',17);
}
reducedMotion?.addEventListener?.('change',e=>{if(e.matches)setMotion(true)});
document.addEventListener('visibilitychange',()=>{
 document.documentElement.toggleAttribute('data-background',document.hidden)
});
// Scrub the two edges of the reading area. No waiting/hidden state, scroll
// interception or once-only entrance: reversing a gesture retraces the path.
function mountScrollMotion(){
 if(!window.matchMedia || !window.IntersectionObserver || !window.MutationObserver)return;
 const phone=matchMedia('(max-width:870px)');
 const main=$('#report-layout'), bar=$('#top'), dock=$('#nav');
 const panels='.board > section, .latest, .mgp-card, .catBlock, .sourcePanel, #app > .ainote';
 const lines='.insrow, .stepRow, .newsRow, .official, #hvdc-body > article, .hv-check';
 const select=panels+', '+lines+', .trend .plot';
 const near=new Set(), watched=new Map(), active=new Set();
 const observer=new IntersectionObserver(entries=>{
   for(const e of entries){
     if(e.isIntersecting&&watched.has(e.target))near.add(e.target);
     else near.delete(e.target);
   }
 },{rootMargin:'240px 0px'});
 function collect(){
   for(const el of watched.keys())if(!main.contains(el)){
     observer.unobserve(el);near.delete(el);watched.delete(el);clear(el);
   }
   if(!phone.matches)return;
   for(const el of main.querySelectorAll(select)){
     if(watched.has(el)||el.closest('[data-old-view]'))continue;
     const kind=el.matches(panels)?'card':el.matches('.plot')?'plot':'line';
     watched.set(el,{kind,side:el.matches(':nth-child(even)')?1:-1});
     observer.observe(el);
   }
 }
 function clear(el){
   if(!active.delete(el))return;
   el.removeAttribute('data-flow');
   for(const key of ['pose','alpha','ray','edge','glow','draw'])el.style.removeProperty('--flow-'+key);
 }
 let frame=0, lastY=scrollY, lastMove=0, strength=0;
 function reset(){
   cancelAnimationFrame(frame);frame=0;strength=0;lastY=scrollY;
   for(const el of active)clear(el);
   bar.style.removeProperty('--flow-progress');
   bar.style.removeProperty('--flow-intensity');
 }
 stopScrollMotion=reset;
 const clamp=x=>Math.max(0,Math.min(1,x));
 const smooth=x=>x*x*(3-2*x);
 // Offset geometry stays constant while a card and its children are moving.
 function pageY(el){
   let y=el.offsetTop;
   while((el=el.offsetParent))y+=el.offsetTop+el.clientTop;
   return y;
 }
 function paint(){
   frame=0;
   if(paused||reducedMotion?.matches||!phone.matches||modal.open||document.hidden||root.hasAttribute('data-crossing'))return reset();
   const now=performance.now(), delta=Math.abs(scrollY-lastY);
   const remaining=1-smooth(clamp((now-lastMove-105)/365));
   lastY=scrollY;
   if(delta){
     strength=Math.min(1,strength*remaining+delta/76);
     lastMove=now;
   }
   const weight=smooth(strength*(delta?1:remaining));
   if(!weight)return reset();
   const top=lastY+bar.getBoundingClientRect().bottom;
   const bottom=lastY+Math.min(innerHeight,dock.getBoundingClientRect().top);
   const span=bottom-top, range=document.documentElement.scrollHeight-innerHeight;
   const poses=new Map(), focus=document.activeElement;
   const keyFocus=focus?.matches(':focus-visible');
   for(const el of near){
     const h=el.offsetHeight;
     if(!h||!el.isConnected||h>span*1.22||(keyFocus&&el.contains(focus)))continue;
     const y=pageY(el), above=y+h-top, below=bottom-y;
     const into=Math.min(above,below);
     if(into<0)continue;
     const {kind,side}=watched.get(el);
     const edge=below<above?1:-1;
     const band=Math.min(span*.36,kind==='card'?248:185);
     const depth=clamp(1-into/band);
     if(depth>0)poses.set(el,{kind,edge,side:side*edge,depth});
   }
   // Write only after the geometry pass. The middle and all idle content
   // retain their native hit targets and the browser's original typography.
   for(const el of active)if(!poses.has(el))clear(el);
   for(const [el,{kind,edge,side,depth}] of poses){
     const z=smooth(depth)*weight, s=el.style;
     if(!active.has(el)){active.add(el);el.dataset.flow=kind}
     if(kind==='plot'){
       s.setProperty('--flow-draw',(edge>0?100-100*z:100*z)+'%');
       s.setProperty('--flow-glow',Math.sin(depth*Math.PI)*weight);
       continue;
     }
     const card=kind==='card';
     const x=side*z*(card?30:45), y=edge*z*(card?20:10);
     const tilt=card?'rotateX('+(-edge*z*10)+'deg) rotateY('+(-side*z*9)+'deg) ':'';
     s.setProperty('--flow-pose','perspective(850px) translate3d('+x+'px,'+y+'px,0) '+tilt+
       'rotateZ('+(side*z*(card?2.7:1.3))+'deg) scale('+(1-z*(card ? .085 : .04))+')');
     s.setProperty('--flow-alpha',1-z*(card ? .78 : .82));
     if(card){
       s.setProperty('--flow-glow',Math.sin(Math.pow(depth,.7)*Math.PI)*weight);
       s.setProperty('--flow-edge',edge>0?'0%':'100%');
       s.setProperty('--flow-ray',(50+side*(depth-.5)*132)+'%');
     }
   }
   bar.style.setProperty('--flow-progress',(100*clamp(lastY/Math.max(1,range))-100)+'%');
   bar.style.setProperty('--flow-intensity',weight);
   frame=requestAnimationFrame(paint);
 }
 const changes=new MutationObserver(records=>{
   if(records.some(r=>[...r.addedNodes,...r.removedNodes].some(n=>
     n.nodeType===1&&(n.matches(select)||n.querySelector(select)))))collect();
 });
 function configure(){
   reset();changes.disconnect();observer.disconnect();watched.clear();near.clear();
   if(!phone.matches)return;
   collect();changes.observe(main,{childList:true,subtree:true});
 }
 addEventListener('scroll',()=>{
   if(!frame&&phone.matches&&!paused&&!reducedMotion?.matches)frame=requestAnimationFrame(paint);
 },{passive:true});
 phone.addEventListener?.('change',configure);
 addEventListener('pagehide',reset);
 addEventListener('beforeprint',reset);
 document.addEventListener('visibilitychange',reset);
 main.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible'))reset()});
 configure();
}
function wireBar(rows){
 if(!rows.length)return '';
 const lines=rows.map(x=>'<span class="wireItem" data-story="'+x.i+'"><b class="wireDept '+x.role+'">'+
  ({sales:'業務',ceo:'經營',engineering:'工程'}[x.role]||'綜合')+'</b>'+esc(x.title)+'</span>').join('');
 return '<div class="wire" role="group" aria-label="本批焦點">'+
 '<button class="wireName" data-do="wireList" title="展開本批焦點" aria-label="展開本批焦點"><i aria-hidden="true"><s></s><s></s><s></s><s></s><s></s></i>本批焦點</button>'+
 '<button class="wireView" data-do="wireRead" aria-label="查看此角色的完整焦點和查證來源"><span class="wireTrack" aria-hidden="true"><span class="wireCycle">'+lines+'</span></span></button>'+
 '<button type="button" class="wireControl" data-do="wireToggle" aria-label="暫停跑馬燈與動態"></button></div>';
}
function mountWire(first=true){
 if(first)mountPanels();
 setMotion(paused);
 const view=$('.wireView');
 if(!view)return;
 const track=view.firstElementChild, cycle=track.firstElementChild;
 // Complete copies provide gapless wrap even on wide screens or with short titles.
 const fit=()=>{
   const width=cycle.getBoundingClientRect().width, lane=view.clientWidth;
   if(!(width>0&&lane>0))return;
   const copies=Math.min(30,Math.ceil(lane/width)+1);
   while(track.childElementCount<copies)track.append(cycle.cloneNode(true));
   while(track.childElementCount>copies)track.lastElementChild.remove();
   track.style.setProperty('--travel',-width+'px');
   track.style.setProperty('--cycle',width/(lane<500?30:42)+'s');
 };
 if(window.ResizeObserver){
   wireSizer=new ResizeObserver(fit);
   wireSizer.observe(view);wireSizer.observe(cycle)
 }else fit();
 if(window.IntersectionObserver){
   wireVisibility=new IntersectionObserver(entries=>{
     for(const entry of entries)entry.target.toggleAttribute('data-away',!entry.isIntersecting);
   });
   wireVisibility.observe(view.closest('.lead'));
 }
}
function coolingMark(){
 return '<button class="loopInfo" type="button" data-do="circuit" aria-label="查看 CDU 二次側循環圖例"><svg class="coolMark" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none">'+
  '<g stroke-linejoin="round" stroke-linecap="round" stroke-width="1.9">'+
  '<path stroke="#ff958a" d="M3.4 9a9.1 9.1 0 0 1 16.95-.72M20.6 4.2l-.12 4.52-4.3-1.19"/>'+
  '<path stroke="#66ceff" d="M20.6 15a9.1 9.1 0 0 1-16.95.72M3.4 19.8l.12-4.52 4.3 1.19"/></g>'+
  '<path fill="#bcefff" d="M12 7.35C11.15 8.8 8.92 11.48 8.92 13.1a3.08 3.08 0 1 0 6.16 0C15.08 11.48 12.85 8.8 12 7.35Z"/></svg></button>';
}
function flowKey(){
 return '<div class="flowKey"><div><b>供液</b>CDU <span>→</span> 冷板</div><div><b>回液</b>冷板 <span>→</span> CDU</div></div>';
}
// Suggestions remain separate from the reviewed report and add no completion records.
function stepGuide(i){
 const action=ED.roles[role].actions[i]||'';
 const hints=[
  [/同源|首次收錄|轉載/,'整理事件時間線','分欄記錄發生日、首發日與收錄日。','以原始公告合併轉載，保留來源連結。'],
  [/驗收負責|責任界面|權責/,'釐清驗收分工','逐項列出系統邊界、量測位置與判定依據。','核對每個界面的執行人、簽核人和待確認事項。'],
  [/對外簡報|原始證據|對外主張/,'核對對外說法','逐條比對原廠資料、適用機型和發表日期。','將測試、訂單和出貨分開標示，移除無法追溯的數字。'],
  [/保固|聯合投標/,'比較保固責任','分列單機與整站的設備範圍、維護期間和除外條款。','用相同服務年限試算備品、交通與人力成本。'],
  [/服務人力|跨區支援/,'估算服務負荷','依站點列交期、進場週數及所需工種。','標記同時進場的尖峰週次，列出缺口和跨區支援費用。'],
  [/新增資源|決策條件/,'確認資源投入時點','確認客戶計畫、採購範圍與預定決策日。','列出尚缺的書面依據和下次檢視日期。'],
  [/標包|採購人/,'拆分採購範圍','按標包記錄設備、發包方及採購窗口。','逐項確認由誰負責整合測試、簽收與保固。'],
  [/選型|進水溫度/,'備齊選型條件','確認一次側進水溫度範圍、可用流量及二次側末端壓差。','核對冷卻液和滿載工況，列出尚缺的選型資料。'],
  [/通路|出口目的地/,'追蹤通路進度','分開記錄生產地、出貨目的地與最終案場。','核對案名和首批交付窗口，未確認的需求另列追蹤。'],
  [/失去一泵|停泵|備援切換/,'比對切換前後的壓差','固定液種、熱載與量測位置，記下切換前穩態值。','對齊泵浦狀態和壓差時間軸，標出最低值與恢復時間。'],
  [/接液件|浸泡|硬度/,'建立材料對照紀錄','配對試片批號與未浸泡對照組，註明液種、溫度和時數。','並列試驗前後硬度、尺寸與變化量，依適用圖面判讀。'],
  [/漏液|閥位|BMS/,'核對告警和隔離時序','對齊偵測、控制器及 BMS 的時間戳記。','比對告警時間、實際閥位回授與鄰區流量變化。']
 ];
 const match=hints.find(h=>h[0].test(action));
 const [name,a,b]=match?match.slice(1):['追蹤行動進度','記下責任窗口、所需資料和預定完成日。','確認交付內容，保留佐證與尚待釐清的問題。'];
 return '<h3>'+esc(name)+'</h3><ol class="stepList"><li>'+esc(a)+'</li><li>'+esc(b)+'</li></ol><small class="muted">依行動文字提供的通用提示，請按實際條件確認。</small>';
}
function showStep(i){
 if(!ED.roles[role].actions[i])return;
 show('行動建議 · '+roles[role][0]+' '+(i+1),'<section class="stepSheet"><p>'+esc(ED.roles[role].actions[i])+'</p>'+stepGuide(i)+'</section>');
}
const fly=document.createElement('aside');
fly.id='previewFly';fly.hidden=true;
fly.setAttribute('role','region');fly.setAttribute('aria-label','快速預覽');
document.body.append(fly);
const pickSelector='.loopInfo,.role button,.ins[data-insight],.stepRow,.wireItem,.barCol,.todayNum,.latestNum,.board:not(.companyBoard)>.card,[data-do="roleRefs"]';
let activePeek=null,openWait,closeWait,pendingPeek=null,peekFocus=null;
const leadIn=(title,side='')=>'<div class="peekTop"><strong>'+esc(title)+'</strong><small>'+esc(side)+'</small></div>';
const peekLine=(s,k='')=>s?'<p>'+(k?'<b>'+esc(k)+'</b>':'')+esc(s)+'</p>':'';
const peekAction=(s,which='open',v='')=>'<button type="button" class="peekLink" data-peek="'+esc(which)+'" data-value="'+esc(v)+'">'+esc(s)+ico('right',15)+'</button>';
const peekRows=(entries,which)=>'<div class="peekRows">'+entries.map(([id,name])=>peekAction(name,which,id)).join('')+'</div>';
const peekNames=arr=>Array.from(new Set((arr||[]).map(s=>s.name.split(/[｜|]/)[0]))).slice(0,3).join('、');
function peekInsight(i){
 const x=ED.insights[i];
 if(!x)return '';
 const names=peekNames(x.sources);
 return leadIn(({sales:'業務',ceo:'經營',engineering:'工程'}[x.role]||'綜合')+'情報',x.sources.length+' 個來源')+
   peekLine(x.fact,'事實')+peekLine(x.action,'下一步')+'<div class="peekFoot"><small>'+esc(names)+'</small>'+peekAction('看完整情報','insight',i)+'</div>';
}
function previewCounts(key){
 const counts=new Map();
 for(const x of raw){
   if(key==='batch'?Date.parse(x.first_seen)!==t0:ymd(x.first_seen)!==key)continue;
   const name=cats[x.category];
   counts.set(name,(counts.get(name)||0)+1);
 }
 return [...counts].sort((a,b)=>b[1]-a[1]);
}
function previewContent(el){
 const a=el.dataset;
 if(a.do==='circuit')return leadIn('CDU 二次側循環','流向示意')+flowKey();
 if(a.insight!=null||a.story!=null)return peekInsight(Number(a.insight??a.story));
 if(a.stepRow!=null){
   const i=Number(a.stepRow);
   return leadIn('執行建議 · '+roles[role][0],(tasks.has(role+i)?'已完成':'待辦')+'　0'+(i+1))+
    stepGuide(i)+peekAction('查看行動','step',i);
 }
 if(a.day||el.id==='trend'){
   const key=a.day||today, groups=previewCounts(key),n=groups.reduce((s,x)=>s+x[1],0);
   return leadIn(key==='batch'?'本批新增':key.slice(5).replace('-','/')+' 首次收錄',total(n)+' 則')+
    (n?'<div class="peekBars">'+groups.slice(0,4).map(([c,num])=>'<div><span>'+esc(c)+'</span><i><s style="width:'+num/groups[0][1]*100+'%"></s></i><b>'+total(num)+'</b></div>').join('')+'</div>':peekLine('當日沒有首次收錄的新聞。'))+
    peekAction('查看收錄明細',a.day?'open':'day',key);
 }
 if(a.role){
   const r=ED.roles[a.role];
   return leadIn(roles[a.role][0]+'視角',r.insight_titles.length+' 則情報')+'<h3>'+esc(r.headline)+'</h3>'+peekLine(r.actions[0],'優先行動')+peekAction('查看'+roles[a.role][0]+'摘要');
 }
 if(a.do==='roleRefs')return leadIn(roles[role][0]+' · 引用來源',ED.roles[role].sources.length+' 個')+'<ul>'+ED.roles[role].sources.slice(0,3).map(s=>'<li>'+esc(s.name)+'</li>').join('')+'</ul>'+peekAction('查看來源');
 if(el.matches('.insight')){
   return leadIn('情報快覽','查證重點')+peekRows(ED.insights.map((x,i)=>[i,x]).filter(([,x])=>ED.roles[role].insight_titles.includes(x.title)).map(([i,x])=>[i,x.fact.split('。')[0]]),'insight');
 }
 if(el.matches('.actions')){
   const todo=ED.roles[role].actions.map((s,i)=>[i,s]).filter(([i])=>!tasks.has(role+i));
   return leadIn('待辦清單',todo.length+' 項未完成')+(todo.length?peekRows(todo,'step'):peekLine('此角色的三項行動均已勾選。'));
 }
 return '';
}
function placePreview(el){
 const box=el.getBoundingClientRect(), w=fly.offsetWidth,h=fly.offsetHeight;
 const border=12, gap=7, clamp=(v,cap)=>Math.max(border,Math.min(v,cap-border));
 const side=el.matches('.loopInfo,.ins,.stepRow,.mgp-card,#nav button,[data-batch-cat],.newsTitle');
 const rect=el.matches('.board>.card')?(el.querySelector('.sectionHd')||el).getBoundingClientRect():box;
 const line=el.closest('.board>.card,.mgp-card')?.getBoundingClientRect()||rect;
 let x,y;
 if(side&&(line.right+w+gap<=innerWidth-border||line.left-w-gap>=border)){
    x=line.right+w+gap<=innerWidth-border?line.right+gap:line.left-w-gap;
    y=(rect.top+rect.bottom-h)/2;
 }else{
    x=(rect.left+rect.right-w)/2;
    const above=rect.top-gap,below=innerHeight-rect.bottom-gap;
    y=(below>=h+border||below>above)?rect.bottom+gap:above-h;
 }
 fly.style.left=Math.round(clamp(x,innerWidth-w))+'px';
 fly.style.top=Math.round(clamp(y,innerHeight-h))+'px';
}
function clearPreview(){
 clearTimeout(openWait);clearTimeout(closeWait);pendingPeek=null;
 activePeek?.removeAttribute('data-peeking');
 if(peekFocus?.getAttribute('aria-describedby')==='previewFly')peekFocus.removeAttribute('aria-describedby');
 activePeek=peekFocus=null;
 fly.hidden=true;fly.replaceChildren();
}
function queuePeek(el,keyboard=false){
 clearTimeout(closeWait);
 if(activePeek===el||fly.contains(el)){clearTimeout(openWait);pendingPeek=null;return}
 if(pendingPeek===el)return;
 clearTimeout(openWait);pendingPeek=null;
 if(!el||modal.open||innerWidth<741){clearPreview();return}
 pendingPeek=el;
 openWait=setTimeout(()=>{
   clearPreview();
   if(!el.isConnected||modal.open||(!keyboard&&!el.matches(':hover'))||(keyboard&&!el.contains(document.activeElement)))return;
   const content=previewContent(el);
   if(!content)return;
   activePeek=el;
   el.setAttribute('data-peeking','');
   if(keyboard){
     peekFocus=document.activeElement;
     if(!peekFocus.hasAttribute('aria-describedby'))peekFocus.setAttribute('aria-describedby','previewFly')
   }
   fly.innerHTML=content;fly.hidden=false;fly.scrollTop=0;placePreview(el);
 },keyboard?340:activePeek?300:260)
}
function dropSoon(){
 clearTimeout(openWait);pendingPeek=null;clearTimeout(closeWait);
 closeWait=setTimeout(()=>{if(!fly.matches(':hover')&&!fly.contains(document.activeElement))clearPreview()},220);
}
function peekTarget(el){
 if(page!=='home')return null;
 if(!el?.closest||el.closest('.save,.wireControl,.mgp-pick,.mgp-detail[open],.seg,.txtbtn:not([data-catnote]),#taskCount,dialog'))return null;
 return el.closest(pickSelector);
}
// Dismissing a keyboard or pointer preview must not reveal the item underneath it.
let lastMouse, dismissedAt;
document.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse')return;
 lastMouse={x:e.clientX,y:e.clientY};
 if(dismissedAt&&(e.clientX!==dismissedAt.x||e.clientY!==dismissedAt.y))dismissedAt=null;
},{passive:true});
modal.addEventListener('close',()=>{dismissedAt=lastMouse;clearPreview()});
document.addEventListener('pointerover',e=>{
 if(dismissedAt&&e.clientX===dismissedAt.x&&e.clientY===dismissedAt.y)return;
 if(e.pointerType!=='mouse'||!window.matchMedia?.('(hover:hover) and (pointer:fine)').matches)return;
 if(fly.contains(e.target)){clearTimeout(openWait);pendingPeek=null;clearTimeout(closeWait);return}
 const node=peekTarget(e.target);
 if(node)queuePeek(node);else dropSoon();
});
document.addEventListener('pointerout',e=>{
 if(e.pointerType!=='mouse')return;
 const next=e.relatedTarget;
 if(next&&(fly.contains(next)||activePeek?.contains(next)||pendingPeek?.contains(next)))return;
 if(activePeek||pendingPeek)dropSoon();
});
document.addEventListener('focusin',e=>{
 if(fly.contains(e.target)){clearTimeout(openWait);pendingPeek=null;clearTimeout(closeWait);return}
 if(e.target.matches(':focus-visible'))queuePeek(peekTarget(e.target),true);
});
document.addEventListener('focusout',e=>{
 if(e.relatedTarget&&fly.contains(e.relatedTarget))return;
 if(fly.contains(e.target)||activePeek?.contains(e.target)||pendingPeek?.contains(e.target))dropSoon()
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape')dismissedAt=lastMouse;
 if(e.key==='Escape'&&(activePeek||pendingPeek)){
    const back=fly.contains(document.activeElement)?peekFocus:null;
    if(back)back.focus({preventScroll:true});clearPreview();
 }else if(e.key==='ArrowDown'&&activePeek&&peekFocus===document.activeElement){
    const first=fly.querySelector('button');
    if(first){e.preventDefault();first.focus({preventScroll:true})}
 }
});
document.addEventListener('click',e=>{dismissedAt=lastMouse;if(!fly.contains(e.target))clearPreview()},true);
window.addEventListener('resize',clearPreview);
window.addEventListener('blur',clearPreview);
document.addEventListener('scroll',e=>{
 if(!fly.contains(e.target))clearPreview();
},true);
fly.addEventListener('click',e=>{
 const btn=e.target.closest('[data-peek]'),el=activePeek;
 if(!btn||!el)return;
 const {peek,value}=btn.dataset,context=peekFocus||el.closest('button')||el.querySelector('button');
 if(context?.isConnected)context.focus({preventScroll:true});
 clearPreview();
 if(peek==='insight')show('關鍵情報',insightDetail(Number(value)));
 else if(peek==='step')showStep(Number(value));
 else if(peek==='day')$('.todayNum').click();
 else el.click();
});
// Use a short dwell time to ignore pointer travel between cards. Never move a day,
// toggle or bookmark away from a pointer that landed directly on that control.
function mountPanels(){
 const grid=$('.board:not(.companyBoard)');
 if(!grid||!window.matchMedia)return;
 const fine=window.matchMedia('(hover:hover) and (pointer:fine) and (min-width:741px) and (prefers-reduced-motion:no-preference)');
 const parts=['insight','actions','trend'];
 let timer,waiting;
 const clear=()=>{clearTimeout(timer);waiting=null};
 const reset=()=>{clear();grid.removeAttribute('data-spread')};
 grid.addEventListener('pointerleave',reset);
 grid.addEventListener('pointercancel',reset);
 grid.addEventListener('pointerdown',clear);
 grid.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible'))reset()});
 grid.addEventListener('pointerover',e=>{
   if(e.pointerType!=='mouse'||paused||!fine.matches){reset();return}
   const card=e.target.closest('.card'), key=card&&parts.find(k=>card.classList.contains(k));
   if(!key){
     if(e.target===grid){clear();timer=setTimeout(reset,135)}
     else reset();
     return
   }
   if(e.target.closest('.save,.txtbtn,.seg,.plot,.latestNum,.todayNum,.steps span,input')){clear();return}
   if(waiting===key||grid.dataset.spread===key){if(grid.dataset.spread===key)clear();return}
   clear();waiting=key;
   timer=setTimeout(()=>{
     if(grid.isConnected&&!paused&&fine.matches&&card.matches(':hover')&&!modal.open)grid.dataset.spread=key;
     waiting=null;
   },85)
 });
}
// One point is one record, with the same identity in all three views.
// Daily totals are based on first_seen in Taipei, not the publication date.
let distribution;
function mountDistribution(){
 if(!window.CanvasRenderingContext2D)return;
 const day=raw.filter(x=>ymd(x.first_seen)===today);
 const batch=day.filter(x=>Date.parse(x.first_seen)===t0);
 if(!batch.length||batch.length!==D.new_count||day.length>720)return;
 const groups=D.categories.map(c=>({...c,items:batch.filter(x=>x.category===c.id)}))
   .filter(c=>c.items.length).sort((a,b)=>b.items.length-a.items.length);
 if(groups.reduce((s,c)=>s+c.items.length,0)!==batch.length)return;
 const rank=new Map();
 groups.forEach(({items},i)=>items.forEach((x,j)=>rank.set(x,[i,j])));
 const prior=day.filter(x=>!rank.has(x));
 const points=[...batch,...prior].map((x,i)=>({row:rank.get(x),i,lag:(i*37%101)/101}));
 const pct=Number((100*batch.length/day.length).toFixed(1));
 const text=[
   ['全日收錄','每點是一則報導。這一批占全日多少？'],
   ['本批新增','本批占全日 '+pct+'%。'+(prior.length?'外圈 '+prior.length+' 則較早收錄。':'這批涵蓋當天所有收錄。')],
   ['分類分布','本批 '+batch.length+' 則分布在 '+groups.length+' 個分類。點選分類查看報導。']
 ];
 const el=document.createElement('section');
 el.id='distribution';el.setAttribute('aria-label','全站收錄分布');
 el.innerHTML='<div class="distPin">'+
   '<div class="distHead"><h2>'+ico('chart',20)+'收錄分布</h2><time>'+md(t0)+' · '+hm(t0)+'</time>'+
   '<button class="distSkip">跳至新聞 '+ico('down',15)+'</button></div>'+
   '<div class="distSteps" role="group" aria-label="選擇收錄範圍">'+
   text.map(([label],k)=>'<button data-stage="'+k+'">'+label+'</button>').join('')+'</div>'+
   '<div class="distVisual"><canvas aria-hidden="true"></canvas>'+
   '<div class="distValue" aria-hidden="true"><b></b><span></span></div>'+
   '<div class="distBreakdown">'+groups.map(c=>
     '<button data-breakdown="'+c.id+'"><span>'+esc(c.name)+'</span><i></i><b>'+c.items.length+'</b>'+ico('right',14)+'</button>').join('')+'</div></div>'+
   '<div class="distFoot"><p></p><button class="distOpen"></button></div>'+
   '<div class="distTrack" aria-hidden="true"><i></i></div></div>';
 const canvas=el.querySelector('canvas'), ctx=canvas.getContext?.('2d');
 if(!ctx)return;
 const one=s=>el.querySelector(s), pin=one('.distPin'),readout=one('.distValue');
 const buttons=[...el.querySelectorAll('[data-stage]')],list=one('.distBreakdown');
 const steps=one('.distTrack i'), latest=$('.latest');
 latest.before(el);
 el.style.setProperty('--dist-rows',groups.length);
 const clamp=t=>Math.min(1,Math.max(0,t));
 const ease=t=>(t=clamp(t),t*t*(3-2*t));
 const tau=2*Math.PI, max=groups[0].items.length;
 let width,height,ratio,start,travel,lanes=[],state=-1,frame=0,last=0,manual=0;
 let light=false, goal=0, touched=0, tick=0;
 function measure(){
   const r=canvas.getBoundingClientRect();
   width=r.width;height=r.height;
   if(!width||!height)return;
   ratio=Math.min(2,window.devicePixelRatio||1);
   canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
   ctx.setTransform(ratio,0,0,ratio,0,0);
   lanes=[...list.querySelectorAll('i')].map(n=>{
     const box=n.getBoundingClientRect();
     return {x:box.left-r.left,y:box.top-r.top+box.height/2,w:box.width};
   });
   light=document.documentElement.dataset.theme==='light';
   const mobile=innerWidth<=870;
   const head=mobile?$('#top').offsetHeight:0,dock=mobile?$('#nav').offsetHeight:0;
   const free=innerHeight-head-dock-pin.offsetHeight;
   // The browser toolbar may collapse during a drag. Do not rescale the story
   // in response to each transient change of the phone's visual viewport.
   const rolling=!paused&&!reducedMotion?.matches&&free>=12&&groups.length<=9;
   if(rolling)el.setAttribute('data-roll','');else el.removeAttribute('data-roll');
   start=head+Math.max(6,Math.floor(free/2));
   pin.style.top=start+'px';
   travel=rolling?Math.max(0,el.offsetHeight-pin.offsetHeight):0;
   if(!mobile&&travel){
     const available=document.documentElement.scrollHeight-innerHeight;
     const origin=scrollY+el.getBoundingClientRect().top-start;
     // A tall desktop may reach the page footer before the nominal last step.
     travel=Math.max(0,Math.min(travel,available-origin));
   }
   cancelAnimationFrame(frame);frame=0;
   goal=position();last=Math.round(goal);draw(last);
 }
 function describe(k){
   if(state===k)return;
   state=k;manual=k;
   buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(k===i)));
   one('.distFoot p').replaceChildren(...text[k][1].split(/(?<=[。])/).map(sentence=>{
     const span=document.createElement('span');span.textContent=sentence;return span;
   }));
   one('.distOpen').textContent=k?'查看本批 →':'查看全日 →';
   readout.querySelector('b').innerHTML=(k?batch.length:day.length)+'<small>則</small>';
   readout.querySelector('span').textContent=text[k?1:0][0];
   list.inert=k!==2;
   list.setAttribute('aria-hidden',String(k!==2));
 }
 function draw(t){
   const a=ease((t-.13)/.70), b=ease((t-1.13)/.72);
   const k=t<.5?0:t<1.65?1:2;
   describe(k);
   const fade=Math.abs(2*a-1)*(1-ease((t-1.13)/.29));
   readout.style.opacity=fade;
   readout.style.transform='scale('+(1-.11*(1-fade))+')';
   list.style.opacity=ease((t-1.60)/.21);
   list.style.visibility=t>1.6?'visible':'hidden';
   steps.style.transform='scaleX('+((1+t)/3)+')';
   ctx.clearRect(0,0,width,height);
   const cx=width/2,cy=height/2,r=Math.min(cx,cy)-15;
   const teal=light?'#008178':'#4ef0d6',blue=light?'#2763cc':'#77baff';
   const colors=[teal,blue,light?'#985304':'#ffbd6a',light?'#6d4bc6':'#bca7ff'];
   const guides=light?'#26718a':'#81d5f0';
   ctx.globalAlpha=.22*(1-b);ctx.strokeStyle=guides;ctx.lineWidth=.75;
   for(const mult of [.6,.81,1.05]){
     ctx.beginPath();ctx.arc(cx,cy,r*mult,0,tau);ctx.stroke();
   }
   for(let i=0;i<60;i++){
     const angle=tau*i/60;
     const x=Math.cos(angle),y=Math.sin(angle);
     ctx.beginPath();ctx.moveTo(cx+x*r*1.05,cy+y*r*1.05);
     ctx.lineTo(cx+x*(r*1.05+(i%5?3:7)),cy+y*(r*1.05+(i%5?3:7)));ctx.stroke();
   }
   // Keep point order stable. Delay the outer points slightly during sorting.
   for(const {row,i,lag} of points){
     const split=ease((t-.1-.15*lag)/.62);
     const sort=ease((t-1.08-.18*lag)/.59);
     const n=row?batch.length:prior.length, j=row?i:i-batch.length;
     const angle=tau*((i%2 ? .5 : 0)+Math.floor(i/2))/Math.ceil(day.length/2)-Math.PI/2;
     const target=tau*j/n-Math.PI/2+(row ? .7 : -.45);
     const turn=Math.atan2(Math.sin(target-angle),Math.cos(target-angle));
     const theta=angle+turn*split+.34*Math.sin(Math.PI*split);
     const radius=r*((i%2 ? .74 : .89)*(1-split)+(row ? .69 : .965)*split);
     let x=cx+Math.cos(theta)*radius,y=cy+Math.sin(theta)*radius;
     const size=Math.min(4,r*1.62/Math.max(1,Math.ceil(day.length/2))*(1-split)+r*(row?1.72:2.3)/n*split);
     let color=teal,alpha=1,dot=size;
     if(row){
       const lane=lanes[row[0]],dx=Math.min(width>375?36:19,lane.w/max);
       x+=(lane.x+(row[1]+.5)*dx-x)*sort;
       y+=(lane.y-y)*sort-15*Math.sin(sort*Math.PI)*lag;
       dot+=(Math.min(width>375?6.5:5,dx*.38)-size)*sort;
       if(sort>.25)color=colors[row[0]%colors.length];
     }else{
       if(split>.22)color=blue;
       alpha=(1-.48*split)*(1-sort);
     }
     if(alpha<=0)continue;
     ctx.fillStyle=color;ctx.globalAlpha=alpha*.12;
     ctx.beginPath();ctx.arc(x,y,dot*1.88,0,tau);ctx.fill();
     ctx.globalAlpha=alpha;
     ctx.beginPath();ctx.arc(x,y,dot,0,tau);ctx.fill();
   }
   ctx.globalAlpha=1;
 }
 function position(){
   return travel?2*clamp((start-el.getBoundingClientRect().top)/travel):manual;
 }
 // Scrub while moving, then finish the nearest step without moving the page.
 // A partially faded number must never be the resting view.
 function animate(now){
   frame=0;
   const resting=now-touched>105;
   const target=resting?Math.round(goal):goal;
   const dt=Math.max(1,Math.min(50,now-tick));tick=now;
   const next=Math.abs(target-last)<.003?target:last+(target-last)*(1-Math.exp(-dt/(resting?42:55)));
   if(next!==last){draw(next);last=next}
   if(last!==target||(!resting&&goal!==Math.round(goal)))frame=requestAnimationFrame(animate);
 }
 function onScroll(){
   if(!travel)return;
   const value=position();
   if(Math.abs(value-goal)<.0001)return;
   goal=value;touched=performance.now();
   if(!frame){tick=touched-16;frame=requestAnimationFrame(animate)}
 }
 function seek(k,fromTop=false){
   manual=k;
   if(travel){
     window.scrollTo({top:scrollY+el.getBoundingClientRect().top-start+travel*k/2,behavior:'instant'});
     onScroll();
   }else{
     if(fromTop)el.scrollIntoView({block:'center'});
     last=goal=k;draw(k);
   }
   if(fromTop)buttons[k].focus({preventScroll:true});
 }
 buttons.forEach((b,i)=>b.addEventListener('click',()=>seek(i)));
 one('.distSkip').onclick=()=>{
   latest.scrollIntoView({block:'start'});
   latest.querySelector('button').focus({preventScroll:true});
 };
 one('.distOpen').onclick=()=>go('archive',{day:state?'batch':today});
 for(const btn of list.querySelectorAll('button')){
   btn.onclick=()=>go('archive',{day:'batch',cat:btn.dataset.breakdown});
 }
 const size=window.ResizeObserver?new ResizeObserver(measure):null;
 size?.observe(pin);
 const fitWindow=()=>{if(innerWidth>870)measure()};
 addEventListener('resize',fitWindow);
 addEventListener('scroll',onScroll,{passive:true});
 addEventListener('orientationchange',measure);
 measure();
 return {measure,seek,close(){
   size?.disconnect();cancelAnimationFrame(frame);
   removeEventListener('resize',fitWindow);
   removeEventListener('scroll',onScroll);
   removeEventListener('orientationchange',measure);
 }};
}

function home(){
 const brief=ED.roles[role], actions=brief.actions;
 const sel=ED.insights.map((x,i)=>({...x,i})).filter(x=>brief.insight_titles.includes(x.title));

 const rows=sel.map((x,index)=>'<article class="insrow"><button class="ins" data-insight="'+x.i+'">'+
  '<span class="insNo" aria-hidden="true">'+String(index+1).padStart(2,'0')+'</span>'+
  '<span class="insMeta"><span class="pill '+x.role+'">'+({ceo:'經營',sales:'業務',engineering:'工程'}[x.role]||'綜合')+'</span><small>'+ico('source',13)+x.sources.length+' 來源</small></span>'+
  '<b>'+insightHeading(x.title)+'</b></button>'+saveBtn('i'+x.i,x.title)+'</article>').join('');
 return companyTicker()+titleMain('每日戰情',briefTime(),true)+
 '<div class="board"><section class="lead"><div class="rackPhoto" aria-hidden="true"></div><div class="leadText"><div class="kicker">'+coolingMark()+'AI 決策摘要<span class="roleLabel">'+roles[role][0]+'</span></div><div class="leadCopy">'+briefMarkup(role)+'</div></div>'+
 '<div class="leadfoot"><button data-do="roleRefs">'+ico('source',17)+'查閱 '+brief.sources.length+' 個來源</button><button data-do="copy" title="複製目前角色的摘要和行動">'+ico('copy',16)+'複製摘要</button><button class="distLink" data-do="distribution">'+ico('chart',16)+'收錄圖</button></div><span class="photoCaption">液冷快接示意圖</span>'+wireBar(sel)+'</section>'+
 '<section class="card insight"><div class="sectionHd">'+heading('關鍵情報','layers')+'<span class="count">'+sel.length+'</span><button class="txtbtn push" data-do="allInsights">閱讀全部 '+ico('arrow',16)+'</button></div><div class="rows">'+rows+'</div></section>'+
 '<section class="card actions"><div class="sectionHd">'+heading('優先行動','checklist')+'<span id="taskCount" title="僅限這個瀏覽器的個人標記"></span></div><div class="steps">'+actions.map((x,i)=>'<div class="stepRow" data-step-row="'+i+'"><label><input type="checkbox" class="tick" data-index="'+i+'" '+(tasks.has(role+i)?'checked':'')+'><span>'+ico('check',14)+'</span><p>'+esc(x)+'</p></label><button class="stepInfo" data-step="'+i+'" aria-label="查看第 '+(i+1)+' 項行動建議">'+ico('right',15)+'</button></div>').join('')+'</div></section>'+
 '<section class="card trend" id="trend">'+trend()+'</section></div>'+
 '<section class="card latest"><div class="sectionHd">'+heading('新聞雷達','radar')+'<span class="muted">近 72 小時<span class="method"> · 標題關聯排序</span></span><button class="txtbtn push" data-page="radar">查看全部 '+ico('arrow',16)+'</button></div><div class="newsRows">'+ (scope().filter(x=>x.score>=60&&t0-Date.parse(x.published)<=72*3600000).slice(0,3).map(x=>newsRow(x,true)).join('')||empty('近 72 小時沒有符合此角色的高關聯新聞')) +'</div></section>'
}
function taskCount(){
 const n=$('#taskCount');if(!n)return;
 const done=$$('.steps:not([data-old-view]) .tick:checked').length;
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
 '<path fill="url(#series)" d="'+line+' L600 150H0Z"/><path class="trendLine" pathLength="1" fill="none" stroke="currentColor" stroke-width="2.6" vector-effect="non-scaling-stroke" d="'+line+'"/></svg>';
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
 stopScrollMotion();
 unmountHome();nav();
 document.documentElement.dataset.page=page;
 if(page==='compare'){
 root.innerHTML=titleMain('CDU 比較','<span class="specDates"><span>規格查閱 2026.12.08</span><span>AI 分析 '+today.replaceAll('-','.')+'</span><span>不同工況不作效能排名</span></span>')+'<div id="comparison"></div>';
 mountComparison($('#comparison'), note, esc)
 }else{
 root.innerHTML=page==='home'?home():page==='company'?company():page==='radar'?radar():archive();
 updateResults();taskCount();
 if(page==="home"){mountWire();initRolePanel();distribution=mountDistribution()}
 }
}
function remember(){
 try{history.replaceState({page,role,days,topic,query,period,cat,tag,limit,ordering,expanded:[...expanded],pos:window.scrollY},'')}catch{}
}
function go(dest,params={}){
 remember();
 if(modal.open)modal.close();page=dest;topic='all';cat=Object.hasOwn(cats,params.cat)?params.cat:'all';query=params.q||'';tag='all';period=params.day||'all';limit=12;expanded.clear();
 try{history.pushState(null,'','#'+dest)}catch{}
 render();window.scrollTo(0,0);stopScrollMotion()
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
 if(a.do==='distribution'){distribution?.seek(0,true);return}
 if(a.page){go(a.page);$('#nav [aria-current]').focus({preventScroll:true});return}
 if(a.do==='circuit'){show('CDU 二次側循環 · 流向示意',flowKey());return}
 if(a.step!=null){showStep(Number(a.step));return}
 if(a.do==='wireToggle'){setMotion(!paused);return}
 if(a.do==='wireRead'||a.do==='wireList'){
   const id=e.detail?e.target.closest('[data-story]')?.dataset.story:null;
   if(id!=null && ED.insights[Number(id)])show('關鍵情報',insightDetail(Number(id)));
   else show('本批焦點 · '+roles[role][0],ED.insights.map((x,i)=>ED.roles[role].insight_titles.includes(x.title)?insightDetail(i):'').join(''));
   return
 }
 if(a.do==='theme'){
   const html=document.documentElement;
   html.dataset.theme=html.dataset.theme==='light'?'dark':'light';
   try{localStorage.setItem('mgc-theme',html.dataset.theme)}catch{}
   themeLabel();distribution?.measure();return
 }
 if(a.role&&page==='home'){activateTab(a.role);return}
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
 render();window.scrollTo(0,v?.pos||0);stopScrollMotion()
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
document.getElementById('edition').textContent='V3.0.11　·　'+today.replaceAll('-','.')+' '+hm(t0)+' 更新（台北時間）';
if (Date.now()-t0>30*3600e3) {
  const warning=document.getElementById('stale');
  warning.hidden=false;
  warning.textContent='資料已超過 30 小時未更新，最後收錄於 '+today+' '+hm(t0)+'（台北）。';
}
render();
mountScrollMotion();
if(route==='distribution')requestAnimationFrame(()=>distribution?.seek(0,true));
}

Promise.all([readFeed('data/news.json'), readFeed('config.json').catch(()=>null)])
  .then(([data, config])=>startDashboard(data, config))
  .catch(()=>{
    const app=document.getElementById('app');
    app.innerHTML='<section class="card loading" role="alert"><h1>暫時無法載入最新戰情</h1><p>請稍後重試，或查看上次發布的正式資料。</p><a class="util" href="./">重新載入</a>　<a href="data/news.json" target="_blank" rel="noopener noreferrer">正式資料</a></section>';
  });
