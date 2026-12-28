'use strict';
// Offline smoke checks, run with Node alone. The DOM suite covers live interactions.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {Script} = require('node:vm');
const read = name => fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const html = read('index.html');
const src = Array.from(html.matchAll(/\b(?:src|href)=["'](?:\.\/)?(assets\/[^?"']+)/g), m => m[1]);
for(const file of ['dashboard.css','intelligence-engine.js','cdu-comparison.js','dashboard.js','mgc-logo-banner.png']){
  const name = 'assets/'+file;
  assert(src.includes(name), name+' missing from HTML');
  if(name.endsWith('.js')) new Script(read(name),{filename:name});
  else assert(fs.statSync(path.join(__dirname,'..',name)).size > 0, name+' empty');
}
for(const id of ['app','nav','modal','modalBody','openSearch','saved']) assert(html.includes('id="'+id+'"'),id);
assert.match(html,/<footer\b[^>]*>[\s\S]*?V3\.0[\s\S]*?<\/footer>/i);
assert.doesNotMatch(html,/id=["'](?:payload|profile|market)["']|intelligence-ui\.js|intelligence-v2\.css/);
const ui = read('assets/dashboard.js');
for(const token of ['config.json','data/news.json','source_generated_at','reviewed','ticker','data-insight','data-role','data-topic','data-catnote','data-days']){
  assert(ui.includes(token),token);
}
assert(!ui.includes('staged-news.json'),'never serve unreviewed data');
const E = require('../assets/intelligence-engine.js')();
const topics = ['ceo','sales','competitor','tech','factory','quality','si','standards'];
assert.deepEqual(E.topics.map(t=>t[0]).sort(),[...topics].sort());
assert.deepEqual(Object.keys(E.roles).sort(),['all','ceo','engineering','sales']);
assert.deepEqual([...E.roles.all].sort(),[...topics].sort());
for(const keys of Object.values(E.roles)) assert(keys.length && keys.every(k=>topics.includes(k)));
const t = Date.UTC(2025,0,1);
const item = (title, id, age=1) => ({title,link:'https://example.invalid/'+id,source:'OCP',
  published:new Date(t-age*3600000).toISOString(), category:'cooling_tech', tags:[]});
const lead = item('OCP CDU 3 MW 液冷泵浦可靠度與流量平衡',1);
const scored = E.rank(lead,t);
assert.equal(scored.priority,'P0');
assert.match(scored.grade,/待核/);
for(const key of E.roles.engineering) assert(scored.topics.includes(key),key);
assert(E.rank(item('AI 玩具 ETF 配息率',2),t).score < 40);
for(const published of ['invalid',new Date(t+1000).toISOString()]) assert(E.rank({...lead,published},t).score<40);
const input = [item('資料中心建廠',5,20),lead,{...lead},item(lead.title+'！',3,2),null,{}];
const original = JSON.stringify(input);
const group = E.group(input,t);
assert.equal(group.length,2);
assert.equal(group[0].link,lead.link);
assert.deepEqual(group[0].related.map(x=>x.link),[input[3].link]);
assert.equal(JSON.stringify(input),original,'group mutated input');
console.log(JSON.stringify({staticContract:'V3.0',topics:topics.length,engine:'passed'}));
