const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const vm = require('node:vm');
const fs = require('node:fs');

const email = 'browser@example.test';
const expired = 'header.'+Buffer.from(JSON.stringify({ exp: Math.floor(Date.now()/1000)-10 })).toString('base64url')+'.signature';
const fresh = 'header.'+Buffer.from(JSON.stringify({ exp: Math.floor(Date.now()/1000)+3600 })).toString('base64url')+'.signature';
const response = (status,data) => ({ ok:status>=200&&status<300, status, json:async()=>data });
function browser(mockFetch, script='kasuwaramana-shared.js') {
  const map = new Map();
  const ctx = { window:{ localStorage:{getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v)} }, fetch:mockFetch, atob, Promise };
  vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'..',script),'utf8'),ctx);
  return ctx.window.KasuwarAmana || ctx.window.Amana;
}

test('expired access does not discard refresh and two browser calls share one rotation', async () => {
  let calls=0;
  const KA=browser(async(url,opt)=>{
    calls++; assert.equal(url,'/api/auth/refresh'); assert.equal(JSON.parse(opt.body).refreshToken,'old-refresh');
    return response(200,{ok:true,token:fresh,refreshToken:'next-refresh'});
  });
  KA.saveSessionToken(email,expired,'old-refresh');
  assert.equal(KA.getSessionToken(email),null);
  const pair=await Promise.all([KA.getValidSessionToken(email,'/api'),KA.getValidSessionToken(email,'/api')]);
  assert.deepEqual(pair,[fresh,fresh]); assert.equal(calls,1);
});

test('temporary failure keeps refresh; explicit logout sends refresh and clears browser',async()=>{
  let calls=[];
  const KA=browser(async(url,opt)=>{
    calls.push([url,JSON.parse(opt.body)]); return calls.length===1?response(500,{}):
      url.endsWith('/logout')?response(200,{}):response(200,{ok:true,token:fresh,refreshToken:'next-refresh'});
  });
  KA.saveSessionToken(email,expired,'old-refresh');
  assert.equal(await KA.getValidSessionToken(email,'/api'),null);
  assert.equal(await KA.getValidSessionToken(email,'/api'),fresh);
  assert.equal(await KA.logoutSession(email,'/api'),true);
  assert.equal(KA.getSessionToken(email),null);
  assert.equal(calls.at(-1)[0],'/api/auth/logout');
  assert.equal(calls.at(-1)[1].refreshToken,'next-refresh');
});

test('sign-out while refresh pending does not resurrect cached access',async()=>{
  let finish;
  const KA=browser((url)=>url.endsWith('/refresh')?new Promise(r=>{finish=r;}):Promise.resolve(response(200,{})));
  KA.saveSessionToken(email,expired,'old-refresh');
  const refresh=KA.getValidSessionToken(email,'/api');
  await KA.logoutSession(email,'/api');
  finish(response(200,{ok:true,token:fresh,refreshToken:'next-refresh'}));
  assert.equal(await refresh,null);
  assert.equal(KA.getSessionToken(email),null);
});

test('legacy shared helper maintains refresh on expiry too',async()=>{
  let calls=0;
  const KA=browser(async()=>{calls++;return response(200,{ok:true,token:fresh,refreshToken:'next'});},'amana-shared.js');
  KA.saveSessionToken(email,expired,'old');
  assert.equal(KA.getSessionToken(email),null);
  assert.equal(await KA.getValidSessionToken(email,'/api'),fresh);
  assert.equal(calls,1);
});
