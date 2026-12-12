// Public seed, fake clock and synthetic observations; no mainnet access.
const assert=require('node:assert/strict'),{webcrypto}=require('node:crypto');
const {chromium}=require('./browser-helper.cjs'),E=require('../www/engine.js'),ethers=require('../www/assets/ethers.umd.min.js');
(async()=>{const browser=await chromium.launch();try{
 const context=await browser.newContext({viewport:{width:390,height:844}});
 const vault=E.unprotected(webcrypto,E.recipe(ethers,'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about'));
 await context.addInitScript(vault=>{
  localStorage.setItem('whippet.dev.encrypted.v1',JSON.stringify(vault));
  window.__checks=[];
  const animate=Element.prototype.animate;
  Element.prototype.animate=function(...args){
    if(this.classList.contains('holding-refresh'))__checks.push(this.closest('[data-overview-coin]').dataset.overviewCoin);
    return animate.apply(this,args);
  };
  window.__calls={};window.__amounts={pep:100,wht:50};window.__writes=0;
  const write=Storage.prototype.setItem;
  Storage.prototype.setItem=function(k,v){if(k.startsWith('corevault.balance.'))__writes++;return write.call(this,k,v);};
  window.fetch=async()=>new Response('{}');window.WebSocket=class{constructor(){throw Error('Real network forbidden');}};
  Object.defineProperty(window,'WalletNetwork',{configurable:true,set(N){
   Object.defineProperty(window,'WalletNetwork',{value:N,configurable:true});
   N.onChange=fn=>{window.__notify=fn;};
   N.scan=async(coin,accounts)=>{
    __calls[coin]=(__calls[coin]||0)+1;
    const value=BigInt(__amounts[coin]||0)*100000000n;
    return {coin,tip:800000,at:Date.now(),confirmed:value,unconfirmed:0n,everUsed:value?[0]:[],feeRate:1000000n,
     rows:accounts.map((account,i)=>({account,confirmed:i?0n:value,unconfirmed:0n,history:[],utxos:[]}))};
   };
  }});
 },vault);
 const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.clock.install();await p.clock.pauseAt(new Date(Date.now()+100));
 await p.goto('http://localhost:8787/#wallet');
 await p.waitForFunction(()=>document.querySelector('[data-overview-coin=pep] .holding-balance')?.textContent==='100 PEP');
 await p.waitForFunction(()=>__writes===13);
 assert.equal(await p.locator('#simulate-refresh').count(),0,'Preview controls are opt-in');
 assert.equal(await p.evaluate(()=>new Set(__checks).size),13,'Each completed discovery signals its own row');
 await p.evaluate(()=>{
  __checks.length=0;
  window.__row=document.querySelector('[data-overview-coin=pep]');window.__rescan=document.getElementById('rescan');
  __row.focus();window.__mutations=0;new MutationObserver(r=>__mutations+=r.length).observe(document.getElementById('main'),{subtree:true,childList:true,characterData:true,attributes:true});
  window.__baseline={writes:__writes,calls:__calls.pep};
 });
 await p.clock.runFor(4001);await p.waitForFunction(()=>__calls.pep>__baseline.calls);
 assert.equal(await p.evaluate(()=>__writes),await p.evaluate(()=>__baseline.writes),'Unchanged polls do not rewrite caches');
 assert.equal(await p.evaluate(()=>__mutations),0,'Unchanged overview causes no DOM mutations');
 assert.deepEqual(await p.evaluate(()=>__checks),[],'Quiet polls do not pulse');
 assert.equal(await p.evaluate(()=>document.activeElement===__row&&document.getElementById('rescan')===__rescan),true);
 // A server push bypasses waiting for the next periodic cycle. Publication
 // retains the existing fresh matching-observation guard, not an extra UI delay.
 await p.evaluate(()=>{__amounts.pep=101;__notify('pep');__baseline.calls=__calls.pep;});
 await p.clock.runFor(251);await p.waitForFunction(()=>__calls.pep>__baseline.calls);
 assert.equal(await p.locator('[data-overview-coin=pep] .holding-balance').innerText(),'100 PEP');
 assert.deepEqual(await p.evaluate(()=>__checks),[],'An unsettled change cannot signal completion');
 await p.clock.runFor(4001);
 await p.waitForFunction(()=>document.querySelector('[data-overview-coin=pep] .holding-balance').textContent==='101 PEP');
 assert.equal(await p.evaluate(()=>document.querySelector('[data-overview-coin=pep]')===__row),true,'Changed balance patches the same row');
 assert.equal(await p.evaluate(()=>__writes>__baseline.writes),true,'Deposit is persisted immediately on publication');
 assert.deepEqual(await p.evaluate(()=>__checks),['pep'],'Only the changed row signals');
 // Hide WHT from the overview: used/hidden assets still receive fallback polls.
 await p.locator('#header-add-coins').click();await p.locator('[data-show-coin=wht]').uncheck();await p.locator('[data-nav=wallet]').click();
 await p.evaluate(()=>{__amounts.wht=51;window.__whtCalls=__calls.wht;});
 for(let i=0;i<3;i++)await p.clock.runFor(4001);
 assert.ok(await p.evaluate(()=>__calls.wht>__whtCalls));
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('corevault.balance.'+WalletLibrary.id(JSON.parse(localStorage.getItem('whippet.dev.encrypted.v1')))+'.wht')).confirmed),'5100000000');
 assert.equal(await p.locator('[data-overview-coin=wht]').count(),0);
 // Use natural content height: a short list must fit without a scrollbar;
 // a long list or short viewport must remain scrollable, never clipped.
 await p.locator('#header-add-coins').click();
 await p.locator('[data-show-coin=bel]').waitFor();
 const selectable=await p.locator('[data-show-coin]').evaluateAll(rows=>rows.map(row=>row.dataset.showCoin));
 assert.equal(selectable.length,13,'Wait for the complete Add coins screen before changing the fixture selection');
 for(const coin of selectable){
  const choice=p.locator(`[data-show-coin=${coin}]`);
  await choice.setChecked(['pep','doge','ltc','shic','wht','btc'].includes(coin));
 }
 await p.locator('[data-nav=wallet]').click();await p.locator('.holdings').waitFor();
 assert.deepEqual(await p.locator('[data-overview-coin]').evaluateAll(rows=>rows.map(row=>row.dataset.overviewCoin)),['btc','doge','ltc','pep','shic','wht'],'Measure exactly the six intended assets');
 for(const height of [700,780,844]){
  await p.setViewportSize({width:390,height});
  const layout=await p.evaluate(()=>({viewport:innerHeight,page:document.documentElement.scrollHeight,parts:Object.fromEntries(['.topbar','#main','.holdings','.overview-actions','.app-footer','.app-shell'].map(s=>[s,document.querySelector(s).getBoundingClientRect().height])),rows:document.querySelectorAll('[data-overview-coin]').length}));
  assert.ok(layout.page<=height,'Six assets fit without forced scrolling: '+JSON.stringify(layout));
 }
 await p.setViewportSize({width:390,height:420});
 assert.equal(await p.evaluate(()=>document.documentElement.scrollHeight>innerHeight),true,'Small screens retain scrolling');
 await p.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));
 const last=await p.locator('[data-overview-coin]').last().boundingBox(),rescan=await p.locator('#rescan').boundingBox();
 assert.ok(last.y+last.height<=rescan.y,'Last asset can scroll clear of fixed controls');
 await p.setViewportSize({width:390,height:844});
 await p.locator('#header-add-coins').click();
 await p.locator('[data-show-coin=bel]').waitFor();
 for(const coin of selectable){
  await p.locator(`[data-show-coin=${coin}]`).check();
 }
 await p.locator('[data-nav=wallet]').click();await p.locator('.holdings').waitFor();
 assert.equal(await p.locator('[data-overview-coin]').count(),13,'Long-list check contains all thirteen normal assets');
 assert.equal(await p.evaluate(()=>document.documentElement.scrollHeight>innerHeight),true,'Long asset lists retain scrolling');
 await p.goto('http://localhost:8787/?simulate=1#wallet');
 // A reload can start from cached totals that differ from this new fixture.
 await p.locator('#simulate-refresh').waitFor();
 await p.clock.runFor(4100);
 await p.waitForFunction(()=>document.querySelector('#wallet-sync-status').innerText==='Balances synced');
 const before=await p.evaluate(()=>{__checks.length=0;return [JSON.stringify(__calls),__writes,document.querySelector('.holdings').innerText];});
 await p.locator('#simulate-refresh').click();
 assert.deepEqual(await p.evaluate(()=>__checks),['bel']);
 assert.deepEqual(await p.evaluate(()=>[JSON.stringify(__calls),__writes,document.querySelector('.holdings').innerText]),before);
 assert.deepEqual(errors,[]);
 console.log('PASS: stable overview nodes/focus, no unchanged DOM or cache writes, push and fallback deposits, hidden-asset monitoring.');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
