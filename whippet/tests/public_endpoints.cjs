// Opt-in read-only public endpoint probe. Public fixtures only; never broadcasts.
const assert=require('node:assert/strict');
const {chromium}=require('./browser-helper.cjs');
// Probe each configured service in isolation. A healthy backup must never
// hide a failed primary, and this mode never creates addresses or a wallet.
async function checkPublishedServers(page){
  const services=await page.evaluate(()=>Object.entries(WalletNetwork.CONFIG)
    .flatMap(([coin,cfg])=>cfg.url?[cfg.url,...cfg.fallbacks].map(url=>({coin,url})):[]));
  assert.ok(services.length);
  const failed=[];
  for(const service of services){
    const result=await page.evaluate(async({coin,url})=>{
      const c=WalletNetwork.client(coin).transport(url);
      let stage='identity';
      try{
        // The transport performs the production genesis and fork checks.
        const tip=await c.call('blockchain.headers.subscribe');
        if(!Number.isSafeInteger(tip.height)||tip.height<=0)throw Error();
        stage='fees';
        const policy=WalletTransactions.policy(coin),limit=Number(policy.maxRate)/1e8;
        const relay=await c.call('blockchain.relayfee');
        if(!Number.isFinite(relay)||relay<0||relay>limit)throw Error();
        if(!policy.flatFee){
          const fee=await c.call('blockchain.estimatefee',[6]);
          const floor=fee===-1&&['bch','dash','dgb','dingo','rvn','trmp'].includes(coin);
          if(!floor&&(!Number.isFinite(fee)||fee<=0||fee>limit))throw Error();
        }
        stage='empty script hash';
        const hash=['0'.repeat(64)],read=m=>c.call('blockchain.scripthash.'+m,hash);
        const [status,balance,history,unspent]=await Promise.all(
          ['subscribe','get_balance','get_history','listunspent'].map(read));
        if(status!==null||BigInt(balance.confirmed)!==0n||BigInt(balance.unconfirmed)!==0n||
          !Array.isArray(history)||history.length||!Array.isArray(unspent)||unspent.length)throw Error();
        return {height:tip.height};
      }catch(_){return {failed:stage};}
      finally{c.close();}
    },service);
    const name=service.coin+' '+service.url;
    if(result.failed)failed.push(name+' ('+result.failed+')');
    else console.log('PASS',name,'height',result.height);
  }
  assert.deepEqual(failed,[],'Some published servers failed direct checks');
}
(async()=>{
  const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true});
  try{
    const page=await browser.newPage();await page.goto('http://localhost:8787/');
    if(process.argv[2]==='--all-servers')return await checkPublishedServers(page);
    for(const coin of process.argv.slice(2).length?process.argv.slice(2):['pep','doge','ltc','bel','shic','wht','dingo','btc']){
      const result=await page.evaluate(async coin=>{
        const c=WalletNetwork.client(coin);
        const features=await c.call('server.features'),tip=await c.call('blockchain.headers.subscribe');
        const balance=await c.call('blockchain.scripthash.get_balance',['0'.repeat(64)]);
        const history=await c.call('blockchain.scripthash.get_history',['0'.repeat(64)]);
        const unspent=await c.call('blockchain.scripthash.listunspent',['0'.repeat(64)]);
        const relay=await c.call('blockchain.relayfee');
        // Public BIP39 fixture, read-only. Never enable its sending UI.
        const recipe=WalletEngine.recipe(ethers,'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about');
        const snapshot=await WalletNetwork.scan(coin,WalletEngine.receivePool(ethers,recipe)[coin]);
        if(snapshot.rows.length!==20||snapshot.rows.reduce((n,r)=>n+r.confirmed,0n)!==snapshot.confirmed)throw Error('Account aggregation mismatch.');
        const cached=WalletNetwork.decode(WalletNetwork.encode(snapshot),coin,WalletEngine.receivePool(ethers,recipe)[coin]);
        const restored=await WalletNetwork.scan(coin,WalletEngine.receivePool(ethers,recipe)[coin],cached);
        if(restored.cached||restored.queried!==20)throw Error('Disk cache was not revalidated against live history.');
        const incremental=await WalletNetwork.scan(coin,WalletEngine.receivePool(ethers,recipe)[coin],restored);
        if(incremental.queried>Math.min(20,incremental.everUsed.length+1)||incremental.cached)throw Error('Incremental scan mismatch.');
        WalletNetwork.close();return {coin,genesis:features.genesis_hash,expected:WalletNetwork.CONFIG[coin].genesis,height:tip.height,balance,history,unspent,relay,scanned:snapshot.rows.length,incremental:incremental.queried};
      },coin);
      assert.equal(result.genesis,result.expected);assert.ok(result.height>0);assert.equal(BigInt(result.balance.confirmed),0n);assert.equal(BigInt(result.balance.unconfirmed),0n);assert.deepEqual(result.history,[]);assert.deepEqual(result.unspent,[]);assert.ok(result.relay>=0);
      console.log(`PASS ${coin}: public browser ${coin==='bel'?'HTTPS/CORS':'WSS'}, certificate validation, chain identity, height ${result.height}, initial ${result.scanned}-address discovery, then ${result.incremental}-address incremental refresh.`);
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e.message);process.exitCode=1;});
