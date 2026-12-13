// Synthetic public transactions. Nothing leaves this process.
const assert=require('node:assert/strict'),A=require('../www/activity.js'),T=require('../www/transactions.js');
const ethers=require('../www/assets/ethers.umd.min.js'),E=require('../www/engine.js');
const account=E.accounts(ethers,E.recipe(ethers,'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about')).pep;
const script=T.script('pep',account.address),other='76a914'+'ef'.repeat(20)+'88ac',scripts=new Set([script]);
const input=(txid,pos=0)=>({txid,pos}),out=(value,ours=true)=>({value,script:ours?script:other});
function make(inputs,outputs){
 const raw=ethers.utils.hexlify(T.serialize({version:1,inputs,outputs})).slice(2);
 const id=T.parse(raw,'pep').txid;
 return {raw,id,summary:A.inspect('pep',id,raw,scripts)};
}
const foreign=input('ff'.repeat(32));
const huge=9007199254740993n;
const received=make([foreign],[out(huge),out(933n),out(22n,false)]);
const history=new Set([received.id]);
function classify(inputs,outputs){
 const tx=make(inputs,outputs);
 return A.transfer(tx.summary,history,id=>{assert.equal(id,received.id);return received.summary;});
}
assert.deepEqual(A.transfer(received.summary,history,()=>assert.fail()),{kind:'received',amount:huge+933n});
assert.deepEqual(classify([input(received.id)],[out(huge-301n),out(300n,false)]),{kind:'sent',amount:-300n,fee:1n});
assert.deepEqual(classify([input(received.id,1)],[out(900n)]),{kind:'self',amount:null,fee:33n});
assert.deepEqual(classify([foreign,input(received.id,1)],[out(600n)]),{kind:'net',amount:-333n});
assert.deepEqual(classify([input(received.id,2)],[out(18n)]),{kind:'received',amount:18n});
assert.equal(classify([input(received.id,3)],[out(10n)]),null);
assert.equal(classify([input(received.id,1)],[out(1000n)]),null);
assert.throws(()=>make([foreign,foreign],[out(1n)]),/Duplicate/);
assert.throws(()=>A.inspect('pep','00'.repeat(32),received.raw,scripts),/mismatch/);
const snap={tip:100,rows:[{account}]},tx={height:80,tx_hash:received.id};
const tick=()=>new Promise(resolve=>setImmediate(resolve));
(async()=>{
 let updates=0,reads=0;
 const feed=A.create(()=>updates++);
 const group={coin:'pep',history:[tx],snap};
 const page=(reader,hidden=false)=>feed.page([{...group,reader}],10,hidden)[0];
 const rejected={time:async()=>{reads++;throw Error('No header');},transaction:async()=>{reads++;return '00';}};
 assert.equal(page(null).info,null,'Never start reads from a cached snapshot');
 page(rejected);await tick();
 assert.equal(page(rejected).info,null);assert.equal(page(rejected).time,null);
 assert.equal(reads,2,'Failed details do not retry on every view refresh');
 let finish;
 const delayed={time:async()=>1700000000,transaction:()=>new Promise(resolve=>{finish=resolve;})};
 page(delayed);await tick();feed.clear();updates=0;
 finish(received.raw);await tick();
 assert.equal(updates,0,'Old wallet replies cannot populate the new view');
 assert.equal(page(null).info,null);
 let rawCalls=0;
 const reader={time:async()=>1700000000,transaction:async()=>{rawCalls++;return received.raw;}};
 page(reader,true);await tick();
 assert.equal(page(reader,true).info,null);assert.equal(rawCalls,0,'Hidden values do not trigger new raw transaction reads');
 page(reader);await tick();
 assert.equal(page(reader).info.amount,huge+933n);
 assert.equal(page(reader).time,1700000000000);
 group.history=[{...tx,height:0}];assert.equal(page(reader).time,null,'Pending has no block date');
 reader.time=async()=>1700000250;group.history=[tx];page(reader);await tick();
 assert.equal(page(reader).time,1700000250000,'A replacement block receives a fresh date');
 assert.equal(rawCalls,1,'Unchanged transaction content is reused');
 feed.remove('pep');assert.equal(page(null).info,null,'Removing a coin discards its details');
 // Match the size of a busy six-coin wallet without accessing any user data.
 const accounts=E.accounts(ethers,E.recipe(ethers,'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about'));
 let active=0,peak=0,headers=0;
 const groups=['dingo','doge','ltc','pep','shic','wht'].map((coin,i)=>({
  coin,snap:{tip:50000,rows:[{account:accounts[coin]}]},
  history:Array.from({length:i===0?51:52},(_,j)=>({tx_hash:(1000*i+j).toString(16).padStart(64,'0'),height:1000*(i+1)-j})),
  reader:{time:async tx=>{
   headers++;peak=Math.max(peak,++active);await tick();active--;
   return 1700000000-(1000*(i+1)-tx.height)*600-i*100;
  },transaction:()=>assert.fail('Private amounts are hidden')}
 }));
 const large=A.create(()=>{});
 for(let i=0;i<24;i++){large.page(groups,10,true);await tick();}
 const page1=large.page(groups,10,true);
 assert.equal(groups.reduce((sum,g)=>sum+g.history.length,0),311);
 assert.equal(peak,4,'Concurrency is capped across coins');
 assert.equal(headers,15,'One candidate per chain plus nine successors for ten rows');
 assert.deepEqual(page1.map(r=>r.coin),['dingo','doge','ltc','pep','shic','wht','dingo','doge','ltc','pep']);
 assert.ok(page1.every((row,i)=>row.time===(1700000000-i*100)*1000));
 console.log('PASS: exact incoming and outgoing amounts, change, self transfers, mixed inputs, malformed data, stale replies, privacy and reorgs.');
})().catch(e=>{console.error(e);process.exitCode=1;});
