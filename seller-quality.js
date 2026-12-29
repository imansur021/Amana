// Owner-only listing quality and on-demand analytics. No listing writes, storage, or image uploads.
(function(root){
'use strict';
const txt=v=>typeof v==='string'?v.trim():'';
const count=v=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0?v:null;
const arr=v=>Array.isArray(v)?v:[];
const fields=l=>arr(l?.attributes).filter(a=>txt(a?.label)&&txt(a?.value)).map(a=>({label:txt(a.label),value:txt(a.value)}));
const normalized=s=>txt(s).toLocaleLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
function checklist(l,suggestions=[]){
  const missing=[],hints=[];
  const photos=new Set(arr(l.photo_urls).filter(v=>txt(v)).map(txt)).size;
  if(!txt(l.item_name))missing.push('Item title missing');
  if(!txt(l.description))missing.push('Description missing');
  if(!photos)missing.push('No main photo references');
  if(!['new','like_new','good','fair'].includes(l.condition))missing.push('Condition not reported');
  if(!txt(l.category))missing.push('Category missing');
  const price=l.price_ngn;
  if(price===null||price===undefined||typeof price==='boolean'||String(price).trim()===''||!Number.isFinite(Number(price))||Number(price)<1000)missing.push('Listing price missing or below ₦1,000');
  if(photos===1)hints.push('Consider showing another angle or detail');
  const labels=new Set(fields(l).map(a=>normalized(a.label)));
  // Existing top-level metadata and stock option axes may already carry these details.
  const extras=[['brand',l.brand],['model',l.model_number],['modelnumber',l.model_number],['material',l.material],['dimensions',l.dimensions],['warranty',l.warranty_months]];
  extras.forEach(([k,v])=>{if(v!=null&&v!=='')labels.add(k);});
  for(const v of arr(l.stock_variants))for(const [k,value] of Object.entries(v?.attributes||{}))if(value!=null&&String(value).trim())labels.add(normalized(k));
  const suggested=[...new Set(arr(suggestions).map(a=>txt(a?.label??a)).filter(s=>s&&!labels.has(normalized(s))))];
  return {missing,hints,suggested,photos,attributes:fields(l).length};
}
function draftFor(l){return {item_name:txt(l.item_name),description:txt(l.description),attributes:fields(l)};}
function validateDraft(d){
  const errors=[];
  if(!txt(d?.item_name)||txt(d.item_name).length>200)errors.push('Enter a title of 1–200 characters.');
  if(!txt(d?.description)||txt(d.description).length>10000)errors.push('Enter a description of 1–10,000 characters.');
  if(!Array.isArray(d?.attributes)||d.attributes.length>15)errors.push('Use up to 15 detail pairs.');
  const seen=new Set();
  for(const a of arr(d?.attributes)){
    const k=normalized(a?.label),label=txt(a?.label),value=txt(a?.value);
    if(!k||!value||label.length>40||value.length>200)errors.push('Each specification needs a name (up to 40) and value (up to 200).');
    else if(seen.has(k))errors.push('Use a different name for each specification.');
    seen.add(k);
  }
  return [...new Set(errors)];
}
function correction(l,d){
  if(validateDraft(d).length)return null;
  const after=draftFor(d),before=draftFor(l);
  const changes={};
  for(const k of Object.keys(after))if(JSON.stringify(before[k])!==JSON.stringify(after[k]))changes[k]=after[k];
  if(!Object.keys(changes).length)return null;
  return {type:'kasuwar-amana-listing-correction-draft',version:1,state:'draft_not_submitted',listing_id:String(l.id),changes};
}
function statsFor(data,id){
  if(String(data?.listing_id)!==String(id))return null;
  const metrics=[
    ['Lifetime views',count(data?.views?.total)],
    ['Views · last 7 days',count(data?.views?.last_7_days)],
    ['Views · last 30 days',count(data?.views?.last_30_days)],
    ['Order records',count(data?.orders?.total)],
    ['Paid order records',count(data?.orders?.paid)],
    ['Current wishlist saves',count(data?.wishlist_adds)]
  ];
  return metrics.some(([,v])=>v!==null)?metrics:null;
}
function filterRows(rows,q='',filter=''){
 const terms=txt(q).toLocaleLowerCase().split(/\s+/).filter(Boolean);
 return rows.filter(r=>terms.every(t=>[r.l.item_name,r.l.category,r.l.id].join(' ').toLocaleLowerCase().includes(t))&&
  (!filter||filter==='missing'&&r.check.missing.length>0||filter==='rejected'&&r.l.review_status==='rejected'||filter==='suggested'&&(r.check.suggested.length>0||r.check.hints.length>0)||filter==='approved'&&r.l.review_status==='approved'));
}
const logic={checklist,draftFor,validateDraft,correction,statsFor,filterRows};
if(typeof module!=='undefined'&&module.exports)module.exports=logic;
if(typeof document==='undefined')return;
let generation=0,controller=null;
const el=()=>document.getElementById('kaListingStudio');
function cancel(){if(controller)controller.abort();controller=null;}
function clear(){cancel();generation++;if(el()){el().hidden=true;el().replaceChildren();}return generation;}
const n=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
const b=(text,fn,cls)=>{const e=n('button',text,cls);e.type='button';e.addEventListener('click',fn);return e;};
function label(text,control){const e=n('label',text);e.append(control);return e;}
function facts(items){const dl=n('dl',undefined,'sq-facts');for(const [k,v] of items){const cell=n('div');cell.append(n('dt',k),n('dd',String(v)));dl.append(cell);}return dl;}
function show(ticket,listings,auth){
 if(ticket!==generation||!el())return;
 const host=el();host.hidden=false;host.replaceChildren();
 host.append(n('div','SELLER TOOLS / CONTENT','sq-kicker'),n('h3','Listing studio'),n('p','Improve the information buyers see, understand moderation replies, and inspect real product activity.'));
 const rows=listings.filter(l=>l?.id!=null).map(l=>({l,check:checklist(l,root.KasuwarAmana?.itemDetailSchemaFor?.(l.category,l.subcategory)?.suggestedAttributes)}));
 if(!rows.length){host.append(n('p','No listings yet. Your published and in-review items will appear here.','sq-note'));return;}
 const drafts=new Map();let selected=null,page=0;
 const chips=n('div',undefined,'sq-chips'),chipButtons=[];
 const workspace=n('details',undefined,'sq-work');workspace.append(n('summary','Open listing checklist & performance'));
 const input=n('input');input.type='search';input.placeholder='Find a listing…';
 const filter=n('select');filter.setAttribute('aria-label','Listing issue filter');
 for(const [v,text] of [['','All listings'],['missing','Required details missing'],['rejected','Rejected'],['suggested','Optional improvements'],['approved','Approved']]){const o=n('option',text);o.value=v;filter.append(o);}
 for(const [key,title,val] of [['','Listings',rows.length],['rejected','Rejected',rows.filter(r=>r.l.review_status==='rejected').length],['missing','Missing details',rows.filter(r=>r.check.missing.length).length]]){
   const chip=b('',()=>{filter.value=key;input.value='';page=0;workspace.open=true;render();},'sq-chip');
   chip.append(n('strong',String(val)),n('span',title));chips.append(chip);chipButtons.push([key,chip]);
 }
 host.append(chips);
 const controls=n('div',undefined,'sq-filter');controls.append(label('Search your catalogue',input),label('Show',filter));
 const results=n('p','','sq-note');results.setAttribute('role','status');
 const list=n('ul',undefined,'sq-list');
 const pageButtons=n('div',undefined,'sq-actions'),prev=b('Previous',()=>{page--;render();}),next=b('Next',()=>{page++;render();});pageButtons.append(prev,next);
 const inspector=n('section',undefined,'sq-inspector');inspector.hidden=true;inspector.setAttribute('aria-label','Listing inspection');
 const PAGE=8;
 function render(){
   const matched=filterRows(rows,input.value,filter.value);
   page=Math.max(0,Math.min(page,Math.ceil(matched.length/PAGE)-1));
   const items=matched.slice(page*PAGE,page*PAGE+PAGE);
   results.textContent=matched.length?'Showing '+(page*PAGE+1)+'–'+(page*PAGE+items.length)+' of '+matched.length+' listings.':'No listings match.';
   prev.disabled=page===0;next.disabled=page*PAGE+PAGE>=matched.length;pageButtons.hidden=matched.length<=PAGE;
   for(const [k,chip] of chipButtons)chip.setAttribute('aria-pressed',String(k===filter.value));
   list.replaceChildren();
   for(const r of items){
     const l=r.l,c=r.check,li=n('li'),d=n('div');d.append(n('strong',txt(l.item_name)||'Untitled item'),n('span',String(l.review_status||'Not reported').replace(/_/g,' ')+' · '+c.photos+' photo reference(s) · '+c.attributes+' specification(s)'));
     const issue=c.missing.length?c.missing.length+' required detail(s) missing':(c.hints.length||c.suggested.length?'Optional content suggestions':'No checklist gaps found');
     d.append(n('small',issue,c.missing.length?'sq-warn':''));
     li.append(d,b(selected===r?'Inspect again':'Inspect',()=>{selected=r;inspect(r);},'sq-inspect-button'));list.append(li);
   }
 }
 function inspect(r){
   cancel();
   inspector.hidden=false;inspector.replaceChildren();
   const l=r.l,c=r.check;
   inspector.append(n('h4',txt(l.item_name)||'Untitled item'),n('p','Moderation status: '+String(l.review_status||'Not reported').replace(/_/g,' '),'sq-status'));
   if(txt(l.review_note))inspector.append(n('div','Review note: '+l.review_note,'sq-review'));
   else if(l.review_status==='rejected')inspector.append(n('div','No review note was included with this listing. Contact marketplace support if you need clarification.','sq-review'));
   const check=n('div',undefined,'sq-check');check.append(n('strong','Content checklist'));
   const required=n('ul');for(const item of c.missing.length?c.missing:['Core content fields present'])required.append(n('li',item));check.append(required);
   const opts=n('ul');for(const h of c.hints)opts.append(n('li',h));
   if(c.suggested.length)opts.append(n('li','Consider verified details: '+c.suggested.join(', ')));
   if(!opts.childElementCount)opts.append(n('li','No extra structured-field suggestions.'));
   check.append(n('strong','Optional improvements'),opts,n('small','Suggestions are not review requirements. Existing photo references are counted, not checked for quality or accessibility. Suggested facts may already be in the description.'));
   inspector.append(check);
   const perf=n('section',undefined,'sq-perf');
   const metricArea=n('div');metricArea.setAttribute('role','status');
   const analytics=b('Load private activity report',async()=>{
     cancel();const request=new AbortController();controller=request;let timedOut=false;const deadline=setTimeout(()=>{timedOut=true;request.abort();},12000);analytics.disabled=true;metricArea.replaceChildren(n('p','Loading actual activity…'));
     try{
       const response=await fetch(auth.apiBase+'/listings/'+encodeURIComponent(String(l.id))+'/analytics?email='+encodeURIComponent(auth.email),{method:'GET',headers:{Authorization:'Bearer '+auth.token},cache:'no-store',signal:request.signal});
       if(!response.ok)throw new Error('Cannot load activity');
       const metrics=statsFor(await response.json(),l.id);
       if(request.signal.aborted||ticket!==generation||selected!==r)return;
       if(!metrics)throw new Error('Activity not available');
       metricArea.replaceChildren(facts(metrics.map(([k,v])=>[k,v===null?'Not reported':v.toLocaleString('en-NG')])),n('small','Views may include repeat visits. Order records and paid status are not unique buyers or settled earnings.'));
       analytics.textContent='Refresh activity report';
     }catch(err){if((!request.signal.aborted||timedOut)&&controller===request&&ticket===generation&&selected===r)metricArea.replaceChildren(n('p','Could not load this activity report. Try again or sign in anew. No figures were estimated.','sq-warn'));}
     finally{clearTimeout(deadline);if(controller===request){controller=null;analytics.disabled=false;}}
   });
   perf.append(n('h5','Product activity'),n('p','Owner-only figures from your marketplace, fetched only when requested.','sq-note'),analytics,metricArea);inspector.append(perf);
   const edit=n('details',undefined,'sq-edit');edit.append(n('summary','Prepare a content correction draft'),n('p','Edit factual title, description and product specifications. Download a draft for review; nothing is submitted or published. Edits are kept only until this store reloads or you sign out.','sq-note'));
   const id=String(l.id);const d=drafts.get(id)||draftFor(l);drafts.set(id,d);
   const title=n('input');title.type='text';title.value=d.item_name;
   const desc=n('textarea');desc.rows=4;desc.value=d.description;
   const specs=n('div',undefined,'sq-specs'),preview=n('div',undefined,'sq-preview'),feedback=n('p',undefined,'sq-note');feedback.setAttribute('role','status');
   const add=b('Add specification',()=>{if(d.attributes.length<15){d.attributes.push({label:'',value:''});renderSpecs();update();specs.lastElementChild?.querySelector('input')?.focus();}});
   const download=b('Download correction draft',()=>{
     const result=correction(l,d);if(!result)return;
     const url=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)+'\n'],{type:'application/json'}));const a=n('a');a.href=url;a.download='kasuwar-amana-listing-correction-DRAFT.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
   },'sq-primary');
   function update(){
     d.item_name=title.value;d.description=desc.value;
     const errors=validateDraft(d);const diff=correction(l,d);
     download.disabled=!diff;add.disabled=d.attributes.length>=15;
     feedback.textContent=errors.length?errors.join(' '):diff?'Changed fields: '+Object.keys(diff.changes).join(', ')+'. Ready to download as a draft.':'No changes to download yet.';
     preview.replaceChildren(n('small','TEXT PREVIEW · DRAFT ONLY'),n('strong',d.item_name),n('p',d.description));
     const valid=fields(d);if(valid.length)preview.append(facts(valid.map(a=>[a.label,a.value])));
   }
   title.oninput=update;desc.oninput=update;
   function renderSpecs(){
     specs.replaceChildren();
     d.attributes.forEach((a,i)=>{
       const row=n('div',undefined,'sq-pair'),k=n('input'),v=n('input');k.value=a.label;v.value=a.value;k.placeholder='e.g. Material';v.placeholder='Verified value';k.oninput=()=>{a.label=k.value;update();};v.oninput=()=>{a.value=v.value;update();};
       const remove=b('Remove',()=>{d.attributes.splice(i,1);renderSpecs();update();});
       row.append(label('Specification '+(i+1)+' name',k),label('Specification '+(i+1)+' value',v),remove);specs.append(row);
     });
   }
   edit.append(label('Draft title',title),label('Draft description',desc),n('h5','Structured specifications'),specs,add,preview,feedback,download);inspector.append(edit);
   renderSpecs();update();inspector.scrollIntoView({block:'nearest'});inspector.tabIndex=-1;inspector.focus({preventScroll:true});
 }
 input.oninput=filter.onchange=()=>{page=0;render();};
 workspace.append(controls,results,list,pageButtons,inspector);host.append(workspace);render();
}
root.KAQuality={show,clear,current:t=>t===generation};
})(typeof window!=='undefined'?window:globalThis);
