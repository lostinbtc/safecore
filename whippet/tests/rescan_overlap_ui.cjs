// Synthetic wallet with one selected asset and a delayed first scan.
const assert=require('node:assert/strict'),{chromium}=require('./browser-helper.cjs');
const E=require('../www/engine.js'),ethers=require('../www/assets/ethers.umd.min.js');
const vault=E.unprotected(require('crypto').webcrypto,E.recipe(ethers,'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about'));
(async()=>{
 const b=await chromium.launch();try{
 for(const failure of [false,true]){
  const c=await b.newContext({viewport:{width:360,height:800}}),p=await c.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await c.addInitScript(({vault,hidden,failure})=>{
   localStorage.setItem('whippet.dev.encrypted.v1',JSON.stringify(vault));
   localStorage.setItem('corevault.hidden-coins.v1',JSON.stringify(hidden));
   window.fetch=async()=>new Response('{}');window.WebSocket=class{constructor(){throw Error('External network prohibited')}};
   window.runs=[];window.confirmations=0;
   Object.defineProperty(window,'WalletNetwork',{configurable:true,set(N){Object.defineProperty(window,'WalletNetwork',{value:N});
    N.scan=async(coin,accounts,previous,opts)=>{
     runs.push([coin,!!opts.full,accounts.length]);
     if(runs.length===1){
      await new Promise(resolve=>window.release=resolve);
      if(failure)throw Error('Simulated initial failure');
     }
     return {coin,at:Date.now(),tip:500,complete:true,cached:false,confirmed:0n,unconfirmed:0n,everUsed:[],feeRate:100000n,rows:accounts.map(account=>({account,checked:true,history:[],utxos:[],confirmed:0n,unconfirmed:0n}))};
    };
    N.confirmation=async()=>{confirmations++;return {confirmations:0}};
   }});
  },{vault,failure,hidden:Object.keys(E.NETWORKS).filter(k=>k!=='pep')});
  await p.clock.install();await p.clock.pauseAt(new Date(Date.now()+150));await p.goto('http://localhost:8787/#wallet');
  await p.waitForFunction(()=>window.release);
  await p.locator('#rescan').click();
  await p.evaluate(()=>release());await p.locator('#rescan:enabled').waitFor();await p.locator('[data-sync=synced]').waitFor();
  assert.deepEqual(await p.evaluate(()=>runs),Array.from({length:failure?2:1},()=>['pep',true,200]),
   'Only a failed discovery needs a second full scan');
  await p.evaluate(()=>{const k='corevault.send-attempts.'+WalletLibrary.id(JSON.parse(localStorage.getItem('whippet.dev.encrypted.v1')));
  localStorage.setItem(k,JSON.stringify([{coin:'pep',status:'submitted',outpoints:['c'.repeat(64)+':0'],txid:'b'.repeat(64),refreshIndices:[0],at:Date.now()-86400000}]));});
  await p.locator('[data-nav=security]').click();await p.locator('#hide-balances').waitFor();
  await p.clock.runFor(60001);assert.ok(await p.evaluate(()=>confirmations)>0);
  await p.locator('[data-nav=wallet]').click();await p.locator('#header-add-coins').click();await p.locator('[data-show-coin=pep]').uncheck();
  await p.locator('[data-nav=wallet]').click();await p.locator('#coin-empty').waitFor();
  const count=await p.evaluate(()=>[runs.length,confirmations]);await p.clock.runFor(12001);
  assert.deepEqual(await p.evaluate(()=>[runs.length,confirmations]),count);
  await p.evaluate(()=>dispatchEvent(new Event('safecore-pause')));await p.clock.runFor(12001);
  await p.evaluate(()=>dispatchEvent(new Event('safecore-resume')));await p.locator('#coin-empty').waitFor();
  assert.deepEqual(await p.evaluate(()=>[runs.length,confirmations]),count);
  assert.deepEqual(errors,[]);await c.close();
 }
 console.log('PASS: Rescan joins completed discovery, retries failure and retires pending checks for removed coins.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
