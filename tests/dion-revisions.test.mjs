import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
const {Window} = await import(process.env.KWP_DOM_TEST_MODULE || 'happy-dom');
const read = file => fs.readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const flush = async () => { for (let i = 0; i < 8; i++) await new Promise(resolve => setImmediate(resolve)); };

async function analytics({url='https://kwp.test/', blocked=false, noUUID=false, dnt=false, disabled=false, response}={}) {
  const w = new Window({url, settings:{disableCSSFileLoading:true, disableJavaScriptFileLoading:true}});
  const requests = [], retries = [];
  const oldGet=w.Storage.prototype.getItem, oldSet=w.Storage.prototype.setItem;
  w.KWP_CMS_READY = new Promise(() => {}); // Track explicitly, not an automatic test visit.
  w.AbortController = AbortController;
  Object.defineProperty(w, 'crypto', {value:{
    randomUUID: noUUID ? undefined : () => crypto.randomUUID(),
    getRandomValues: value => crypto.getRandomValues(value)
  }});
  if (disabled) w.localStorage.setItem('kwp.analytics.enabled.v1', '0');
  if (blocked) {
    w.Storage.prototype.getItem = () => { throw Error('blocked'); };
    w.Storage.prototype.setItem = () => { throw Error('blocked'); };
  }
  if (dnt) Object.defineProperty(w.navigator, 'doNotTrack', {value:'1'});
  let nextTimer = 0;
  w.setTimeout = (fn, delay) => { const id=++nextTimer; if (delay < 4000) retries.push({id,fn}); return id; };
  w.clearTimeout = () => {};
  w.fetch = async (url, options) => {
    requests.push({url, options});
    return response ? response(requests.length, url, options) : new Response(JSON.stringify({ok:true}), {status:202});
  };
  w.eval(read('assets/js/analytics.js'));
  return {w, requests, retries, close:() => { w.Storage.prototype.getItem=oldGet; w.Storage.prototype.setItem=oldSet; return w.happyDOM.abort(); }};
}

