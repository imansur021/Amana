'use strict';
const test=require('node:test'),a=require('node:assert/strict'),{create}=require('../catalog-pager.js');
const row=id=>({id}),p=(list,c)=>({listings:list.map(row),pagination:{hasMore:!!c,nextCursor:c}});
test('legacy response remains complete and no continuation',()=>{const s=create();a.equal(s.begin('/api/listings?limit=24',{listings:['a','b'].map(row)}).length,2);a.equal(s.state().paged,false);a.equal(s.more(),null);});
test('load more locked while in flight and duplicate IDs not appended',()=>{const s=create();s.begin('/api/listings?limit=24',p(['a','b'],'first'));const r=s.more();a.equal(s.more(),null);a.match(r.url,/cursor=first/);a.deepEqual(s.finish(r,p(['b','c'],'second')).map(x=>x.id),['a','b','c']);});
test('filter reset invalidates late page',()=>{const s=create();s.begin('/api/listings?limit=24',p(['a'],'first'));const old=s.more();s.clear();s.begin('/api/listings?limit=24&q=x',p(['x'],'new'));a.equal(s.finish(old,p(['b'],null)),null);a.equal(s.state().count,1);});
test('failed page allows retry of same cursor',()=>{const s=create();s.begin('x?',p(['a'],'first'));const r=s.more();a.equal(s.fail(r),true);a.equal(s.more().cursor,'first');});
test('server repeated cursor cannot loop; no duplicates',()=>{const s=create();s.begin('x?',p(['a'],'first'));a.deepEqual(s.finish(s.more(),p(['a'],'first')).map(x=>x.id),['a']);a.equal(s.more(),null);});
test('last page truthfully clears continuation',()=>{const s=create();s.begin('x?',p(['a'],'a'));s.finish(s.more(),p(['b'],null));a.deepEqual(s.state(),{paged:true,busy:false,hasMore:false,count:2});});

