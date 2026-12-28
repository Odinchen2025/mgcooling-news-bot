'use strict';
// node tests/dashboard.cjs [candidate.json] — jsdom 26, loopback fixtures only.
const {JSDOM, VirtualConsole, ResourceLoader} = require('jsdom');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const root = path.resolve(__dirname,'..');
const data = JSON.parse(fs.readFileSync(process.argv[2] || path.join(root,'data/news.json')));
const ed = data.editorial;
const files = new Map(['index.html','config.json','assets/intelligence-engine.js','assets/cdu-comparison.js',
  'assets/dashboard.css','assets/dashboard.js','assets/mgc-logo-banner.png'].map(name=>[name,fs.readFileSync(path.join(root,name))]));
const profile = JSON.parse(files.get('config.json')).company_profile;
files.set('data/news.json',JSON.stringify(data));
const types = {html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',json:'application/json',png:'image/png'};
const errors = [], requests = [];
const server = http.createServer((req,res)=>{
  const name = req.url.split('?')[0].slice(1) || 'index.html';
  if(!files.has(name)){errors.push('unexpected path '+name);res.writeHead(404);return res.end();}
  res.setHeader('Content-Type',types[name.split('.').pop()]);
  res.end(files.get(name));
});
let checks=0;
function eq(actual,expected,label){assert.deepStrictEqual(actual,expected,label);checks++;}
async function test(){
  const base = 'http://127.0.0.1:'+server.address().port+'/';
  function local(s){
    const u = new URL(s,base);
    if(u.origin!==new URL(base).origin || u.username || u.password){
      errors.push('external request blocked'); throw Error('external request blocked');
    }
    return u;
  }
  class Local extends ResourceLoader {
    fetch(u,options){return super.fetch(local(u).href,options);}
  }
  const vc = new VirtualConsole();
  for(const type of ['jsdomError','error']) vc.on(type,(...a)=>errors.push(a.join(' ')));
  const dom = await JSDOM.fromURL(base,{resources:new Local(),runScripts:'dangerously',virtualConsole:vc,
    beforeParse(w){
      w.scrollTo = w.HTMLElement.prototype.scrollIntoView = ()=>{};
      const dialog=w.HTMLDialogElement.prototype;
      dialog.showModal ??= function(){this.open=true;};
      dialog.close ??= function(){this.open=false;this.dispatchEvent(new w.Event('close'));};
      w.fetch = s=>{const u=local(s);requests.push(u.pathname);return fetch(u,{redirect:'error'});};
      w.XMLHttpRequest = w.WebSocket = class {constructor(){errors.push('unexpected network API');throw Error(errors.at(-1));}};
    }});
  try{
    const w=dom.window, d=w.document, all=s=>[...d.querySelectorAll(s)];
    const one=s=>{const n=d.querySelector(s);assert(n,'Missing '+s);return n;};
    const text=s=>one(s).textContent, click=s=>one(s).click();
    const nav=k=>click('#nav [data-page="'+k+'"]');
    const close=()=>{click('[data-do="close"]');eq(one('#modal').open,false,'close dialog');};
    const fill=(s,v,event='input')=>{const n=one(s);n.value=v;n.dispatchEvent(new w.Event(event,{bubbles:true}));};
    const refs=(scope,x)=>{
      const links=all(scope+' .refs a');
      eq(links.map(a=>a.href).sort(),x.sources.map(s=>new URL(s.url).href).sort(),scope+' sources');
      for(const a of links) assert(a.protocol==='https:' && a.relList.contains('noopener'));
    };
    const note=(scope,x)=>{eq(text(scope+' .ainote > p'),x.summary,scope+' AI');refs(scope+' .ainote',x);};
    const number=s=>Number(text(s).replace(/,/g,'').match(/\d+/)?.[0]);
    const day=t=>new Date(new Date(t).getTime()+28800000).toISOString().slice(0,10);
    const t=Date.parse(data.generated_at), today=day(t);
    const clock=new Date(t+28800000).toISOString().slice(11,16);
    const countDay=k=>data.items.filter(x=>day(x.first_seen)===k).length;
    for(let i=0;i<200&&!d.querySelector('.leadText')&&!errors.length;i++) await new Promise(r=>setTimeout(r,40));
    eq(errors,[],'startup');
    eq(requests.slice().sort(),['/config.json','/data/news.json'],'data routes');
    eq(ed.source_generated_at,data.generated_at,'source batch');
    eq(ed.status,'reviewed');eq(ed.publisher,'ChatGPT');
    assert(text('footer').includes('V3.0'));
    assert(text('.title').includes(today.replaceAll('-','.')) && text('.title').includes(clock),'Taipei timestamp');
    assert(one('#app').firstElementChild.matches('.ticker'),'company ticker first');
    if(data.official_news.length) eq(text('.ticker b'),data.official_news[0].title);
    click('.ticker');
    eq(all('.companyBoard .official').length,data.official_news.length,'official articles');
    eq(all('.certs details').length,profile.certifications.length,'certificates');
    eq(text('#app .ainote > p'),ed.modules.company.summary);
    note('.sourcePanel',ed.modules.sources);
    nav('home');
    const sources={};
    eq(all('.role button').length,4);
    for(const id of ['ceo','sales','engineering','all']){
      const r=ed.roles[id], selector='[data-role="'+id+'"]';
      click(selector);eq(one(selector).getAttribute('aria-pressed'),'true');
      eq(text('.leadText h2').replace(/。$/,''),r.headline.replace(/。$/,''),id+' headline');
      eq(text('.leadText p'),r.summary,id);
      eq(all('.steps p').map(n=>n.textContent),r.actions,id+' actions');
      eq(r.actions.length,3);
      eq(all('.ins b').map(n=>n.textContent).sort(),[...r.insight_titles].sort(),id+' insights');
      click('[data-do="roleRefs"]');refs('#modal',r);sources[id]=r.sources.length;close();
      click('[data-do="allInsights"]');
      eq(all('#modal .detail h3').map(n=>n.textContent).sort(),[...r.insight_titles].sort());close();
    }
    for(const i of all('.ins[data-insight]').map(n=>Number(n.dataset.insight))){
      const x=ed.insights[i];
      click('[data-insight="'+i+'"]');
      for(const k of ['fact','analysis','action','uncertainty']) eq(text('.detail .'+k+' p'),x[k],k);
      refs('.detail',x);close();
    }
    click('.tick');eq(number('#taskCount'),1);click('.tick');
    click('.insrow .save');click('#saved');eq(all('#savedList .ins').length,1);
    click('#savedList .save');eq(all('#savedList .ins').length,0);close();
    eq(number('.todayNum'),countDay(today),'today');
    eq(number('.latestNum'),data.new_count,'latest');
    for(const days of [14,7]){
      click('[data-days="'+days+'"]');
      const dates=Array.from({length:days},(_,i)=>day(t-(days-i-1)*86400000));
      eq(all('.barCol').map(n=>n.dataset.day),dates);
      eq(all('.barCol b').map(n=>Number(n.textContent)),dates.map(countDay),'first seen');
    }
    for(const [s,count] of [['.barCol.current',countDay(today)],['.latestNum',data.new_count]]){
      click(s);eq(number('.resultTitle'),count,'chart result');
      eq(all('.catBlock .count').reduce((a,n)=>a+Number(n.textContent),0),count);
      nav('home');
    }
    click('#openSearch');
    const term=data.items[0].title;
    fill('#globalQuery',term);
    assert(all('#quick .newsRow').length);
    one('#globalQuery').dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
    eq(one('#query').value,term);
    click('[data-do="reset"]');
    note('#app',ed.modules.archive);
    eq(all('.catBlock').length,data.categories.length);
    eq(number('.resultTitle'),data.items.length);
    const counts={};
    for(const {id} of data.categories){
      const s='#group-'+id, n=data.items.filter(x=>x.category===id).length;
      eq(number(s+' .count'),n,id);
      counts[id]=all(s+' .newsRow').length;
      eq(counts[id],Math.min(n,3),id+' first three');
      click(s+' [data-catnote]');note('#modal',ed.categories[id]);close();
    }
    const expand=d.querySelector('[data-expand]');
    if(expand){
      const id=expand.dataset.expand,s='#group-'+id;
      expand.click();eq(all(s+' .newsRow').length,number(s+' .count'));
      click(s+' [data-expand]');eq(all(s+' .newsRow').length,3);
    }
    const id=data.items[0].category;
    fill('#cat',id,'change');fill('#period','batch','change');
    eq(number('.resultTitle'),data.items.filter(x=>x.category===id&&x.first_seen===data.generated_at).length);
    nav('radar');note('#app',ed.modules.radar);
    eq(all('[data-topic]').length,9);
    for(const [id,x] of Object.entries(ed.topics)){
      click('[data-topic="'+id+'"]');note('#app',x);
      eq(all('#results .newsRow').length,Math.min(number('.resultTitle'),12),id+' radar');
    }
    click('[data-do="watch"]');note('#modal',ed.modules.watchlist);
    const company=one('[data-watch]').dataset.watch;
    click('[data-watch]');eq(one('#query').value,company);
    nav('compare');note('#comparison',ed.modules.benchmark);
    const cards=all('.mgp-card');
    eq(cards.length,12);eq(all('.mgp-link').length,12);
    for(const detail of all('.mgp-detail')){
      detail.querySelector('summary').click();eq(detail.open,true);
      eq(detail.querySelectorAll('dd').length,9);
      detail.querySelector('summary').click();
    }
    const brands=[...new Set(cards.map(n=>n.dataset.mgpVendor))];
    eq(brands.length,4);
    for(const brand of [...brands,'all']){
      click('[data-mgp-filter="'+brand+'"]');
      eq(cards.filter(n=>!n.hidden),cards.filter(n=>brand==='all'||n.dataset.mgpVendor===brand),brand);
    }
    const chosen=brands.map(k=>cards.find(n=>n.dataset.mgpVendor===k).querySelector('[data-mgp-pick]'));
    chosen.forEach(n=>n.click());eq(all('.mgp-grid input:disabled').length,8);
    click('.mgp-compare');
    for(let i=4;i>1;i--){
      eq(all('.mgp-selected thead th').length,i+1);
      eq(all('.mgp-selected tbody tr').length,9);
      if(i>2)click('[data-mgp-remove="'+chosen[i-1].dataset.mgpPick+'"]');
    }
    click('.mgp-reset');click('.mgp-switch');
    eq(all('.mgp-full tbody tr').length,12);
    eq(all('.mgp-full thead th').length,10);
    for(const k of ['home','company','archive','radar','compare']){
      nav(k);eq(all('#market,[id="stocks"]').length,0);
      assert(!all('h1,h2,h3').some(n=>/股票|股價/.test(n.textContent)));
    }
    eq(errors,[],'interaction errors');
    console.log(JSON.stringify({passed:checks,batch:data.generated_at,stamp:today+' '+clock,
      role_sources:sources,products:cards.length,archive_visible:counts,errors,requests}));
  }finally{dom.window.close();}
}
server.listen(0,'127.0.0.1',()=>test().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close()));
