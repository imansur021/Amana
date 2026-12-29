const {test}=require('node:test'),assert=require('node:assert/strict');
const {rowsFor,matches,replenish,worksheet}=require('../seller-inventory');
const fixture=[
 {id:'T',item_name:'Travel bag',category:'luggage',always_in_stock:true,stock_qty:999,price_ngn:2500,review_status:'approved',
  stock_variants:[{id:'red',sku:'R-16',attributes:{color:'Red',size:'16 inch'},stock_qty:0,price_ngn:null},{id:'blue',attributes:{color:'Blue'},stock_qty:'3',price_ngn:'2650.50'}]},
 {id:'AL',item_name:'Fabric',always_in_stock:true,stock_qty:0,price_ngn:100,review_status:'pending_review'},
 {id:'UN',item_name:'Legacy count',stock_qty:null,price_ngn:null},{id:'ST',item_name:'Stool',stock_qty:4,review_status:'approved',price_ngn:'80'}
];
const rows=rowsFor(fixture),all=new Set(rows.map(r=>r.id));
test('colours are separate stock lines; parent quantity never double counted',()=>assert.equal(rows.length,5));
test('variant zero outranks parent always-stocked flag',()=>assert.equal(rows[0].state,'out'));
test('inherits base price only when variant override absent',()=>assert.deepEqual(rows.slice(0,2).map(r=>r.price),[2500,2650.5]));
test('untracked and missing quantity never imply sold out',()=>assert.deepEqual(rows.slice(2).map(r=>[r.state,r.qty]),[['always',null],['unknown',null],['ready',4]]));
test('low threshold inclusive & filter intersects review state and all search terms',()=>assert.deepEqual(matches(rows,'blue bag','low','approved'),[rows[1]]));
test('search covers option value, sku, category and listing ID',()=>assert.deepEqual(matches(rows,'luggage r-16 RED'),[rows[0]]));
test('missing review state distinct and no fake price',()=>assert.equal(matches(rows,'','unknown','not_reported')[0].price,null));
test('restock math ignores untracked and unknown rows',()=>assert.deepEqual(replenish(rows,all,'3').map(r=>r.add),[3,0,0]));
test('worksheet accepts zero and rejects bad numbers',()=>{assert.equal(replenish(rows,all,0)[0].add,0);for(const v of ['',null,'oops',-1,1.2,1000001,Infinity])assert.equal(replenish(rows,all,v),null);});
test('zero variant price not silently inherited',()=>assert.equal(rowsFor([{...fixture[0],stock_variants:[{id:'x',price_ngn:0,stock_qty:1}]}])[0].price,0));
test('invalid quantity does not silently become tracked',()=>{for(const qty of [undefined,'',-1,3.2,Infinity,true])assert.equal(rowsFor([{id:'i',stock_qty:qty}])[0].state,'unknown');});
test('duplicate option keys cannot count twice, similar IDs cannot collide',()=>{const v={id:'b|c',stock_qty:2};const r=rowsFor([{id:'a',stock_variants:[v,v]},{id:'a|b',stock_variants:[{id:'c',stock_qty:0}]}]);assert.equal(r.length,2);assert.notEqual(r[0].id,r[1].id);});
test('read-only logic leaves API input unchanged',()=>{const before=JSON.stringify(fixture);rowsFor(fixture);replenish(rows,all,10);assert.equal(JSON.stringify(fixture),before);});
test('CSV preserves Unicode/quotes, quotes spreadsheet-like prefixes, no private account fields',()=>{const r={...rows[0],sku:' =A1',title:'Kujera, "A"',target:2,add:2,email:'private@example.test'};const csv=worksheet([r]);assert.ok(csv.startsWith('\uFEFF'));assert.ok(csv.includes('"\' =A1"'));assert.ok(csv.includes('"Kujera, ""A"""'));assert.ok(!csv.includes(r.email));assert.equal(csv.split('\r\n').length,3);});
test('review statuses are not substituted on restock lines',()=>{assert.deepEqual(matches(rows,'','','pending_review').map(r=>r.title),['Fabric']);assert.equal(matches(rows,'nonexistent').length,0);});
