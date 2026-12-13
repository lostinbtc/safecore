// Disposable wallet and synthetic wire transactions. No public server or broadcast.
const assert=require('node:assert/strict'),{webcrypto}=require('node:crypto');
const {chromium}=require('./browser-helper.cjs'),E=require('../www/engine.js'),T=require('../www/transactions.js');
const ethers=require('../www/assets/ethers.umd.min.js');
const recipe=E.recipe(ethers,'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about');
const account=E.accounts(ethers,recipe),now=Date.UTC(2026,11,12,18),data={};
function add(coin,when,units,parent,change){
 const chain=data[coin]??={history:[],times:{},raw:{}};
 const height=10000-chain.history.length;
 const ours=T.script(coin,account[coin].address);
 const outputs=parent?[{script:'76a914'+'ab'.repeat(20)+'88ac',value:units},{script:ours,value:change}]:[{script:ours,value:units}];
 const raw=ethers.utils.hexlify(T.serialize({version:1,inputs:[{txid:parent||'ab'.repeat(32),pos:0}],outputs,locktime:height})).slice(2);
 const id=T.parse(raw,coin).txid;
 chain.history.push({tx_hash:id,height});chain.raw[id]=raw;chain.times[height]=Date.parse(when)/1000;
 return id;
}
add('btc','2026-12-12T10:32Z',250000n);
const doge=add('doge','2026-12-07T11:00Z',500n*T.COIN);
const payment=add('doge','2026-12-12T09:14Z',180n*T.COIN,doge,31999000000n);
add('pep','2026-12-11T14:50Z',125000n*T.COIN);
add('ltc','2026-12-11T13:08Z',82000000n);
const rvn=add('rvn','2026-12-05T09:00Z',1000n*T.COIN);
add('rvn','2026-12-11T10:22Z',250n*T.COIN,rvn,74999000000n);
add('bch','2026-12-10T08:01Z',12345678n);
for(let day=9;day>=1;day--)add('btc','2026-12-0'+day+'T14:00Z',BigInt(day)*10000n);
// Mining heights are independent. Each network reports newest at its highest height.
for(const coin of ['rvn','doge']){
 const chain=data[coin];chain.history.reverse();
 [chain.history[0].height,chain.history[1].height]=[10000,9999];
 [chain.times[10000],chain.times[9999]]=[chain.times[9999],chain.times[10000]];
}
(async()=>{
 const browser=await chromium.launch();
 try{
  const context=await browser.newContext({viewport:{width:384,height:748},timezoneId:'UTC',hasTouch:true,isMobile:true});
  await context.addInitScript(({vault,hidden,data})=>{
   localStorage.setItem('whippet.dev.encrypted.v1',JSON.stringify(vault));
   localStorage.setItem('corevault.hidden-coins.v1',JSON.stringify(hidden));
   window.WebSocket=class{constructor(){throw Error('No sockets');}};
   window.fetch=async url=>{
    if(url.includes('kraken'))return new Response(JSON.stringify({error:[],result:{PEPUSD:{c:['.00018']},USDTZUSD:{c:['1']}}}));
    if(!url.includes('coingecko'))throw Error('Unexpected request');
    const usd={bitcoin:82000,'bitcoin-cash':390,dogecoin:.15,litecoin:76,ravencoin:.023};
    return new Response(JSON.stringify(Object.fromEntries(Object.entries(usd).map(([id,value])=>[id,{usd:value,last_updated_at:Date.now()/1000|0}]))));
   };
   window.calls=[];
   Object.defineProperty(window,'WalletNetwork',{configurable:true,set(N){
    Object.defineProperty(window,'WalletNetwork',{value:N});
    const readers={};
    N.activityReader=({coin})=>readers[coin]??={
     time:async tx=>{calls.push(coin+'-height-'+tx.height);return data[coin].times[tx.height];},
     transaction:async id=>{calls.push(coin+'-tx-'+id);return data[coin].raw[id];}
    };
    N.scan=async(coin,accounts)=>({coin,tip:10050,at:Date.now(),confirmed:0n,unconfirmed:0n,everUsed:[0],feeRate:1000n,
     rows:accounts.map((account,i)=>({account,confirmed:0n,unconfirmed:0n,history:i?[]:data[coin].history,utxos:[]}))});
   }});
  },{data,hidden:Object.keys(E.NETWORKS).filter(c=>!data[c]),vault:E.unprotected(webcrypto,recipe)});
  const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.clock.install({time:new Date(now)});await p.clock.pauseAt(new Date(now+1000));
  await p.goto('http://localhost:8787/#wallet');await p.locator('[data-overview-coin=btc] [data-sync=synced]').waitFor();
  assert.equal(await p.evaluate(()=>calls.length),0);
  await p.locator('[data-nav=activity]').click();
  await p.waitForFunction(()=>document.querySelectorAll('.recent-tx').length===10&&document.querySelectorAll('.transfer-icon:is([data-kind=sent],[data-kind=received])').length===10);
  const list=p.locator('#recent-list');
  assert.deepEqual(await list.locator('.transfer-name strong').evaluateAll(r=>r.slice(0,5).map(el=>el.textContent)),['Received BTC','Sent DOGE','Received PEP','Received LTC','Sent RVN']);
  assert.equal(await list.locator('.recent-heading').first().innerText(),'Today');
  assert.equal(await list.locator('.recent-heading').nth(1).innerText(),'Yesterday');
  assert.match(await list.locator('.recent-tx').first().innerText(),/10:32 AM/);
  assert.match(await list.locator('.transfer-value strong').first().innerText(),/\+0\.0025 BTC/);
  assert.match(await list.innerText(),/205\.00 USDT/);
  assert.match(await list.innerText(),/−180 DOGE/);
  assert.doesNotMatch(await list.innerText(),/confirmations|All coins|Newest per coin/);
  assert.equal(await p.locator('.activity-filters,[data-activity-filter]').count(),0);
  const reads=await p.evaluate(()=>calls);
  assert.equal(new Set(reads).size,reads.length,'One fetch per transaction and block');
  assert.ok(!reads.includes('btc-height-9991'),'Older history is loaded on demand');
  await p.clock.runFor(12001);
  assert.deepEqual(await p.evaluate(()=>calls),reads,'Quiet polls reuse recent details');
  await p.evaluate(()=>document.fonts.ready);
  for(const [width,height] of [[320,640],[384,748],[384,832],[430,932]]){
   await p.setViewportSize({width,height});
   for(const theme of ['dark','light']){
    await p.evaluate(v=>document.documentElement.dataset.theme=v,theme);
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    if(process.env.SAFECORE_SCREEN_DIR)await p.screenshot({path:process.env.SAFECORE_SCREEN_DIR+'/recent-'+theme+'-'+width+'x'+height+'.png'});
   }
  }
  const sent=list.locator('[data-tx-coin=doge]').first();
  await sent.locator('summary').click();assert.equal(await sent.locator('code').innerText(),payment);
  assert.match(await sent.innerText(),/Network fee · 0.01 DOGE/);
  await p.locator('#balance-visibility').click();
  assert.doesNotMatch(await list.innerHTML(),/205\.00 USDT|180 DOGE|0\.0025 BTC|0\.01 DOGE/);
  await p.locator('#balance-visibility').click();await p.locator('#more-activity').click();
  await p.waitForFunction(()=>document.querySelectorAll('.recent-tx').length===17&&!document.querySelector('#recent-list').innerText.includes('Loading'));
  assert.equal(await sent.getAttribute('open'),'');
  assert.deepEqual(errors,[]);console.log('PASS: cross-chain dates, change, verified amounts, paging, privacy, phone widths, and no repeat reads.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