test('Dion analytics supports secure UUID fallback when randomUUID is absent', async () => {
  const a=await analytics({noUUID:true});try{
    await a.w.KWPAnalytics.track('page_view');assert.equal(a.requests.length,1);
    const body=JSON.parse(a.requests[0].options.body);
    assert.match(body.id,/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/);
    assert.equal(a.requests[0].options.credentials,'same-origin');assert.equal(a.w.KWPAnalytics.status().state,'recorded');
  }finally{await a.close();}
});
test('Dion analytics works with blocked localStorage and reuses one in-memory visitor ID', async () => {
  const a=await analytics({blocked:true});try{
    await a.w.KWPAnalytics.track('page_view');await a.w.KWPAnalytics.track('whatsapp_click');
    assert.equal(a.requests.length,2);assert.equal(a.w.KWPAnalytics.status().storage,'memory');
    const payloads=a.requests.map(request=>JSON.parse(request.options.body));
    assert.equal(payloads[0].visitor_id,payloads[1].visitor_id);assert.notEqual(payloads[0].id,payloads[1].id);
  }finally{await a.close();}
});
test('Dion analytics respects DNT and the existing privacy-page opt-out', async () => {
  for(const options of [{dnt:true},{disabled:true}]){
    const a=await analytics(options);try{await a.w.KWPAnalytics.track('page_view');assert.equal(a.requests.length,0);assert.equal(a.w.KWPAnalytics.status().state,'privacy_disabled');}finally{await a.close();}
  }
});
test('Dion analytics recognizes the server admin exclusion without counting it as failure', async () => {
  const a=await analytics({response:()=>new Response(JSON.stringify({ok:true,excluded:true}),{status:202})});
  try{await a.w.KWPAnalytics.track('page_view');assert.equal(a.w.KWPAnalytics.status().state,'admin_excluded');assert.equal(a.retries.length,0);}finally{await a.close();}
});
test('Dion analytics retries transient failures with the exact same event ID', async () => {
  const a=await analytics({response:n=>n===1?new Response('{}',{status:503}):new Response('{"ok":true}',{status:202})});
  try{await a.w.KWPAnalytics.track('page_view');assert.equal(a.w.KWPAnalytics.status().state,'retrying');await a.retries.shift().fn();
    assert.equal(a.requests.length,2);assert.equal(a.requests[0].options.body,a.requests[1].options.body);
    assert.equal(a.requests[0].options.keepalive,true);assert.equal(a.requests[1].options.keepalive,undefined);assert.equal(a.w.KWPAnalytics.status().state,'recorded');
  }finally{await a.close();}
});
test('Dion analytics retries at most twice and does not retry validation/rate-limit errors', async () => {
  const a=await analytics({response:()=>{throw Error('offline');}});try{
    await a.w.KWPAnalytics.track('page_view');while(a.retries.length)await a.retries.shift().fn();assert.equal(a.requests.length,3);assert.equal(a.w.KWPAnalytics.status().state,'failed');
  }finally{await a.close();}
  const b=await analytics({response:()=>new Response('{}',{status:429})});try{await b.w.KWPAnalytics.track('page_view');assert.equal(b.retries.length,0);}finally{await b.close();}
});
test('Dion diagnostics is read-only and admin statistics page does not send page views', async () => {
  const a=await analytics({url:'https://kwp.test/admin/statistik',response:()=>new Response('{"ok":true,"admin_excluded":true}')});
  try{await a.w.KWPAnalytics.track('page_view');assert.equal(a.requests.length,0);const info=await a.w.KWPAnalytics.diagnose();assert.equal(info.adminExcluded,true);assert.equal(a.requests.length,1);assert.equal(a.requests[0].url,'/api/public/statistik/status');assert.equal(a.requests[0].options.method,undefined);}finally{await a.close();}
});
test('Dion diagnostics endpoint recognizes only valid admin sessions and never inserts events', async () => {
  const {default:worker}=await import('data:text/javascript;base64,'+Buffer.from(read('_worker.js')).toString('base64'));
  const sqlite=new DatabaseSync(':memory:');sqlite.exec(read('database/schema.sql'));
  const DB={prepare(sql){return{bind(...params){return{first:async()=>sqlite.prepare(sql).get(...params)||null,all:async()=>({results:sqlite.prepare(sql).all(...params)}),run:async()=>{const result=sqlite.prepare(sql).run(...params);return{meta:{changes:Number(result.changes),last_row_id:Number(result.lastInsertRowid)}};}};}};}};
  const env={DB,SESSION_SECRET:crypto.randomUUID(),SETUP_TOKEN:crypto.randomUUID()},ctx={waitUntil(){}};
  const request=(path,options={})=>worker.fetch(new Request('https://kwp.test'+path,options),env,ctx);
  try{
    const setup=await request('/api/auth/setup',{method:'POST',headers:{Origin:'https://kwp.test','Content-Type':'application/json'},body:JSON.stringify({nama:'QA',email:'qa@example.invalid',password:'test-only-password-2026',setupKey:env.SETUP_TOKEN})});
    assert.equal(setup.status,201);const cookie=setup.headers.get('set-cookie').split(';')[0];
    for(const [value,expected]of [[null,false],[cookie,true],['kwp_session=invalid',false]]){
      const response=await request('/api/public/statistik/status',{headers:value?{Cookie:value}:{}});
      assert.equal(response.status,200);assert.equal((await response.json()).admin_excluded,expected);assert.match(response.headers.get('cache-control'),/no-store/);
    }
    assert.equal(sqlite.prepare('SELECT count(*) n FROM statistik_event').get().n,0);
  }finally{sqlite.close();}
});
test('Dion page gate starts motion during the crossfade, before loader removal', async () => {
  const w=new Window({settings:{enableJavaScriptEvaluation:true}});try{
    let resolveFinished,resolveRevealed,finishCalls=0;
    const finished=new Promise(resolve=>resolveFinished=resolve),revealed=new Promise(resolve=>resolveRevealed=resolve);
    Object.defineProperty(w.document,'readyState',{value:'complete'});
    w.KWPLoader={start:()=>({ready:Promise.resolve(true),revealed,finished,finish:()=>finishCalls++})};w.KWP_CMS_READY=Promise.resolve();
    w.eval(read('assets/js/page-load.js'));let visible=false;w.KWP_PAGE_READY.then(()=>visible=true);await flush();
    assert.equal(finishCalls,1);assert.equal(visible,false);assert.equal(w.document.documentElement.classList.contains('kwp-page-loading'),true);
    let removed=false;finished.then(()=>removed=true);
    resolveRevealed();await w.KWP_PAGE_READY;assert.equal(visible,true);assert.equal(removed,false);assert.equal(w.KWP_PAGE_VISIBLE,true);assert.equal(w.document.documentElement.classList.contains('kwp-page-loading'),false);
    resolveFinished();await finished;
  }finally{await w.happyDOM.abort();}
});
test('Dion career animation waits for data and loading, preserves heading name, and animates cards', async () => {
  const w=new Window({settings:{disableCSSFileLoading:true,disableJavaScriptFileLoading:true}});try{
    w.document.write(read('karier.html'));w.document.querySelector('#job-list').innerHTML='<article class="job-card"><h3>test</h3></article>';
    const animations=[];w.Element.prototype.animate=function(frames,options){const result={cancelled:false,finished:new Promise(()=>{}),cancel(){this.cancelled=true;}};animations.push({element:this,frames,options,result});return result;};
    w.matchMedia=()=>({matches:false,addEventListener(){}});delete w.IntersectionObserver;
    let resolve;w.KWP_PAGE_READY=new Promise(r=>resolve=r);w.KWP_CAREERS_READY=Promise.resolve();
    const task=w.eval(read('assets/js/career-motion.js'));await flush();assert.equal(animations.length,0);resolve();await task;
    assert.equal(w.document.querySelector('h1').getAttribute('aria-label'),'Bangun karya. Kembangkan kemampuan.');
    assert.equal(w.document.querySelectorAll('.career-title-line').length,2);
    assert.ok(animations.some(a=>a.element.matches('.job-card')));assert.ok(animations.some(a=>a.element.matches('.career-intro .button')&&a.options.delay===2000));
    assert.ok(animations.every(a=>a.options.duration>=900));w.document.dispatchEvent(new w.Event('focusin'));assert.ok(animations.every(a=>a.result.cancelled));
  }finally{await w.happyDOM.abort();}
});
test('Dion reduced-motion career page remains readable without replacing or animating heading', async () => {
  const w=new Window({settings:{disableCSSFileLoading:true,disableJavaScriptFileLoading:true}});try{
    w.document.write(read('karier.html'));w.matchMedia=()=>({matches:true});
    const old=w.document.querySelector('h1').innerHTML;await w.eval(read('assets/js/career-motion.js'));
    assert.equal(w.document.querySelector('h1').innerHTML,old);assert.equal(w.document.querySelectorAll('.career-title-line').length,0);
  }finally{await w.happyDOM.abort();}
});

