const test=require('node:test'),assert=require('node:assert/strict'),H=require('../help-centre.js');
test('14 unique local, bilingual articles and explicit topic/action',()=>{
 assert.equal(H.articles.length,14);const ids=new Set();
 for(const a of H.articles){assert.ok(!ids.has(a.id));ids.add(a.id);assert.ok(H.topics[a.topic]);assert.ok(a.en.length>=3&&a.ha.length===a.en.length);assert.ok(a.en.every(x=>typeof x==='string'&&x.length>8));assert.ok(a.ha.every(x=>typeof x==='string'&&x.length>8));assert.ok(['go','orders','cart','seller','saved','messages','policy','support'].includes(a.action));}
});
const cases=[
 ['refund','refund'],
 ['mayar da kuɗi','refund'],
 ['PAYSTACK','payment'],
 ['cire kudi','payment'],
 ['biyan kudi','payment'],
 ['Katsina','delivery-area'],
 ['launi','variant'],
 ['lambar tabbatarwa','account'],
 ['damaged','dispute'],
 ['kwatanta','find'],
 ['wishlist','saved'],
 ['seller application','sell'],
 ['combined order','group'],
 ['WhatsApp','contact']
];
for(const [q,id] of cases)test('search '+q,()=>assert.ok(H.search(q).some(a=>a.id===id),q));
test('Hausa Latin marks and punctuation normalize',()=>assert.equal(H.normalize('  ƘAƊAN, kuɗi & Ɓaya  '),'kadan kudi baya'));
test('all and filter lists bounded and accurate',()=>{assert.equal(H.search('').length,14);for(const topic of Object.keys(H.topics).filter(x=>x!=='all'))assert.ok(H.search('',topic).every(a=>a.topic===topic));});
test('unknown query gives zero exact candidates',()=>assert.equal(H.search('xyzzy unexpectedly unrelated 978643').length,0));
test('no help content promises unconditional money or shipping',()=>{const refund=H.byId('refund');assert.match(refund.en.join(' '),/does not verify a refund transfer/);assert.match(H.byId('delivery-area').en.join(' '),/Do not assume nationwide delivery is free/);assert.match(H.byId('dispute').en.join(' '),/does not guarantee a refund/);});
