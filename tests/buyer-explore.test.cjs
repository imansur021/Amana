'use strict';
const test=require('node:test'),a=require('node:assert/strict'),B=require('../buyer-explore.js');
const base={id:'one',price_ngn:4000,in_stock:true,delivery_area:'katsina_only',stock_variants:[]};
const varied={id:'multi',price_ngn:4000,in_stock:true,delivery_area:'nationwide',stock_variants:[{id:'v1',stock_qty:2,price_ngn:9000},{id:'v2',stock_qty:3,price_ngn:7000},{id:'v3',stock_qty:0,price_ngn:2000},{id:'v4',stock_qty:1,price_ngn:null}]};
const state=s=>B.normalize(s);
test('variant-budget uses affordable stock, not base or sold-out price',()=>a.deepEqual(B.matchingOptions(varied,state({min:5000,max:7500})).map(o=>o.v.id),['v2']));
test('price inherits base for null option',()=>a.deepEqual(B.matchingOptions(varied,state({min:4000,max:4000})).map(o=>o.v.id),['v4']));
test('sold out and zero or invalid stock excluded',()=>{a.deepEqual(B.matchingOptions({...varied,in_stock:false},state({max:9000})),[]);a.deepEqual(B.matchingOptions(varied,state({max:2500})),[]);});
test('filters delivery and exact budget together',()=>a.deepEqual(B.filter([base,varied],state({delivery:'nationwide',min:6000,max:9000})).map(l=>l.id),['multi']));
test('does not infer nationwide from unknown delivery area',()=>a.deepEqual(B.filter([{...base,delivery_area:null}],state({delivery:'nationwide'})),[]));
test('ascending and descending use price of matching option',()=>{const other={...base,id:'other',price_ngn:8000};a.deepEqual(B.filter([other,varied],state({min:6000,sort:'price_asc'})).map(l=>l.id),['multi','other']);a.deepEqual(B.filter([varied,other],state({min:6000,sort:'price_desc'})).map(l=>l.id),['other','multi']);});
test('bounded read, no unsupported filters or duplicate conditions',()=>{const n=state({q:'a '.repeat(120),delivery:'unknown',condition:['new','new','bad'],min:-1,max:'no',sort:'orders',inStock:1});a.equal(n.q.split(' ').length,8);a.equal(n.delivery,'');a.deepEqual(n.condition,['new']);a.equal(n.min,'');a.equal(n.max,'');a.equal(n.sort,'');a.equal(n.inStock,false);});
test('reject reversed range',()=>a.equal(B.validState(state({min:2000,max:1000})),false));
test('empty query not meaningful; 0 ceiling is meaningful',()=>{a.equal(B.meaningful(state({})),false);a.equal(B.meaningful(state({max:'0'})),true);});
test('saved keys canonical and stable',()=>a.equal(B.stateKey({condition:['fair','new','new']}),B.stateKey({condition:['new','fair']})));
test('storage malformed, duplicates and empty values handled',()=>{a.deepEqual(B.loadRecords({getItem:()=>'{bad'}),[]);a.equal(B.loadRecords({getItem:()=>JSON.stringify([{q:'A'},{q:'A'},null,{min:10,max:3},{q:'B'}])}).length,2);});
test('storage failure degrades safely',()=>a.deepEqual(B.loadRecords({getItem:()=>{throw Error('blocked');}}),[]));
test('saved label preserves query but unknown values not surfaced',()=>a.match(B.describeState(state({q:'phone',delivery:'nationwide',max:5000}),(_,v)=>v),/phone.*5,000.*Nationwide/));

