// Real scan and fee selection against a disposable, empty chain.
const assert=require('node:assert/strict'),{chromium}=require('./browser-helper.cjs');
(async()=>{
 const b=await chromium.launch();try{
 const c=await b.newContext();await require('./empty_network.cjs')(c);
 const p=await c.newPage();await p.goto('http://localhost:8787/#wallet');
 const result=await p.evaluate(async()=>{
  const N=WalletNetwork,coin='btc',a=WalletEngine.receivePool(ethers,WalletEngine.recipe(ethers,'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about'),20).btc;
  const calls=[],ws=WebSocket.prototype.send;
  WebSocket.prototype.send=function(raw){const m=JSON.parse(raw);calls.push(m.method);if(m.method.includes('broadcast'))throw Error('Broadcast forbidden');return ws.call(this,raw)};
  const run=async(prev,options)=>{
   calls.length=0;const s=await N.scan(coin,a,prev,options);
   return [s,{display:!!s.displayOnly,fee:s.feeRate!==null,relay:calls.filter(k=>k.endsWith('relayfee')).length,estimate:calls.filter(k=>k.endsWith('estimatefee')).length}];
  };
  const hash=WalletTransactions.scriptHash;
  let hashes=0;
  WalletTransactions.scriptHash=(...args)=>{hashes++;return hash(...args)};
  const [first,initial]=await run(null,{full:true});
  const opening=hashes;
  const [view,passive]=await run(first,{passive:true});
  const warm=hashes-opening;
  let rejected=false;
  try{await N.spendable(view)}catch(e){rejected=e.message.includes('Refresh the fee')}
  const [,fresh]=await run(view,{});
  const [,manual]=await run(view,{full:true,passive:true});
  const [,verified]=await run(view,{verify:true,passive:true});
  const [,focused]=await run(view,{indices:[0],passive:true});
  const [,cache]=await run(N.decode(N.encode(view),coin,a),{passive:true});
  const tip=view.tip; view.tip=tip-1; const [,changedTip]=await run(view,{passive:true}); view.tip=tip;
  const [,sweep]=await run(view,{passive:true,sweep:true});
  N.closeCoin(coin);
  const [,reconnected]=await run(view,{passive:true});
  N.close();
  return {opening,warm,rejected,passive,initial,fresh,manual,verified,focused,cache,changedTip,sweep,reconnected};
 });
 assert.equal(result.opening,20);assert.equal(result.warm,0);
 assert.equal(result.rejected,true);assert.deepEqual(result.passive,{display:true,fee:false,relay:0,estimate:0});
 for(const key of ['initial','fresh','manual','verified','focused','cache','changedTip','sweep','reconnected'])assert.deepEqual(result[key],{display:false,fee:true,relay:1,estimate:1},key);
 console.log('PASS: passive views save fee calls, cannot spend and require fresh checks for Send, verification, sweep and reconnect.');
 }finally{await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1});
