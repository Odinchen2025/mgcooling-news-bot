// Integration test for reviewed local fixtures, without external requests. Requires jsdom 26.
const {JSDOM, VirtualConsole, ResourceLoader} = require('jsdom');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const root=path.resolve(__dirname,'..');
const payload=fs.readFileSync(process.argv[2]||path.join(root,'data/news.json'));
const data=JSON.parse(payload), ed=data.editorial;
const files = new Set(['index.html','config.json','assets/intelligence-ui.js','assets/intelligence-v2.css',
  'assets/intelligence-engine.js','assets/mgc-logo-banner.png']);
const server=http.createServer((req,res)=>{
  const name=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
  if(name==='data/news.json')return res.end(payload);
  if(!files.has(name)){res.writeHead(404);return res.end();}
  const type={html:'text/html; charset=utf-8',css:'text/css',js:'application/javascript',json:'application/json',png:'image/png'};
  res.setHeader('content-type',type[name.split('.').pop()]);
  res.end(fs.readFileSync(path.join(root,name)));
});
const errors=[], requests=[];
let checks=0;
const ok=(v,msg)=>{assert(v,msg);checks++};
async function test(){
  const url='http://127.0.0.1:'+server.address().port+'/';
  const vc=new VirtualConsole();
  for(const type of ['jsdomError','error'])vc.on(type,(...a)=>errors.push(a.join(' ')));
  class Local extends ResourceLoader{
    fetch(u,options){if(u.startsWith("https://fonts.googleapis.com/"))return null;assert(u.startsWith(url),new URL(u).hostname);return super.fetch(u,options)}
  }
  const dom=await JSDOM.fromURL(url,{resources:new Local(),runScripts:'dangerously',virtualConsole:vc,
    beforeParse(w){
      w.HTMLElement.prototype.scrollIntoView=()=>{};
      w.fetch=(s)=>{const uri=new URL(s,url);assert(uri.href.startsWith(url));requests.push(uri.pathname);return fetch(uri)};
    }});
  try{
    const win=dom.window, d=win.document, $=s=>d.querySelector(s), all=s=>[...d.querySelectorAll(s)];
    for(let i=0;i<100&&!$('#decision .v23-lead');i++)await new Promise(r=>setTimeout(r,50));
    ok(!errors.length,errors.join(' / '));
    ok(requests.sort().join(',')==='/config.json,/data/news.json','only production paths');
    const tw=new Date(Date.parse(data.generated_at)+8*3600000).toISOString();
    ok($('#stamp').textContent.includes(tw.slice(0,10).replaceAll('-','/'))&&$('#stamp').textContent.includes(tw.slice(11,16))&&$('#stamp').textContent.includes('新增 '+data.new_count+' 則'),'timestamp');
    ok($('#intelligence-v2').firstElementChild.id==='spot'&&!$('#spot').hidden,'company first');
    ok($('#spot .v22-ai p').textContent===ed.modules.company.summary,'company summary');
    ok(all('#spot-news a').length===3,'company articles');
    $('#spot-more').click();ok(all('#spot-news a').length===data.official_news.length,'expand company news');$('#spot-more').click();
    let sources={};
    for(const id of ['ceo','sales','engineering','all']){
      $('.v23-role[data-role="'+id+'"]').click();
      ok($('#decision .v23-lead h3').textContent===ed.roles[id].headline,id+' headline');
      ok(all('.v23-action').length===3,id+' actions');
      const names=all('#decision .v23-insight h3').map(n=>n.textContent);
      ok(names.length===ed.roles[id].insight_titles.length&&names.every(n=>ed.roles[id].insight_titles.includes(n)),id+' insights');
      $('#decision .v23-source-list summary').click();
      const urls=all('#decision .v23-source-list[open] a').map(n=>n.href);
      sources[id]=urls.length;
      ok(urls.length===ed.roles[id].sources.length&&ed.roles[id].sources.every(s=>urls.includes(new URL(s.url).href)),id+' refs');
    }
    ok(all('.v22-topic-card').length===8,'topics');
    for(const id of Object.keys(ed.topics)){
      $('.v22-topic-card[data-topic="'+id+'"] button').click();
      ok($('#topic-feed .v22-ai p').textContent===ed.topics[id].summary,'topic '+id);
    }
    $('.v23-role[data-role="all"]').click();
    ok(all('#news-radar .v2-card a').length>0&&all('#news-radar .v22-ai a').length===ed.modules.radar.sources.length,'radar');
    let cards=all('.v24-product');
    ok(cards.length===12&&all('.v24-vendor').length===4,'product total');
    for(const card of cards){
      card.click();
      const spec=card.closest('.v24-vendor').querySelector('.v24-vendor-detail[open] tbody tr');
      ok(spec&&spec.cells.length===10&&spec.cells[0].textContent.includes(card.querySelector('.v24-product-name').textContent),'specific product details');
      card.click();
    }
    $('.v24-comparison summary').click();ok(all('.v24-comparison[open] tbody tr').length===12,'comparison');
    const categoryCards=all('.v22-archive-card'), counts={};
    ok(categoryCards.length===data.categories.length,'archive');
    for(const card of categoryCards){
      const k=card.dataset.category;
      ok(card.querySelector('.v22-ai p').textContent===ed.categories[k].summary,k+' summary');
      const top=card.querySelectorAll(':scope > .v22-archive-item').length;
      counts[k]=top;
      ok(top===Math.min(3,card.querySelectorAll('.v22-archive-item').length),k+' top three');
    }
    ok(!$('#market')&&!all('h2,h3').some(n=>/股價|股票/.test(n.textContent)),'stock panel');
    const search=$('.v2-search');search.value='NVIDIA';search.dispatchEvent(new win.Event('input'));
    ok(all('#topic-feed .v2-card').length>0,'search');
    ok(!errors.length,errors.join('\n'));
    console.log(JSON.stringify({passed:checks,batch:data.generated_at,stamp:$('#stamp').textContent,
      role_sources:sources,products:cards.length,archive_visible:counts,errors,requests}));
  }finally{dom.window.close()}
}
server.listen(0,'127.0.0.1',()=>test().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close()));
