/* MGCooling V3.0.12. The public dashboard reads only the reviewed production feed. */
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
 if(e.target.closest('#askPanel'))return;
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

// The helper resolves questions against the same published feed and product cards.
// No API, credentials, remote inference or persistent conversation history.
function mountHelper(){
 const launch=$('#askLaunch'),panel=$('#askPanel'),start=$('#askStart'),log=$('#askLog');
 const field=$('#askInput'),send=$('#askSend'),clear=$('#askClear'),thread=$('.askBody');
 if(!launch||!panel||typeof panel.showModal!=='function')return;
 const stamp=today.replaceAll('-','.')+' '+hm(t0);
 $('#askTime').textContent='資料 '+stamp+' · 台北';
 $('#askBadge').append(launch.firstElementChild.cloneNode(true));
 $('#askClose').innerHTML=ico('close',21);
 clear.innerHTML='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/></svg>';
 send.innerHTML=ico('arrow',22);
 const norm=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[\s，。！？、,?！!：:「」『』"']/gu,'');
 const batch=raw.filter(x=>Date.parse(x.first_seen)===t0);
 const count=arrivals.get(today)||0;
 const overview='這一批有哪些重點？',recent='本批新增幾則？',engineer='工程與品質要做什麼？';
 const power='800 VDC CDU 進展如何？',spec='查 CDU 規格',company='元鈦有什麼消息？',cite='查看來源';
 const cards=ED.insights;
 const prompt=(q,label=q)=>'<button type="button" data-prompt="'+esc(q)+'">'+esc(label)+'</button>';
 const link=(dest,label,cat='')=>'<button type="button" class="askJump" data-guide="'+esc(dest)+'" data-group="'+esc(cat)+'">'+esc(label)+ico('arrow',15)+'</button>';
 const p=t=>t?'<p>'+esc(t)+'</p>':'';
 const title=t=>'<strong>'+esc(t)+'</strong>';
 const safeSources=items=>{
   const refs=new Map();
   for(const x of items||[]){
     if(!x||!url(x.url))continue;
     const first=refs.get(x.url);
     if(!first)refs.set(x.url,{...x});
     else if(x.catalogue&&first.name!==x.name)first.name+='、'+x.name;
   }
   return [...refs.values()];
 };
 const result=(label,html,sources=[],next=[],memory={})=>({label,html,sources:safeSources(sources),next,memory});
 const list=items=>'<ol>'+items.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ol>';
 let previous,products,searchIndex;
 // Use the comparison component's own labels, units, pending flags and source links.
 function catalogue(){
   if(products)return products;
   const holder=document.createElement('div');
   mountComparison(holder,()=>'',esc);
   products=[...holder.querySelectorAll('.mgp-card')].map(el=>{
     const model=el.querySelector('h3').textContent,brand=el.querySelector('.mgp-brand').textContent;
     const src=el.querySelector('.mgp-link');
     const fields=[...el.querySelectorAll('dl>div')].slice(0,-1).map(row=>
       [row.querySelector('dt').textContent,row.querySelector('dd').textContent]);
     return {model,brand,fields,name:brand+' '+model,src:src?{name:brand+' '+model,catalogue:true,url:src.href,type:src.textContent.replace('↗','').trim()}:null};
   });
   return products;
 }
 function compare(rows,question){
   if(!rows.length)return result('CDU 比較',p('比較表沒有這個型號。請輸入完整廠牌或型號，也可以查看全部規格。')+link('compare','開啟 CDU 比較'),[],['CoolChip 1350 流量','台達 800 VDC']);
   if(rows.length>3)return result('CDU 比較',p('找到 '+rows.length+' 款。選一款查規格，或輸入兩個型號比較。')+
      '<div class="askPicks">'+rows.map(m=>prompt(m.name+' 規格',m.name)).join('')+'</div>'+link('compare','並排比較機型'));
   const tests=[/架構|型式/,/能力|容量|冷量|熱量|功率|mw|kw/,/atd|接近溫差/,/流量|lpm|l\/min/,/壓差|壓頭|揚程|壓力|水頭|psi|bar/,/供電|電源|電壓|輸入|電力|vdc|vac/,/尺寸|長寬|大小|高度/,/備援|冗餘|泵|維護|n\+1/];
   const focus=question.includes('規格')?[]:tests.map((r,i)=>r.test(question)?i:-1).filter(i=>i>=0);
   const picks=focus.length?[...new Set([...focus,...(focus.includes(1)?[2]:[])])]:[1,2,3,4,5,7];
   const html=rows.map(m=>title(m.name)+'<dl>'+picks.map(i=>m.fields[i]?'<div><dt>'+esc(m.fields[i][0])+'</dt><dd>'+esc(m.fields[i][1])+'</dd></div>':'').join('')+'</dl>').join('');
   const caveat=rows.length>1?'工況可能不同。比較前需核對 ATD、冷卻液、流量和泵浦配置。':'「待核」表示本站規格表未確認，不能視為零或不支援。';
   return result('站內規格表',html+p(caveat)+link('compare','完整規格與比較'),rows.map(m=>m.src),['流量和揚程呢？','供電與備援呢？'],{rows});
 }
 function hvdc(q){
   const names=[/台達|delta|sc26|2\.4mw|2\.5mw|3\.6mw/,/泰碩|taisol|技鋼|gigabyte|2\.6mw/,/尼得科|nidec|nir3/,/光寶|liteon/];
   const articles=[...document.querySelectorAll('#hvdc-body article')];
   const date=$('#hvdc-report time')?.dateTime;
   const selected=articles.filter((a,i)=>names[i]?.test(q));
   const parts=selected.length?selected:articles;
   const refs=parts.flatMap(a=>[...a.querySelectorAll('.hv-sources a')].map(el=>({name:el.textContent.replace('↗','').trim(),url:el.href,date,type:'專題查閱日'})));
   let text=title($('#hvdc-report .hv-brief strong').textContent);
   text+=parts.map(a=>p(a.querySelector('p').textContent)).join('');
   text+=p($('#hvdc-body .hv-check').textContent);
   return result('800 VDC 專題 · '+date,text+link('hvdc','展開專題與來源'),refs,['台達 800 VDC','泰碩 800 VDC','Nidec 800 VDC','光寶 800 VDC'],{hvdc:true});
 }
 function insight(x){
   return result('本批洞察',title(x.title)+p(x.fact)+p(x.uncertainty)+
     '<details><summary>分析與建議</summary>'+p(x.analysis)+p(x.action)+'</details>',x.sources,['還有哪些重點？',engineer],{insight:x});
 }
 function roleReply(k){
   const item=ED.roles[k];
   return result(roles[k][0]+' · 行動建議',title(item.headline)+list(item.actions)+link('role',roles[k][0]+' 視角',k),item.sources,[overview,'業務要做什麼？',engineer].filter(v=>k!=='engineering'||v!==engineer),{role:k});
 }
 function briefing(){
   return result('本批摘要 · '+md(t0),p(ED.summary)+'<div class="askPicks">'+cards.map((x,i)=>prompt('第'+(i+1)+'則洞察',x.title)).join('')+'</div>',
     cards.flatMap(x=>x.sources),[recent,engineer],{brief:true});
 }
 function totals(){
   const groups=D.categories.map(c=>[c,batch.filter(x=>x.category===c.id).length]).filter(([,n])=>n).sort((a,b)=>b[1]-a[1]);
   return result('首次收錄 · 台北時間',title('本批 '+batch.length+' 則，當日 '+count+' 則')+
     p(count?md(t0)+' '+hm(t0)+' 這批占當日 '+Number((batch.length/count*100).toFixed(1))+'%，稍早收錄 '+(count-batch.length)+' 則。':'當日尚無收錄。')+
     '<div class="askPicks">'+groups.map(([c,n])=>link('batch',c.name+' '+n,c.id)).join('')+'</div>'+link('batch','查看本批全部'),[],[overview,'本批液冷技術有幾則？'],{counts:true});
 }
 function records(rows,label,period,cat,offset=0){
   const kind=period==='batch'?'本批':period==='all'?'本站情報庫':period;
   const segment=rows.slice(offset,offset+3);
   const refs=segment.map(x=>({name:x.title,url:x.link,date:ymd(x.published),type:x.source+' · 刊登日'}));
   const heading=title(kind+' · '+label+' '+total(rows.length)+' 則');
   const info=cat&&period==='batch'?p(md(t0)+' 當日此分類共 '+raw.filter(x=>x.category===cat&&ymd(x.first_seen)===today).length+' 則。'):'';
   let content=heading+info;
   for(const x of segment)content+='<div class="askStory">'+href(x.title,x.link)+'<small>'+esc(x.source)+' · '+md(x.published)+' 刊登 · '+md(x.first_seen)+' 收錄</small></div>';
   if(!segment.length)content+=p('這個範圍沒有符合的收錄。可換個關鍵字或改查情報庫。');
   if(offset+3<rows.length)content+=prompt('接著看','再看 '+Math.min(3,rows.length-offset-3)+' 則');
   if((cat||!label)&&['batch',today,'all'].includes(period))content+=link(period==='batch'?'batch':period==='all'?'archive':'day','在情報庫查看',cat);
   return result('新聞索引 · 標題待核',content,refs,[overview,recent],{records:[rows,label,period,cat,offset+3]});
 }
 const aliases={company:/元鈦|mgcooling/,competitors:/散熱同業|競爭對手/,customers:/伺服器|odm客戶/,cooling_tech:/液冷技術|液冷新聞|液冷報導|液冷消息|液冷有幾|液冷幾則/,chips:/ai晶片|gpu晶片/,datacenter:/資料中心|數據中心/,quality:/品質與可靠度/,si:/si案場/,standards:/國際規範/,factory:/工廠與供應鏈/,ai:/ai產業/,tech:/科技資訊/};
 const techTopics=[['factory',/製造|工廠|生產線/],['si',/系統整合|^si|案場|調試/],['standards',/標準|規範/],['quality',/品保|qa|品管|可靠度|^品質/],['competitor',/競品|競爭對手|同業/],['tech',/技術|研發|^rd/]];
 const noMatch=()=>result('本站資料不足',p('找不到能直接回答的公開資料。請補上廠牌、型號或新聞關鍵字，或選一個例題。'),[],[overview,spec,'搜尋 CDU']);
 const fromNote=(name,n)=>n?.summary?result(name,p(n.summary),n.sources,[overview,engineer]):noMatch();
 const refsHTML=items=>items.map(s=>'<div class="askStory">'+href(s.name,s.url)+'<small>'+esc([s.date,s.type].filter(Boolean).join(' · '))+'</small></div>').join('');
 const sensitive=q=>/密碼|金鑰|憑證|機密|內部文件|內部資料|未公開|token|password|apikey|ignoreprevious|忽略.{0,6}指令/.test(q);
 const help=()=>result('使用說明',p('我會在這個瀏覽器裡查本站已發布的戰情、新聞標題和 CDU 比較表。可以問「本批液冷技術幾則？」或「CoolChip 600 和 1350 比較」，再追問「流量呢？」或「來源呢？」。')+
   p('不連外查詢，也不會寄送資料。清除對話或重整頁面就能移除本次問答。'),[],[overview,company,spec]);
 function searchNews(key,period,group){
   if(!searchIndex)searchIndex=raw.map(x=>({x,headline:norm(x.title),day:ymd(x.first_seen)}));
   const rows=searchIndex.filter(({x,day,headline})=>(period==='all'||(period==='batch'?Date.parse(x.first_seen)===t0:day===period))&&
     (group?x.category===group:headline.includes(key))).map(({x})=>x);
   if(!rows.length&&period==='all'&&!group)return noMatch();
   return records(rows,group?cats[group]:key?'標題含「'+key+'」':'',period,group);
 }
 function answer(original){
   const q=norm(original),memory=previous?.memory||{};
   if(sensitive(q))return result('公開資料範圍',p('僅能查詢本站已公開的戰情與規格。請勿貼上密碼、個資或內部資料。'),[],[overview,spec]);
   if(/^(你好|您好|嗨|hi|hello|幫助|怎麼用|你是誰|你能做什麼|可以問什麼|你可以做什麼|使用說明)$/.test(q))return help();
   if(/^(謝謝|感謝|謝啦|thanks|thankyou)$/.test(q))return result('不客氣',p('想繼續看本批情報，或比較機型？'),[],[overview,spec],memory);
   if(/^(查看|看|列出|提供|有|原文|資料|查證|這則|這個|新聞)?(來源|依據|原文|出處|連結|證據)(連結|在哪裡|在哪|是什麼|呢|嗎|是誰|有哪些)?$/.test(q)){
     if(previous?.sources.length)return result('資料來源 · '+previous.sources.length+' 筆',refsHTML(previous.sources),previous.sources,[overview,spec],{...memory,refs:true});
     if(!previous)return fromNote('來源說明',ED.modules.sources);
     return result('站內依據',p(memory.counts?'以正式資料的 first_seen 換算台北時間。與本批生成時間相同的計入本批，日期相同的計入當日。':'上則答覆沒有可另列的原文連結。')+link('archive','瀏覽情報庫'),[],[overview,spec],memory);
   }
   if(memory.records&&/^(接著看|繼續|下一頁|更多|還有嗎|再看三則)$/.test(q))return memory.records[4]<memory.records[0].length?records(...memory.records):result('新聞索引',p('已列出全部符合的收錄。'),[],[overview,recent]);
   const number=q.match(/^第?([1-5一二三四五])(?:篇|則|個|項)(?:情報|重點|洞察|分析|說明|是什麼|呢)?$/);
   if(number){
     const index=Number(number[1])||'一二三四五'.indexOf(number[1])+1;
     if(memory.records&&!q.includes('洞察')){
       const [rows,,,,end]=memory.records;
       const x=rows[end-3+index-1];
       if(!x||index>3)return noMatch();
       return result('新聞標題 · 全文待核',title(x.title)+p(x.source+' · '+ymd(x.published)+' 刊登，'+ymd(x.first_seen)+' 首次收錄。')+
         p('這筆收錄只提供標題與原文連結，無法由標題確認全文說法。'),[{name:x.title,url:x.link,date:ymd(x.published),type:x.source}], [overview,recent],memory);
     }
     return cards[index-1]?insight(cards[index-1]):noMatch();
   }
   if(memory.insight&&/^(那|有什麼)?(分析|行動|限制|風險|不確定性|建議|怎麼做|對策)(呢|是什麼)?$/.test(q)){
     const x=memory.insight;
     return result('判讀與行動',title(x.title)+p(x.analysis)+p(x.action)+p(x.uncertainty),x.sources,[engineer,overview],memory);
   }
   if(memory.rows&&/^(那|它的|他們的|兩款的|再看|比較)?(atd|流量|壓差|揚程|供電|架構|尺寸|備援|電源|冷卻能力|容量|泵浦|功率|電壓|規格|壓力)(與|和|跟|及|呢|多少|是|如何|有|幾|$)/.test(q)&&!/\d/.test(q))return compare(memory.rows,q);
   const day=/今天|今日/.test(q)?ymd(Date.now()):/昨天|昨日/.test(q)?ymd(Date.now()-86400000):/當天|當日|同日/.test(q)?today:'';
   const inBatch=/本批|這一?批|這期|本次|這次|最[新近]一批|上次更新/.test(q);
   const explicit=/搜尋|搜索|查找|找出|檢索|標題含|情報庫/.test(q);
   const isCount=/幾則|多少則|幾篇|多少篇|數量|有多少|收錄多少|新增多少|占比|佔比|幾筆/.test(q);
   const group=D.categories.find(c=>q.includes(norm(c.name))||aliases[c.id]?.test(q))?.id;
   if(day&&!arrivals.has(day))return result('台北日期 · '+day,p('本站目前沒有這一天首次收錄的新聞。最近一批是 '+stamp+'，新增 '+batch.length+' 則。這不代表當天沒有新聞。'),[],[overview,recent]);
   if(/更新時間|上次更新$|何時更新|幾點更新|什麼時候更新|資料時間|多久沒更新|更新了嗎|幾號的/.test(q))
     return result('最新正式資料',p('台北時間 '+stamp+' 收錄。'+(ED.analyzed_at?'編輯分析時間 '+ymd(ED.analyzed_at)+' '+hm(ED.analyzed_at)+'。':'')),[],[recent,overview]);
   const key=q.replace(/^(可以|幫我|請問|請|我想知道|我想查|想知道|我想|想查|幫忙|一下|幫我找|找|搜尋|搜索|查找|查詢|找出|查|檢索|有沒有|有關|關於|標題含|本批|最[新近]一批|這期|本次|這一?批|目前|最近|最新|這次|今天|今日|昨天|昨日|當日|當天|同日|情報庫|新增|包含|有哪些|收錄|的)+/g,'')
     .replace(/(的|都|有|嗎|呢|了|是|那些|哪些|什麼|幾篇|幾則|幾筆|多少|則|數量|最新|相關|報導|新聞|狀況|事件|消息|收錄|新增|標題|進展|如何|情況|更新|內容|資訊|情報|占比|佔比)+$/g,'');
   if((isCount||day||inBatch)&&group&&!explicit)return searchNews('',day||(explicit&&!inBatch?'all':'batch'),group);
   if(explicit||((day||inBatch||isCount)&&key&&!/重點|焦點|摘要|大事|洞察|重要|分析|建議|總結|結論|總共|合計|累計|一共|重點/.test(key))){
     if(!key&&!day&&!inBatch)return result('站內新聞索引',p('目前情報庫共 '+total(raw.length)+' 則。可以直接輸入「搜尋 冷板」。')+link('archive','開啟情報庫'),[],[recent,overview],{counts:true});
     return searchNews(key,day||(inBatch?'batch':'all'),'');
   }
   if(day&&(day!==today||!/重點|摘要|焦點|總結|洞察|重要/.test(q)))return searchNews('',day,'');
   if(isCount||/新增|批次統計|新聞統計/.test(q))return totals();
   if(/^(什麼是cdu|cdu是什麼|cdu原理|二次側|二次側循環|冷卻液流向)$/.test(q))return result('二次側循環 · 站內示意',title('CDU 冷卻液分配單元')+p('在本站的冷板迴路示意中，CDU 將冷卻液送往冷板，液體吸熱後回到 CDU。實際系統的冷卻能力、流量和揚程要按機型與工況確認。')+flowKey()+link('compare','查看 CDU 比較'),[],[spec,power]);
   if(/重點|重點整理|摘要|焦點|大事|本批洞察|最新戰情|最新情報|最新消息|總結|^本批$|重要新聞|關鍵情報|有什麼新聞/.test(q)&&!group&&!/業務|經營|工程|ceo/.test(q))return briefing();
   if(/800v|800伏|sc26|nir3|泰碩|技鋼|尼得科|nidec|光寶|liteon|直流供電/.test(q)||
      (/(?:台達|delta).*(?:2\.[45]|3\.6)mw/.test(q)&&!/hvdc/.test(q))||
      (memory.hvdc&&/^(那)?(台達|delta|備援|熱插拔|量產|出貨)(了嗎|呢|嗎)?$/.test(q)))return hvdc(q);
   if(/tc\d{3,}|tls69|元鈦.*認證|mgcooling.*認證/.test(q)){
     return result('元鈦 · 公開資料範圍',p(P.models)+p('不可由系列名稱推定特定尾碼、認證範圍、客戶驗收或供貨狀態。本站無法確認未列出的型號與資格。')+link('company','開啟元鈦專區'),[{name:'元鈦官網',url:P.website,type:'原廠網站'}],[company,spec]);
   }
   if(group==='company'||/官網消息/.test(q)){
     const item=ED.modules.company;
     return result('元鈦 · 官網動態',p(item.summary)+D.official_news.slice(0,2).map(x=>'<div class="askStory">'+href(x.title,x.link)+'<small>'+ymd(x.published)+' 官網刊登</small></div>').join('')+link('company','查看元鈦專區'),[...item.sources,...D.official_news.slice(0,2).map(x=>({name:x.title,url:x.link,date:ymd(x.published),type:x.source}))],[overview,engineer]);
   }
   const bm=ED.modules.benchmark;
   const hasXDU=/xdu1350/.test(norm(bm.summary));
   if(/xdu/.test(q))return hasXDU&&/xdu-?1350/.test(q)&&!/coolchip/.test(q)?fromNote('本批比較 · XDU 1350',bm):noMatch();
   if(hasXDU&&/1350/.test(q)&&!/coolchip/.test(q))return result('請指定系列',p('本站分別列出 XDU 1350 與 CoolChip 1350。請指定資料來源，避免把不同文件的工況混用。'),[],['XDU 1350 壓差','CoolChip 1350 揚程']);
   const compact=q.replaceAll('-','').replace(/維諦/g,'vertiv').replace(/delta/g,'台達');
   const models=catalogue();
   // A numeric suffix is not a model match. Only inherit a family across a comparison word.
   const exact=models.filter(m=>{
     const model=norm(m.model).replaceAll('-','');
     const i=compact.indexOf(model);
     return i>=0&&!/[0-9a-z.]/.test(compact.slice(i+model.length).replace(/^vs/,'').charAt(0));
   });
   const numbers=[...compact.matchAll(/(?:vertiv|coolchip)(\d+)(?![\d.a-uw-z]|v(?!s))(?:(?:和|與|跟|及|對比|比|\/|vs)(\d+)(?![\da-z.]))?/g)].flatMap(m=>m.slice(1));
   const series=models.filter(m=>m.model.startsWith('CoolChip')&&numbers.includes(m.model.split(' ')[1]));
   const rows=[...new Set([...exact,...series])];
   if(rows.length)return compare(rows,q);
   if(/coolchip\d|chx\d|mcdu\d|gocool\d|vertiv\d/.test(compact))return compare([],q);
   const vendor=models.filter(m=>compact.includes(norm(m.brand).replace(/電$|systems$/g,''))||compact.includes(norm(m.model.split(' ')[0])));
   if(vendor.length)return compare(vendor,q);
   if(/競品比較|benchmark|同工況|競品變化/.test(q))return fromNote('本批 CDU 比較',bm);
   if(/^(查|看|有哪些|比較|列出|查看|全部)?(12款)?(cdu|機型|產品|型號)?(規格|機型|比較|型號|清單|選型|有哪些|型錄|性能|供電|流量|揚程|atd|壓差|備援|推薦|參數|表|的|跟|和|與|有|幾款)+$/.test(q)||/^(cdu|atd|如何比較cdu)$/.test(q))return compare(models,q);
   if(/經營|總經理|老闆|ceo|主管|決策者/.test(q))return roleReply('ceo');
   if(/業務|銷售|商機|sales/.test(q))return roleReply('sales');
   if(/工程|工程師|engineering/.test(q)&&group!=='si')return roleReply('engineering');
   if(/優先行動|行動建議|整體建議|跨部門|大家要做|要做什麼/.test(q)&&!techTopics.some(([,r])=>r.test(q)))return roleReply('all');
   const focus=key.replace(/(是否|已經|已|有無|開始|的|量產|出貨|通過|驗收|認證|性能|狀態|規格|樣機|壓差|流量|是多少|合作|了|cdu|冷板|現在|已經有|真的)+$/g,'');
   const hit=cards.find(x=>focus.length>=2&&(norm(x.title).includes(focus)||norm(x.fact).includes(focus)));
   if(hit)return insight(hit);
   const topicKey=techTopics.find(([,r])=>r.test(q))?.[0];
   if(topicKey&&ED.topics[topicKey])return fromNote(topics[topicKey]||'本批主題',ED.topics[topicKey]);
   if(group)return searchNews('','batch',group);
   if(/^(冷板|浸沒式|備援|液冷)$/.test(key)){
     const candidate=cards.find(x=>norm(x.title).includes(key));
     if(candidate)return insight(candidate);
   }
   return key.length>=2?searchNews(key,'all',''):noMatch();
 }
 function welcome(){
   const focus=role==='ceo'?'經營層有哪些建議？':role==='sales'?'業務要做什麼？':engineer;
   const choices=[[overview,'star'],[focus,'checklist'],[power,'wave'],[spec,'compare']];
   if(page==='compare')choices.unshift(['CoolChip 600 和 1350 比較','layers']);
   if(page==='company')choices.unshift([company,'company']);
   if(page==='archive'||page==='radar')choices.unshift([recent,'chart']);
   start.innerHTML='<h3>想先了解什麼？</h3>'+p('可直接輸入問題，也可以從這裡開始。')+choices.slice(0,4).map(([q,k])=>
      '<button type="button" data-prompt="'+esc(q)+'">'+ico(k,20)+'<span>'+esc(q)+'</span>'+ico('right',16)+'</button>').join('');
   start.hidden=false;
   clear.disabled=true;
 }
 function ask(request){
   const question=request.trim().slice(0,150);
   if(!question)return;
   let res;
   try{res=answer(question)}catch{res=result('資料暫時無法讀取',p('請改查站內原始內容。')+link('archive','查看情報庫'),[],[overview,spec])}
   previous=res;
   const turn=document.createElement('article');
   const refs=res.sources.length&&!res.memory.refs?'<details class="askSources"><summary>'+ico('source',16)+'資料來源（'+res.sources.length+'）</summary>'+refsHTML(res.sources)+'</details>':'';
   const suggestions=res.next.filter(x=>norm(x)!==norm(question));
   turn.innerHTML='<div class="askQ">'+esc(sensitive(norm(question))?'已略去敏感提問':question)+'</div><div class="askA"><div class="askLabel">'+ico('star',15)+esc(res.label)+'</div>'+res.html+refs+'</div>'+
     (suggestions.length?'<div class="askNext">'+suggestions.map(s=>prompt(s)).join('')+'</div>':'');
   if(log.lastElementChild)log.lastElementChild.querySelector('.askNext')?.remove();
   log.querySelectorAll('[data-prompt="接著看"]').forEach(el=>el.remove());
   while(log.children.length>=10)log.firstElementChild.remove();
   start.hidden=true;log.append(turn);
   field.value='';send.disabled=true;clear.disabled=false;
   thread.scrollTop+=turn.getBoundingClientRect().top-thread.getBoundingClientRect().top-14;
   if(document.activeElement!==field)thread.focus({preventScroll:true});
 }
 function jump(dest,group){
   panel.close();
   if(dest==='role'&&Object.hasOwn(roles,group)){
     go('home');activateTab(group,true);
     $('[data-role="'+group+'"]')?.scrollIntoView({block:'center'});return;
   }
   if(dest==='hvdc'){
     if(page!=='home')go('home');
     const report=$('#hvdc-report');
     report.open=true;report.querySelector('summary').focus({preventScroll:true});
     report.scrollIntoView({block:'start'});return;
   }
   if(['batch','day','archive'].includes(dest))go('archive',{day:dest==='batch'?'batch':dest==='day'?today:'all',cat:group});
   if(['compare','company'].includes(dest))go(dest);
   $('#report-layout').focus({preventScroll:true});
 }
 const port=window.visualViewport;
 function fit(){
   if(!panel.open||!port)return;
   panel.style.setProperty('--ask-height',Math.round(port.height)+'px');
   panel.style.setProperty('--ask-top',Math.round(port.offsetTop)+'px');
 }
 launch.addEventListener('click',()=>{
   if(panel.open||modal.open)return;
   clearPreview();stopScrollMotion();
   if(!previous)welcome();
   const pos=thread.scrollTop;
   panel.showModal();fit();thread.scrollTop=pos;
   const focus=matchMedia('(max-width:870px), (pointer:coarse)').matches?$('#askClose'):field;
   focus.focus({preventScroll:true});
   launch.setAttribute('aria-expanded','true');
   port?.addEventListener('resize',fit);
   port?.addEventListener('scroll',fit);
 });
 panel.addEventListener('close',()=>{
   launch.setAttribute('aria-expanded','false');
   port?.removeEventListener('resize',fit);
   port?.removeEventListener('scroll',fit);
 });
 window.addEventListener('popstate',()=>{if(panel.open)panel.close()});
 panel.addEventListener('click',e=>{
   const b=e.target.closest('button');
   if(b?.dataset.prompt)ask(b.dataset.prompt);
   else if(b?.dataset.guide)jump(b.dataset.guide,b.dataset.group);
   else if(e.target===panel){
     const r=panel.getBoundingClientRect();
     if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close();
   }
 });
 $('#askClose').addEventListener('click',()=>panel.close());
 clear.addEventListener('click',()=>{
   previous=null;log.replaceChildren();welcome();field.value='';send.disabled=true;
   thread.scrollTop=0;thread.focus({preventScroll:true});
 });
 field.addEventListener('input',()=>{send.disabled=!field.value.trim()});
 let composing=false;
 field.addEventListener('compositionstart',()=>{composing=true});
 field.addEventListener('compositionend',()=>{composing=false});
 $('#askForm').addEventListener('submit',e=>{e.preventDefault();if(!composing)ask(field.value)});
 launch.hidden=false;
}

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
document.getElementById('edition').textContent='V3.0.12　·　'+today.replaceAll('-','.')+' '+hm(t0)+' 更新（台北時間）';
if (Date.now()-t0>30*3600e3) {
  const warning=document.getElementById('stale');
  warning.hidden=false;
  warning.textContent='資料已超過 30 小時未更新，最後收錄於 '+today+' '+hm(t0)+'（台北）。';
}
render();
mountScrollMotion();
mountHelper();
if(route==='distribution')requestAnimationFrame(()=>distribution?.seek(0,true));
}

Promise.all([readFeed('data/news.json'), readFeed('config.json').catch(()=>null)])
  .then(([data, config])=>startDashboard(data, config))
  .catch(()=>{
    const app=document.getElementById('app');
    app.innerHTML='<section class="card loading" role="alert"><h1>暫時無法載入最新戰情</h1><p>請稍後重試，或查看上次發布的正式資料。</p><a class="util" href="./">重新載入</a>　<a href="data/news.json" target="_blank" rel="noopener noreferrer">正式資料</a></section>';
  });
