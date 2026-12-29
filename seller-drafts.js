(function(){
'use strict';
const req=['item_name','description','category','condition','price_ngn','stock_qty','photo_urls'], opt=['delivery_area','brand','material'], cols=req.concat(opt);
const cat=['fashion','electronics','vehicles','food','home','beauty','baby_kids','sports_outdoors','books_hobbies','other'], cond=['new','like_new','good','fair'];
const lim=256*1024, maxRows=200, bytes=s=>new TextEncoder().encode(s).length;
function parse(text){
 if(bytes(text)>lim) throw Error('Sheet exceeds 256 KiB.');
 text=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
 const out=[]; let row=[],v='',quoted=false,closed=false,line=1,start=1;
 function endField(){row.push(v);v='';closed=false;if(row.length>cols.length)throw Error('Line '+start+': too many columns.');}
 function endRow(){endField();if(!(row.length===1&&!row[0].trim()))out.push({line:start,cells:row});row=[];if(out.length>maxRows+1)throw Error('Maximum 200 items per draft.');}
 for(let i=0;i<text.length;i++){
   const c=text[i];
   if(quoted){if(c==='"'){if(text[i+1]==='"'){v+='"';i++;}else{quoted=false;closed=true;}}else{v+=c;if(c==='\n')line++;}continue;}
   if(c===','){endField();continue;}if(c==='\n'){endRow();line++;start=line;continue;}
   if(closed)throw Error('Line '+line+': unexpected text after closing quote.');
   if(c==='"'){if(v!=='')throw Error('Line '+line+': unexpected quote.');quoted=true;}else v+=c;
 }
 if(quoted)throw Error('Line '+start+': missing closing quote.');endRow();return out;
}
function validURL(s){try{const u=new URL(s);return /^https:\/\//i.test(s)&&u.protocol==='https:'&&!!u.hostname&&!u.username&&!u.password&&!/\s/.test(s);}catch{return false;}}
function inspect(input){
 const lines=parse(input);if(lines.length<2)throw Error('Add a header and at least one item.');
 const heads=lines.shift().cells.map(x=>x.trim());
 if(new Set(heads).size!==heads.length)throw Error('Duplicate column names. Each column must appear once.');
 const missing=req.filter(x=>!heads.includes(x)),unknown=heads.filter(x=>!cols.includes(x));
 if(missing.length||unknown.length)throw Error([missing.length?'Missing: '+missing.join(', '):'',unknown.length?'Unsupported columns: '+unknown.join(', '):''].filter(Boolean).join('. '));
 return lines.map(({line,cells})=>{
  const errors=[],values=Object.create(null);
  if(cells.length!==heads.length)errors.push('Expected '+heads.length+' values; found '+cells.length+'. No columns were shifted or accepted.');
  heads.forEach((h,i)=>{values[h]=(cells[i]||'').trim();});
  req.forEach(k=>{if(!values[k])errors.push(k+' is required.');});
  if(values.item_name.length>180)errors.push('item_name exceeds 180 characters.');
  if(values.description.length>4000)errors.push('description exceeds 4000 characters.');
  if(values.category&&!cat.includes(values.category))errors.push('Unknown category; see the column guide.');
  if(values.condition&&!cond.includes(values.condition))errors.push('Unknown condition; see the column guide.');
  if(values.price_ngn&&(!/^(?:0|[1-9]\d{0,9})(?:\.\d{1,2})?$/.test(values.price_ngn)||Number(values.price_ngn)<1000))errors.push('price_ngn must be 1000 or more, at most 10 whole digits, up to two decimal places and no commas.');
  if(values.stock_qty&&!/^(?:0|[1-9]\d{0,6})$/.test(values.stock_qty))errors.push('stock_qty must be a whole number from 0 to 9999999.');
  if(values.delivery_area&&!['nationwide','katsina_only'].includes(values.delivery_area))errors.push('delivery_area must be katsina_only or nationwide.');
  if(values.photo_urls&&!values.photo_urls.split('|').map(x=>x.trim()).every(validURL))errors.push('Every photo must have a complete HTTPS URL without credentials.');
  return {line,values,errors};
 });
}
if(typeof module!=='undefined'&&module.exports){module.exports={inspect};return;}
const el=id=>document.getElementById(id), csv=el('csv'), status=el('status'), rev=el('review'), save=el('save');let accepted=null,epoch=0;
function reset(message){epoch++;accepted=null;rev.hidden=true;el('items').replaceChildren();save.disabled=true;status.textContent=message;}
function node(tag,txt){const n=document.createElement(tag);n.textContent=txt;return n;}
function download(name,type,content){const url=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);}
el('template').onclick=()=>download('kasuwar-amana-stock-template.csv','text/csv;charset=utf-8',cols.join(',')+'\r\n');
csv.oninput=()=>{el('file').value='';reset('Sheet changed. Check it again before downloading.');};
el('clear').onclick=()=>{csv.value='';el('file').value='';reset('Cleared. No draft is stored here.');csv.focus();};
el('file').onchange=async()=>{
 const f=el('file').files[0];if(!f)return;
 csv.value='';reset('Reading locally…');const current=epoch;
 if(f.size>lim){status.textContent='File exceeds 256 KiB. Choose a smaller copy.';return;}
 try{const t=new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer());if(current===epoch){csv.value=t;reset('Loaded locally. Check the sheet to see its preview.');}}
 catch{if(current===epoch)reset('Could not read this file as UTF-8 CSV.');}
};
el('preview').onclick=()=>{
 reset('Checking…');let rows;try{rows=inspect(csv.value);}catch(e){status.textContent=e.message;return;}
 const bad=rows.filter(r=>r.errors.length).length;
 rows.forEach(r=>{
  const box=node('details','');box.className=r.errors.length?'invalid':'valid';box.open=!!r.errors.length;
  const title='Line '+r.line+': '+(r.values.item_name||'Unnamed item')+' · '+(r.errors.length?'Needs correction':(r.values.stock_qty==='0'?'Out of stock':'Ready'));
  box.append(node('summary',title));
  if(r.errors.length){const ul=node('ul','');ul.className='bad';r.errors.forEach(msg=>ul.append(node('li',msg)));box.append(ul);}
  const dl=node('dl','');dl.className='fields';Object.entries(r.values).forEach(([k,v])=>{dl.append(node('dt',k),node('dd',v||'Not specified'));});box.append(dl);el('items').append(box);
 });
 el('summary').textContent=rows.length+' item(s) · '+bad+' needing correction · '+rows.filter(r=>!r.errors.length&&r.values.stock_qty==='0').length+' valid out-of-stock item(s).';
 status.textContent=bad?'Fix the marked lines and check again. Download is locked.':'Checked. Review the rows, then download your local draft.';
 if(!bad){accepted={input:csv.value,pack:{schema:'kasuwar-amana.stock-draft.v1',status:'DRAFT_NOT_SUBMITTED',items:rows.map(r=>r.values)}};save.disabled=false;}
 rev.hidden=false;el('rev').focus();
};
save.onclick=()=>{if(!accepted||accepted.input!==csv.value){reset('Sheet changed. Check it again.');return;}download('kasuwar-amana-stock-draft.json','application/json',JSON.stringify(accepted.pack,null,2)+'\n');status.textContent='Draft download requested. Nothing was submitted.';};
}());
