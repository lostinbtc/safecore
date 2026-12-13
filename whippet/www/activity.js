/* Read-only history for Activity. Never used to select inputs or authorize spending. */
(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory(require('./transactions.js'));
  else root.WalletActivity=factory(root.WalletTransactions);
})(typeof globalThis==='object'?globalThis:this,function(T){
  'use strict';
  // Retain only public outpoints and the amounts needed to distinguish a
  // deposit from change. A server cannot substitute another transaction.
  function inspect(coin,id,raw,scripts){
    if(typeof raw!=='string'||raw.length>400000)throw Error('Transaction too large for preview.');
    const tx=T.parse(raw,coin);
    if(tx.txid!==id)throw Error('History transaction ID mismatch.');
    const owned=new Map(),inputs=[],seen=new Set();
    let credited=0n,external=0n;
    tx.outputs.forEach(({script,value},index)=>{
      if(scripts.has(script)){owned.set(index,value);credited+=value;}
      else external+=value;
    });
    for(const {txid,pos} of tx.inputs){
      const key=txid+':'+pos;
      if(seen.has(key))throw Error('Duplicate input.');
      seen.add(key);inputs.push({txid,pos});
    }
    return {owned,inputs,credited,external,count:tx.outputs.length};
  }
  function transfer(tx,history,lookup){
    // An owned input necessarily references an earlier receipt in this coin's
    // complete history. Never query the unrelated inputs of a sender.
    const parents=new Set(tx.inputs.filter(i=>history.has(i.txid)).map(i=>i.txid));
    // A very large consolidation should not turn a tap into hundreds of calls.
    if(parents.size>40)return null;
    let debit=0n,ownInputs=0;
    for(const {txid,pos} of tx.inputs){
      if(!parents.has(txid))continue;
      const prev=lookup(txid);
      if(!prev)return prev;
      if(pos>=prev.count)return null;
      if(prev.owned.has(pos)){debit+=prev.owned.get(pos);ownInputs++;}
    }
    if(!ownInputs)return tx.credited>0n?{kind:'received',amount:tx.credited}:null;
    if(ownInputs!==tx.inputs.length)return {kind:'net',amount:tx.credited-debit};
    const fee=debit-tx.credited-tx.external;
    if(fee<0n)return null;
    return tx.external>0n?{kind:'sent',amount:-tx.external,fee}:{kind:'self',amount:null,fee};
  }
  // Shared by successive balance snapshots, isolated by wallet and connection.
  // An absent value means loading, null means no reliable details were available.
  function create(refresh){
    const caches=new Map();
    let busy=0;
    function request(cache,map,key,load){
      const hit=map.get(key);
      if(hit&&(!hit.retryAt||Date.now()<hit.retryAt))return hit.value;
      if(!cache.live)return null;
      if(busy>=4)return undefined;
      const entry={};
      map.set(key,entry);busy++;
      (async()=>{
        try{entry.value=await load();}
        catch(_){entry.value=null;entry.retryAt=Date.now()+120000;}
        finally{
          busy--;
          if(caches.get(cache.coin)===cache)refresh();
        }
      })();
      return undefined;
    }
    function prepare({coin,snap,history,reader}){
      let cache=caches.get(coin);
      if(reader&&reader!==cache?.reader){
        cache={coin,reader,times:new Map(),transactions:new Map(),
          scripts:new Set(snap.rows.map(row=>T.script(coin,row.account.address)))};
        caches.set(coin,cache);
      }
      if(cache){
        cache.live=!!reader;
        if(cache.history!==history){
          // A moved transaction or a replacement block invalidates its old
          // timestamp. Drop cached transactions that left the wallet history.
          const next=new Map(history.map(tx=>[tx.tx_hash.toLowerCase(),tx.height]));
          if(cache.hashes)for(const [hash,height] of cache.hashes){
            if(next.get(hash)!==height)cache.times.delete(height);
            if(!next.has(hash))cache.transactions.delete(hash);
          }
          cache.history=history;cache.hashes=next;
        }
      }
      return {coin,snap,history,cache,index:0};
    }
    function blockTime(source,tx){
      const {cache,snap}=source;
      if(!cache||tx.height<=0||tx.height>snap.tip)return null;
      return request(cache,cache.times,tx.height,async()=>{
        const seconds=await cache.reader.time(tx);
        if(!Number.isSafeInteger(seconds)||seconds<1230768000||seconds>Date.now()/1000+7200)return null;
        return seconds*1000;
      });
    }
    function details({coin,cache},tx){
      if(!cache)return null;
      const lookup=id=>request(cache,cache.transactions,id,async()=>{
        const raw=await cache.reader.transaction(id);
        return inspect(coin,id,raw,cache.scripts);
      });
      const data=lookup(tx.tx_hash.toLowerCase());
      return data&&transfer(data,cache.hashes,lookup);
    }
    function page(groups,limit,hidden){
      const sources=groups.filter(g=>g.history.length).map(prepare);
      const rows=[];
      // Heights are local to a chain. Compare just the newest remaining block
      // from each chain, then advance the winner. Never fetch the whole wallet.
      let settled=true;
      while(rows.length<limit){
        const heads=sources.filter(s=>s.index<s.history.length);
        if(!heads.length)break;
        let source=heads.find(s=>s.history[s.index].height<=0),time=null;
        if(!source){
          const candidates=heads.map(s=>{
            const tx=s.history[s.index];
            return {source:s,time:settled?blockTime(s,tx):s.cache?.times.get(tx.height)?.value};
          });
          if(candidates.some(c=>c.time===undefined))settled=false;
          candidates.sort((a,b)=>(b.time||0)-(a.time||0)||a.source.index-b.source.index);
          ({source,time}=candidates[0]);
        }
        const tx=source.history[source.index++];
        // While a slow chain is still resolving its newest header, let the
        // other chains show their first transfer. Deeper reads await ordering.
        const info=hidden?null:(settled||source.index===1)?details(source,tx):undefined;
        rows.push({coin:source.coin,snap:source.snap,tx,time,info});
      }
      // Adjacent blocks can have slightly non-monotonic miner times. Keep
      // each calendar day together within the visible page.
      const order=row=>row.tx.height<=0?Infinity:row.time||0;
      return rows.sort((a,b)=>order(b)-order(a));
    }
    return {page,clear:()=>caches.clear(),remove:coin=>caches.delete(coin)};
  }
  return {create,inspect,transfer};
});
