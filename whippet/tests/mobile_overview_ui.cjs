// Exercise the shipped UI with an isolated fixture and six listed assets.
const assert=require('node:assert/strict'),{webcrypto}=require('node:crypto');
const {chromium}=require('./browser-helper.cjs'),E=require('../www/engine.js'),ethers=require('../www/assets/ethers.umd.min.js');
(async()=>{
 const browser=await chromium.launch();
 try{
  const context=await browser.newContext({viewport:{width:384,height:748},hasTouch:true,isMobile:true,colorScheme:'dark'});
  const p=await context.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  const recipe=E.recipe(ethers,'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about');
  const funds={btc:.03175,bch:.48,doge:1430.45,ltc:2.42,pep:1250000,rvn:2100};
  await context.addInitScript(({vault,funds,hidden})=>{
   localStorage.setItem('whippet.dev.encrypted.v1',JSON.stringify(vault));
   localStorage.setItem('corevault.hidden-coins.v1',JSON.stringify(hidden));
   window.fetch=async url=>{
    const values={bitcoin:82000,'bitcoin-cash':390,dogecoin:.15,litecoin:76,ravencoin:.023};
    if(String(url).includes('coingecko'))return new Response(JSON.stringify(Object.fromEntries(Object.entries(values).map(([id,usd])=>[id,{usd,last_updated_at:Math.floor(Date.now()/1000)}]))));
    if(String(url).includes('api.kraken.com'))return new Response(JSON.stringify({error:[],result:{PEPUSD:{c:['.00018']},USDTZUSD:{c:['1']}}}));
    throw Error('Unexpected network request');
   };
   window.fixtureCalls=[];
   window.WebSocket=class{constructor(){throw Error('Real network forbidden')}};
   Object.defineProperty(window,'WalletNetwork',{configurable:true,set(N){
    Object.defineProperty(window,'WalletNetwork',{value:N});
    N.scan=async(coin,accounts)=>{
     fixtureCalls.push(coin);
     if(window.holdDetail&&coin==='btc')await new Promise(resolve=>{window.finishRefresh=resolve;});
     const amount=BigInt(Math.round(funds[coin]*1e8));
     const history=coin==='btc'?[{tx_hash:'b'.repeat(64),height:800000},{tx_hash:'a'.repeat(64),height:0}]:[];
     return {coin,tip:800000,at:Date.now(),confirmed:amount,unconfirmed:0n,everUsed:[],feeRate:1000n,
      rows:accounts.map((account,i)=>({account,confirmed:i?0n:amount,unconfirmed:0n,history:i<2?history:[],utxos:[]}))};
    };
    N.spendable=async()=>[];N.client=()=>{throw Error('Broadcast forbidden')};
   }});
  },{vault:E.unprotected(webcrypto,recipe),funds,hidden:Object.keys(E.NETWORKS).filter(c=>!(c in funds))});
  await p.goto('http://localhost:8787/#wallet');
  await p.waitForFunction(()=>document.getElementById('wallet-worth')?.textContent.includes('3,462.49'));
  await p.evaluate(()=>document.fonts.ready);
  assert.equal(await p.locator('.mobile-brand img').getAttribute('src'),'assets/safecore.png');
  assert.equal(await p.locator('.holdings-note').count(),0);
  const shot=async name=>{if(process.env.SAFECORE_SCREEN_DIR)await p.screenshot({path:process.env.SAFECORE_SCREEN_DIR+'/'+name+'.png',fullPage:true});};
  for(const [width,height] of [[320,640],[360,720],[390,844],[384,748]]){
   await p.setViewportSize({width,height});
   const fit=await p.evaluate(()=>{
    const rect=s=>document.querySelector(s).getBoundingClientRect();
    const bottom=rect('.bottom-navigation').top;
    return {count:[...document.querySelectorAll('.holding-row')].filter(row=>row.getBoundingClientRect().bottom<=bottom&&row.getBoundingClientRect().height>=44).length,
     fits:document.documentElement.scrollHeight<=innerHeight&&document.documentElement.scrollWidth<=innerWidth,
     accessible:['#rescan','#balance-visibility','.overview-actions a:first-child','.overview-actions a:last-child'].every(s=>rect(s).height>=44&&rect(s).width>=44),
     clear:rect('#wallet-sync-status').bottom<=rect('.overview-actions').top&&rect('.worth-tools').bottom<=rect('#wallet-worth').top};
   });
   await shot('wallet-'+width);
   assert.deepEqual(fit,{count:6,fits:true,accessible:true,clear:true},'Wallet geometry at '+width+'×'+height);
  }
  await p.locator('#balance-visibility').tap();await p.locator('#wallet-worth .masked-balance').waitFor();
  assert.doesNotMatch(await p.locator('main').innerHTML(),/3,462\.49|0\.03175/);
  await p.locator('[data-overview-coin=btc]').tap();await p.locator('#asset-balance .masked-balance').waitFor();
  assert.equal(await p.locator('.asset-recent').count(),0);
  await p.locator('#balance-visibility').tap();await p.locator('#asset-back').tap();await p.locator('#wallet-worth').waitFor();
  assert.match(await p.locator('#wallet-worth').innerText(),/3,462\.49/);
  for(const route of ['send','receive']){
   await p.locator('.overview-actions a[href="#'+route+'"]').tap();
   await p.locator('[data-nav="'+route+'"].active').waitFor();
   assert.equal(await p.locator('#send-form,#address').count(),0,'Shortcut still requires an explicit coin');
   assert.equal(await p.locator('input[type=search],#coin-search').count(),0);
   assert.doesNotMatch(await p.locator('main').innerText(),/Choose (a coin|an asset)/i);
   for(const [width,height] of [[320,640],[384,748]]){
    await p.setViewportSize({width,height});
    await shot(route+'-'+width);
    const rows=await p.evaluate(()=>{
     const bottom=document.querySelector('.bottom-navigation').getBoundingClientRect().top;
     return [...document.querySelectorAll('button.holding-row')].filter(el=>el.getBoundingClientRect().height>=44&&el.getBoundingClientRect().bottom<=bottom&&el.scrollWidth<=el.clientWidth).length;
    });
    assert.equal(rows,6,route+' fits on '+width);
   }
   assert.equal(await p.locator('button.holding-row [data-sync=synced]').count(),6);
   await p.locator('#balance-visibility').tap();
   assert.doesNotMatch(await p.locator('main').innerHTML(),/0\.03175/);
   await p.locator('#balance-visibility').tap();
   if(route==='send'){
    await p.locator('[data-send-coin=btc]').tap();
    await p.locator('#send-address').waitFor();await shot('send-btc');
   }
   await p.locator('[data-nav=wallet]').tap();
  }
  await p.locator('[data-overview-coin=btc]').tap();await p.locator('#asset-balance').waitFor();await shot('detail');
  assert.equal(await p.locator('.asset-recent code').count(),2,'Repeated transactions across addresses are counted once');
  assert.match(await p.locator('.asset-recent > div').first().innerText(),/Pending/);
  await p.evaluate(()=>{window.holdDetail=true;fixtureCalls.length=0;});
  await p.locator('#asset-refresh').tap();
  await p.waitForFunction(()=>window.finishRefresh);
  assert.ok(await p.locator('#asset-refresh').isDisabled());
  assert.equal(await p.locator('#asset-sync-status').innerText(),'Syncing');
  assert.equal(await p.evaluate(()=>fixtureCalls.filter(c=>c==='btc').length),1);
  await p.evaluate(()=>{window.holdDetail=false;finishRefresh();});
  await p.locator('#asset-refresh:enabled').waitFor();
  assert.equal(await p.locator('#asset-sync-status').innerText(),'Synced');
  await p.locator('#asset-receive').tap();await p.locator('#address').waitFor();await shot('receive-btc');
  for(const route of ['activity','security']){
   await p.locator('[data-nav='+route+']').tap();await p.locator('[data-nav='+route+'].active').waitFor();await shot(route);
  }
  await p.locator('[data-nav=activity]').tap();
  await p.locator('.recent-tx').first().waitFor();
  assert.equal(await p.locator('.recent-tx').count(),2,'Recent deduplicates history from multiple addresses');
  assert.equal(await p.locator('.recent-heading').first().innerText(),'Pending');
  assert.match(await p.locator('.recent-tx summary').first().innerText(),/Awaiting confirmation/);
  await p.locator('#activity-coins').tap();
  await p.locator('[data-activity-coin=btc] summary').tap();await shot('by-coin');
  await p.locator('#activity-recent').tap();
  assert.equal(await p.locator('.recent-tx').count(),2,'Switching back to Recent repaints unchanged history');
  assert.equal(await p.locator('[data-activity-coin]').count(),0);
  await p.locator('[data-nav=security]').tap();
  await p.locator('[data-theme-choice=light]').tap();await p.locator('[data-nav=wallet]').tap();await p.locator('#wallet-worth').waitFor();
  await shot('light');assert.deepEqual(errors,[]);
  console.log('PASS: six listed assets clear navigation on 320–390px phones, original logo, privacy, explicit selection, wallet actions and theme.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
