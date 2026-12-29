'use strict';
const test=require('node:test'),a=require('node:assert/strict');
global.KasuwarAmana=require('../kasuwaramana-shared.js');require('../item-detail-ui.js');require('../discovery.js');require('../smart-search.js');
const S=global.KASearch,phone={id:'phone',item_name:'Samsung smartphone',category:'electronics',subcategory:'mobile_phones',price_ngn:5000,stock_qty:2},hidden={id:'unseen',item_name:'Other item with exact description match',category:'electronics',price_ngn:6000,stock_qty:2};
test('catalog response takes precedence and retains unseen server matches',()=>{const g=S.suggestionGroups('phone',[phone],[hidden,phone],true);a.deepEqual(g.top.map(x=>x.id),['unseen','phone']);a.deepEqual(g.local,[]);});
test('no stale catalog rows while typing next query; local typo fallback',()=>{const g=S.suggestionGroups('samsng',[phone],[hidden],false);a.deepEqual(g.top,[]);a.deepEqual(g.local.map(x=>x.id),['phone']);});
test('catalog and local results deduplicate by ID and cap at six',()=>{const list=Array.from({length:8},(_,i)=>({...hidden,id:String(i)}));const g=S.suggestionGroups('phone',[phone,...list],list,true);a.equal(g.top.length,6);a.deepEqual(g.local,[]);a.equal(new Set(g.top.map(x=>x.id)).size,6);});
test('known catalog item and local related item are distinct labeled groups',()=>{const g=S.suggestionGroups('phone',[phone],[hidden],true);a.deepEqual(g.top.map(x=>x.id),['unseen']);a.deepEqual(g.local.map(x=>x.id),['phone']);});

