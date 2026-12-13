// Public seed, fake clock and synthetic observations; no mainnet access.
const assert=require('node:assert/strict'),{webcrypto}=require('node:crypto');
const {chromium}=require('./browser-helper.cjs'),E=require('../www/engine.js'),ethers=require('../www/assets/ethers.umd.min.js');
(async()=>{const browser=await chromium.launch();try{
 const context=await browser.newContext({viewport:{width:390,height:844},colorScheme:'dark'});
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
   N.scan=async(coin,accounts,previous,options)=>{
    if(options.full)(window.__full??=[]).push(coin);
    if(options.full&&window.__step)await new Promise(resolve=>{window.__release=resolve;});
    __calls[coin]=(__calls[coin]||0)+1;
    if(window.__fail===coin)throw Error('Offline fixture');
    if(window.__stall)return new Promise(()=>{});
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
 const pep=p.locator('[data-overview-coin=pep]'),marker=pep.locator('.holding-refresh');
 const summary=p.locator('#wallet-sync-status');
 await p.locator('.holding-refresh[data-sync=synced]').first().waitFor();
 assert.equal(await p.locator('.holding-refresh[data-sync=synced]').count(),13);
 assert.match(await pep.getAttribute('aria-label'),/Synced/);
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
 assert.equal(await marker.getAttribute('data-sync'),'syncing');
 assert.equal(await marker.evaluate(el=>getComputedStyle(el,'::before').animationName),'balance-spin');
 assert.equal(await summary.innerText(),'Syncing…');
 assert.equal(await p.locator('.holding-refresh[data-sync=synced]').count(),12);
 assert.deepEqual(await p.evaluate(()=>__checks),[],'An unsettled change cannot signal completion');
 await p.clock.runFor(4001);
 await p.waitForFunction(()=>document.querySelector('[data-overview-coin=pep] .holding-balance').textContent==='101 PEP');
 assert.equal(await p.evaluate(()=>document.querySelector('[data-overview-coin=pep]')===__row),true,'Changed balance patches the same row');
 assert.equal(await p.evaluate(()=>__writes>__baseline.writes),true,'Deposit is persisted immediately on publication');
 assert.deepEqual(await p.evaluate(()=>__checks),['pep'],'Only the changed row signals');
 assert.equal(await marker.getAttribute('data-sync'),'synced');
 // Fail the connection while the initial full-size check is still visible.
 await marker.evaluate(el=>{const [a]=el.getAnimations();a.pause();a.currentTime=100;});
 assert.equal((await marker.boundingBox()).width,15);
 const next=p.locator('[data-overview-coin=rvn]');
 const y=(await next.boundingBox()).y;
 await p.evaluate(()=>{__fail='pep';__notify('pep');});
 await p.clock.runFor(251);
 assert.equal(await marker.getAttribute('data-sync'),'unsynced');
 assert.equal(await pep.locator('.sync-warning').innerText(),'Not synced');
 assert.ok(Math.abs((await marker.boundingBox()).width-8)<.25,'A disconnect immediately shrinks the marker');
 const red=await marker.evaluate(el=>getComputedStyle(el).backgroundColor);
 assert.equal(red,'rgb(255, 99, 105)');
 assert.equal(await summary.evaluate(el=>getComputedStyle(el).color),'rgb(255, 173, 180)','Light red text contrasts with the dark wallet card');
 assert.equal(await pep.locator('.sync-warning').evaluate(el=>getComputedStyle(el).color),red);
 assert.match(await pep.getAttribute('aria-label'),/Not synced/);
 assert.equal(await pep.locator('.holding-balance').innerText(),'101 PEP');
 assert.equal(await summary.innerText(),'Sync incomplete');
 assert.equal(await p.locator('.holding-refresh[data-sync=synced]').count(),12);
 assert.equal((await next.boundingBox()).y,y,'A failed refresh does not shift adjacent assets');
 await p.evaluate(()=>{__fail=null;__notify('pep');});await p.clock.runFor(251);
 assert.equal(await marker.getAttribute('data-sync'),'synced');
 assert.equal(await pep.locator('.sync-warning').count(),0);
 assert.equal(await summary.innerText(),'Balances synced');
 await context.setOffline(true);
 await p.waitForFunction(()=>document.querySelectorAll('[data-sync=unsynced]').length===13);
 await context.setOffline(false);
 await p.waitForFunction(()=>navigator.onLine);
 assert.equal(await summary.innerText(),'Sync incomplete','Reconnect alone cannot restore an old check');
 await p.clock.runFor(4100);
 assert.equal(await summary.innerText(),'Balances synced');
 // Hold each full scan so the current coin is visible between replies.
 await p.evaluate(()=>{window.__step=true;__checks.length=0;});
 const rescan=p.locator('#rescan');
 await rescan.click();
 await p.locator('[data-overview-coin=bel] [data-sync=syncing]').waitFor();
 assert.equal(await summary.innerText(),'Rescanning BELLS…');
 assert.equal(await rescan.innerText(),'Rescanning BELLS · 1/13');
 assert.equal(await rescan.isDisabled(),true);
 assert.equal(await p.locator('[data-sync=synced]').count(),12);
 await p.evaluate(()=>__release());
 await p.locator('[data-overview-coin=btc] [data-sync=syncing]').waitFor();
 assert.equal(await rescan.innerText(),'Rescanning BTC · 2/13');
 assert.deepEqual(await p.evaluate(()=>__checks),['bel'],'Only a completed rescan highlights a check');
 await p.locator('[data-overview-coin=btc]').click();
 await p.locator('#asset-sync-status').waitFor();
 assert.equal(await p.locator('#asset-sync-status').innerText(),'Syncing');
 await p.evaluate(()=>__release());
 await p.waitForFunction(()=>document.querySelector('#asset-sync-status').innerText==='Synced');
 await p.locator('#asset-back').click();
 await p.locator('[data-overview-coin=bch] [data-sync=syncing]').waitFor();
 await p.evaluate(()=>{__fail='bch';__step=false;__release();});
 await p.locator('#rescan:enabled').waitFor();
 assert.equal(await rescan.innerText(),'Rescan');
 assert.equal(await summary.innerText(),'Sync incomplete');
 assert.equal(await p.locator('[data-overview-coin=bch] .sync-warning').innerText(),'Not synced');
 assert.equal(await p.locator('[data-sync=synced]').count(),12);
 assert.match(await p.locator('#toast').textContent(),/Rescan incomplete/);
 await p.evaluate(()=>{__fail=null;__notify('bch');});await p.clock.runFor(251);
 assert.equal(await summary.innerText(),'Balances synced');
 // Editing the list also prunes coins waiting behind the current manual check.
 await p.evaluate(()=>{__step=true;__full.length=0;});
 await rescan.click();
 await p.locator('[data-overview-coin=bel] [data-sync=syncing]').waitFor();
 await p.locator('#header-add-coins').click();await p.locator('[data-show-coin=wht]').uncheck();await p.locator('[data-nav=wallet]').click();
 assert.equal(await rescan.innerText(),'Rescanning BELLS · 1/12');
 await p.evaluate(()=>{__step=false;});
 await p.locator('#header-add-coins').click();await p.locator('[data-show-coin=wht]').check();await p.locator('[data-nav=wallet]').click();
 await p.evaluate(()=>__release());
 await p.locator('#rescan:enabled').waitFor();
 assert.deepEqual(await p.evaluate(()=>__full.slice(0,2)),['bel','wht']);
 assert.equal(await p.evaluate(()=>__full.filter(c=>c==='wht').length),1,'Re-add starts discovery once, outside the existing queue');
 // Removing a funded asset must stop automatic checks, pushes and manual rescans.
 await p.locator('#header-add-coins').click();await p.locator('[data-show-coin=wht]').uncheck();await p.locator('[data-nav=wallet]').click();
 await p.evaluate(()=>{__amounts.wht=51;window.__whtCalls=__calls.wht;__notify('wht');});
 for(let i=0;i<3;i++)await p.clock.runFor(4001);
 assert.equal(await p.evaluate(()=>__calls.wht),await p.evaluate(()=>__whtCalls));
 await p.evaluate(()=>{__full.length=0;});await rescan.click();await p.locator('#rescan:enabled').waitFor();
 assert.equal(await p.evaluate(()=>__full.length),12);
 assert.equal(await p.evaluate(()=>__full.includes('wht')),false);
 assert.equal(await p.evaluate(()=>__calls.wht),await p.evaluate(()=>__whtCalls));
 const cachedWht=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('corevault.balance.'+WalletLibrary.id(JSON.parse(localStorage.getItem('whippet.dev.encrypted.v1')))+'.wht')).confirmed);
 assert.equal(await cachedWht(),'5000000000','Hiding keeps the existing disk cache unchanged');
 assert.equal(await p.locator('[data-overview-coin=wht]').count(),0);
 await p.evaluate(()=>{__full.length=0;});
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
 assert.deepEqual(await p.evaluate(()=>__full),['wht'],'Only the re-added asset restarts discovery');
 assert.deepEqual(await p.locator('[data-overview-coin]').evaluateAll(rows=>rows.map(row=>row.dataset.overviewCoin)),['btc','doge','ltc','pep','shic','wht'],'Measure exactly the six intended assets');
 const wht=p.locator('[data-overview-coin=wht] .holding-balance');
 assert.equal(await wht.innerText(),'50 WHT','The first changed observation still needs a fresh match');
 // Fake time drives the polls. The real Web Lock and the subsequent UI refresh
 // can finish later. Hold the lock to make that ordering deterministic in CI.
 await p.evaluate(()=>new Promise(ready=>{
  void navigator.locks.request('corevault-wallet-storage',()=>new Promise(release=>{window.__releaseStore=release;ready();}));
 }));
 try{
  await p.clock.runFor(4100);
  assert.ok(await p.evaluate(()=>__calls.wht>=__whtCalls+2),'Re-adding the asset must get a fresh matching read');
  assert.equal(await cachedWht(),'5000000000','The write waits for the wallet lock');
 }finally{await p.evaluate(()=>__releaseStore());}
 await wht.filter({hasText:'51 WHT'}).waitFor({timeout:5000});
 assert.equal(await wht.innerText(),'51 WHT');
 assert.equal(await cachedWht(),'5100000000','The confirmed balance is also persisted');
 for(const height of [700,780,844]){
  await p.setViewportSize({width:390,height});
  const layout=await p.evaluate(()=>({viewport:innerHeight,page:document.documentElement.scrollHeight,parts:Object.fromEntries(['.topbar','#main','.holdings','.overview-actions','.app-footer','.app-shell'].map(s=>[s,document.querySelector(s).getBoundingClientRect().height])),rows:document.querySelectorAll('[data-overview-coin]').length}));
  assert.ok(layout.page<=height,'Six assets fit without forced scrolling: '+JSON.stringify(layout));
 }
 await p.setViewportSize({width:390,height:420});
 assert.equal(await p.evaluate(()=>document.documentElement.scrollHeight>innerHeight),true,'Small screens retain scrolling');
 await p.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));
 const last=await p.locator('[data-overview-coin]').last().boundingBox(),navBox=await p.locator('.bottom-navigation').boundingBox();
 assert.ok(last.y+last.height<=navBox.y,'Last asset can scroll clear of fixed controls');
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
 // Publication precedes the serialized cache write. Measure the simulator
 // only after the last queued startup write has released the wallet lock.
 await p.evaluate(()=>navigator.locks.request('corevault-wallet-storage',()=>{}));
 const before=await p.evaluate(()=>{__checks.length=0;return [JSON.stringify(__calls),__writes,document.querySelector('.holdings').innerText];});
 await p.locator('#simulate-refresh').click();
 const demo=p.locator('[data-overview-coin=bel] .holding-refresh');
 assert.equal(await demo.getAttribute('data-sync'),'syncing');
 assert.equal(await summary.innerText(),'Syncing…');
 await p.clock.runFor(1001);
 assert.equal(await demo.getAttribute('data-sync'),'synced');
 assert.equal(await summary.innerText(),'Balances synced');
 assert.deepEqual(await p.evaluate(()=>__checks),['bel']);
 // Web Animations runs on a separate timeline from the synthetic poll clock.
 const sizes=await demo.evaluate(el=>{
   const [animation]=el.getAnimations();
   animation.pause();animation.currentTime=2999;
   const full=el.getBoundingClientRect().width;
   animation.finish();
   return [full,el.getBoundingClientRect().width];
 });
 assert.equal(sizes[0],15,'A newly verified asset keeps its full check for three seconds');
 assert.ok(Math.abs(sizes[1]-8)<.25,'The steady check occupies about half the diameter');
 assert.deepEqual(await p.evaluate(()=>[JSON.stringify(__calls),__writes,document.querySelector('.holdings').innerText]),before);
 await p.emulateMedia({reducedMotion:'reduce'});
 await p.locator('#simulate-refresh').click();
 const reduced=p.locator('.holding-refresh[data-sync=syncing]');
 assert.equal(await reduced.evaluate(el=>getComputedStyle(el,'::before').animationName),'none');
 await p.clock.runFor(1001);
 assert.deepEqual(await p.evaluate(()=>__checks),['bel'],'No transition with reduced motion');
 assert.ok(Math.abs((await p.locator('[data-overview-coin=btc] .holding-refresh').boundingBox()).width-8)<.25);
 await p.evaluate(()=>{window.__stall=true;});
 await p.clock.runFor(52000);
 assert.equal(await summary.innerText(),'Sync incomplete','Stalled network reads retire expired checks');
 assert.equal(await p.locator('[data-sync=unsynced]').count(),13);
 assert.deepEqual(errors,[]);
 console.log('PASS: stable overview nodes/focus, no unchanged DOM or cache writes, push and fallback deposits, selection-scoped discovery and rescan.');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
