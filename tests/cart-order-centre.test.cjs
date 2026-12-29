const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../cart-lines.js'),O=require('../order-centre.js');
const storage=entries=>{const d=new Map(Object.entries(entries));return {getItem:k=>d.get(k)??null,setItem:(k,v)=>d.set(k,v)};};
const row=(id,variant,color,quantity=1)=>C.normalized({listingId:id,variantId:variant,color,quantity});
test('legacy quantity/options maps migrate exactly without modifying legacy values',()=>{
 const old=storage({kasuwaramana_cart:'{"p":2}',kasuwaramana_cart_colors:'{"p":"Blue"}',kasuwaramana_cart_variants:'{"p":"v1"}'});
 const rows=C.read(old);assert.deepEqual(rows,[row('p','v1','Blue',2)]);
 C.write(old,[...rows,row('p','v2','Red',1)]);
 assert.equal(C.read(old).length,2);assert.equal(old.getItem('kasuwaramana_cart'),'{"p":2}');
 C.write(old,[]);assert.deepEqual(C.read(old),[]);
});
test('old array carts restore one unit per distinct item',()=>assert.deepEqual(C.read(storage({kasuwaramana_cart:'["x","y","x"]'})).map(r=>r.quantity),[1,1]));
test('same listing distinct colors and SKU IDs never alias',()=>{
 const a=row('same','v1','blue'),b=row('same','v2','blue'),c=row('same','v1','red');
 assert.equal(new Set([a.key,b.key,c.key]).size,3);
 assert.notEqual(row('same','v1','["x"]').key,row('same','v1','x').key);
});
test('change option merges exact identity while preserving other lines',()=>{
 let rows=[row('p','a','Blue',2),row('p','b','Red',1),row('q','','',1)];
 rows=C.revise(rows,rows[1].key,{variantId:'a',color:'Blue'});
 assert.equal(rows.length,2);assert.equal(rows[0].quantity,3);assert.equal(rows[1].listingId,'q');
});
test('distinct colors of same physical stock cannot exceed shared inventory',()=>{
 const l={item:{id:'p'},quantity:1,limit:1,variant:{id:'a'}};
 assert.ok(C.sharedStockIssue([l,l]));
 assert.ok(!C.sharedStockIssue([l,{...l,variant:{id:'b'}}]));
 assert.ok(C.sharedStockIssue([{...l,variant:null},{...l,variant:null}]));
});
test('checkout payload lists distinct variants with exact quantities',()=>{
 const l={item:{id:'p'},variant:{id:'a'},quantity:2,color:'Blue'};
 assert.deepEqual(C.payload([l,{...l,variant:{id:'b'},quantity:1,color:'Red'}]),[
 {listingId:'p',variantId:'a',variantColor:'Blue',quantity:2},{listingId:'p',variantId:'b',variantColor:'Red',quantity:1}]);
});
test('subtotal excludes invalid or deselected options and never claims completeness',()=>{
 const a={item:{seller_email:'a'},quantity:2,amount:100};
 const b={item:{seller_email:'b'},quantity:1,amount:40,warning:'Sold out'};
 assert.deepEqual(O.checkoutSummary(['a','b','c'],[a,b,null],{a:true,b:true,c:true}),
 {rows:3,units:3,sellers:1,total:100,unresolved:2,complete:false});
 assert.equal(O.checkoutSummary(['a','b'],[a,b],{a:true,b:false}).complete,true);
});
test('order statuses never imply paid, delivered or refunded from missing data',()=>{
 const o={status:'pending',payment_status:'unpaid'};
 assert.equal(O.classify(o)[0],'pay');
 assert.equal(O.classify({...o,claimed_paid_at:'x'})[0],'checking');
 assert.equal(O.classify({...o,status:'arrived'})[0],'issues');
 assert.equal(O.classify({...o,status:'cancelled'})[0],'closed');
 assert.equal(O.classify({...o,payout_status:'refunded'})[1],'Refund recorded');
 assert.equal(O.classify({})[0],'issues');
});
test('recorded status, reference and variant search, counts and invalid IDs',()=>{
 const rows=[{id:'ord_a',item_name:'Phone',payment_status:'paid',status:'ordered',order_group_id:'grp_one'},
 {id:'ord_b',item_name:'Phone',payment_status:'paid',status:'shipped',variant_attributes_json:'{"storage":"256 GB"}'},{id:'<bad>'}];
 assert.equal(O.counts(rows).all,2);
 assert.deepEqual(O.filterOrders(rows,'all','grp_one').map(r=>r.id),['ord_a']);
 assert.deepEqual(O.filterOrders(rows,'transit','256 gb').map(r=>r.id),['ord_b']);
});
