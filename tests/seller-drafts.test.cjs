'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{inspect}=require('../seller-drafts.js');
const head='item_name,description,category,condition,price_ngn,stock_qty,photo_urls';
const good=['QA item','Synthetic row, not a listing','home','new','1250.50','2','https://images.example.test/a.jpg'];
function encode(s){return /[,"\n]/.test(s)?'"'+s.replaceAll('"','""')+'"':s;}
function sheet(changes={},options={}){const a=good.slice();for(const [k,v] of Object.entries(changes))a[head.split(',').indexOf(k)]=v;return (options.head||head)+'\r\n'+a.map(encode).join(',')+(options.extra||'');}
test('valid seven-column sheet preserves data, incl. decimals',()=>{const [r]=inspect(sheet());assert.deepEqual(r.errors,[]);assert.equal(r.values.price_ngn,'1250.50');});
test('BOM, CRLF, escaped quotes, inner commas and embedded newline',()=>{const [r]=inspect('\uFEFF'+sheet({description:'Comma, quote "a"\nand break'}));assert.equal(r.values.description,'Comma, quote "a"\nand break');assert.equal(r.line,2);});
test('line numbers reference the original physical sheet',()=>{const s=sheet({description:'first\nsecond'})+'\n\n'+good.map(encode).join(',');assert.deepEqual(inspect(s).map(r=>r.line),[2,5]);});
test('allows column reordering and validated optional attributes',()=>{const [r]=inspect('delivery_area,'+head+'\nnationwide,'+good.map(encode).join(','));assert.equal(r.errors.length,0);assert.equal(r.values.delivery_area,'nationwide');});
test('zero stock stays zero and is valid',()=>{const [r]=inspect(sheet({stock_qty:'0'}));assert.equal(r.errors.length,0);assert.equal(r.values.stock_qty,'0');});
test('accepts multiple HTTPS photos without fetching',()=>assert.equal(inspect(sheet({photo_urls:'https://x.test/a|https://x.test/b'}))[0].errors.length,0));
for(const [label,input,error] of [
 ['empty sheet','',/header/],['header only',head,/header/],['duplicate header','item_name,'+head+'\n'+good.map(encode).join(','),/Duplicate/],
 ['extra unsupported header',sheet({},{head:head+',email',extra:',abc'}),/Unsupported/],['missing stock column',sheet({},{head:head.replace(',stock_qty','')}),/Missing: stock_qty/],
 ['unclosed quote',head+'\n"oops',/closing quote/],['junk after close',head+'\n"x"junk',/unexpected text/],['bare quote',head+'\nx"oops',/unexpected quote/],
 ['too many rows',head+'\n'+Array(201).fill(good.map(encode).join(',')).join('\n'),/200/],['oversize UTF-8','😀'.repeat(66000),/KiB/]
])test(label,()=>assert.throws(()=>inspect(input),error));
for(const [label,k,v] of [
 ['missing description','description',''],['wrong category','category','furniture'],['wrong condition','condition','perfect'],
 ['price below floor','price_ngn','999.99'],['nonnumeric price','price_ngn','Infinity'],['price in scientific notation','price_ngn','1e6'],['bad decimal precision','price_ngn','1000.123'],
 ['comma separated price','price_ngn','1,000'],['noninteger stock','stock_qty','2.5'],['negative stock','stock_qty','-2'],['missing stock','stock_qty',''],
 ['non-HTTPS photo','photo_urls','http://x.test/a'],['credentials in photo','photo_urls','https://a:b@x.test'],['blank photo segment','photo_urls','https://x.test/a|']
])test(label,()=>assert.ok(inspect(sheet({[k]:v}))[0].errors.length));
test('mismatched field count is reported, not skipped',()=>assert.match(inspect(sheet()+',extra')[0].errors[0],/Expected 7/));
test('invalid optional delivery is blocked',()=>assert.ok(inspect(sheet({},{head:head+',delivery_area',extra:',moon'}))[0].errors.length));