test('home intro is opt-in once per tab; return visits, deep links and careers use real loading', async () => {
  for (const [page,seen,hash,expected] of [['home',false,'',true],['home',true,'',false],['home',false,'#kontak',false],['careers',false,'',false]]) {
    const w=new Window({url:'https://kwp.test/'+(page==='home'?'':'karier')+hash});
    try {
      w.document.body.dataset.page=page;
      Object.defineProperty(w.document,'readyState',{value:'complete'});
      if(seen)w.sessionStorage.setItem('kwp.home.intro.seen.v2','1');
      let requested;
      w.KWPLoader={start:options=>{requested=options;return {ready:Promise.resolve(true),revealed:new Promise(()=>{}),finish(){}};}};
      w.eval(read('assets/js/page-load.js'));await flush();
      assert.equal(requested.intro,expected);assert.equal(w.KWP_HOME_INTRO,expected);
      if(expected)assert.equal(w.sessionStorage.getItem('kwp.home.intro.seen.v2'),'1');
    } finally {await w.happyDOM.abort();}
  }
});

test('page loading waits for CMS promises assigned by later deferred scripts', async () => {
  const w=new Window({url:'https://kwp.test/layanan'});
  try {
    Object.defineProperty(w.document,'readyState',{value:'interactive'});
    let count=0,resolveContent;
    w.KWPLoader={start:()=>({ready:Promise.resolve(true),revealed:new Promise(()=>{}),finish(){count++;}})};
    w.eval(read('assets/js/page-load.js'));
    // A following defer script creates the real API promise after page-load.js.
    w.KWP_CMS_READY=new Promise(resolve=>resolveContent=resolve);
    w.dispatchEvent(new w.Event('load'));await flush();assert.equal(count,0);
    resolveContent();await flush();assert.equal(count,1);
  } finally {await w.happyDOM.abort();}
});
