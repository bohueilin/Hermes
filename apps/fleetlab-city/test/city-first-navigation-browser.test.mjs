import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {chromePolicy,launchChrome} from './cdp-browser.mjs';
import {serveSite} from './hosted-site-fixture.mjs';

// A real module load with the catalogue unavailable. None of the map code should
// have to run for a visitor to choose a section or read the failure notice.
const chrome=chromePolicy();
function viewer(){
  const root=new URL('../web/',import.meta.url);
  const files=new Map([['_headers','/*\n'],['vendor/maplibre-gl.mjs',''],['vendor/maplibre-gl.css','']]);
  for(const name of readdirSync(root)){
    if(/\.(html|css|mjs)$/.test(name))files.set(name,readFileSync(new URL(name,root)));
  }
  return files;
}

test('City preserves the first section choice before its module starts',{skip:chrome.skip,timeout:90000},async t=>{
  const server=await serveSite(viewer());t.after(()=>server.close());
  const browser=await launchChrome(chrome.path);t.after(()=>browser.close());
  for(const [view,selector] of [['atlas','.tabs [data-view="atlas"]'],['compare','.learning-insight [data-view="compare"]']]){
    await t.test(view,async t=>{
      const page=await browser.newPage();t.after(()=>page.close());
      await page.emulate({width:390,height:800,mobile:true});
      await page.send('Emulation.setTouchEmulationEnabled',{enabled:true});
      const held=Promise.withResolvers();
      page.on(({method,params})=>{if(method==='Fetch.requestPaused')held.resolve(params.requestId);});
      await page.send('Fetch.enable',{patterns:[{urlPattern:'*/app.mjs'}]});
      await page.send('Page.navigate',{url:server.origin+'/#welcome'});
      const requestId=await held.promise;
      const point=await page.evaluate('('+function(selector){
        return new Promise(resolve=>{
          function check(){
            if(document.readyState==='loading'||[...document.querySelectorAll('link[rel=stylesheet]')].some(link=>!link.sheet))return requestAnimationFrame(check);
            const el=document.querySelector(selector);
            el.scrollIntoView({block:'center',behavior:'instant'});
            requestAnimationFrame(()=>requestAnimationFrame(()=>{
              const r=el.getBoundingClientRect();
              const x=r.x+r.width/2,y=r.y+r.height/2;
              if(!el.contains(document.elementFromPoint(x,y)))return requestAnimationFrame(check);
              window.firstClick=new Promise(done=>document.addEventListener('click',e=>{
                const hit=e.target.closest('[data-view]')?.dataset.view;
                requestAnimationFrame(()=>done({hit,hash:location.hash}));
              },{once:true}));
              resolve({x,y});
            }));
          }
          check();
        });
      }+')('+JSON.stringify(selector)+')');
      await page.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
      await page.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      const early=await page.evaluate('window.firstClick');
      // WebKit may leave focus on main when a tapped link targets a fragment.
      if(view==='compare')await page.evaluate("document.querySelector('main').focus({preventScroll:true})");
      await page.send('Fetch.continueRequest',{requestId});
      const state=await page.evaluate('('+function(){
        return new Promise(resolve=>{
          function check(){
            if(document.getElementById('load-state').getAttribute('role')!=='alert')return requestAnimationFrame(check);
            resolve({hash:location.hash,view:document.body.dataset.view,
              current:[...document.querySelectorAll('.tabs [aria-current="page"]')].map(e=>e.dataset.view),
              visible:[...document.querySelectorAll('.view:not([hidden])')].map(e=>e.id)});
          }
          check();
        });
      }+')()');
      assert.equal(early.hit,view,'touch reached intended navigation control');
      assert.equal(early.hash,'#'+view,'first tap must work even before app.mjs loads');
      const heading=await page.evaluate(`(() => {
        const box = document.getElementById('page-title').getBoundingClientRect();
        return box.top >= -1 && box.bottom <= innerHeight;
      })()`);
      assert.ok(heading,'the destination heading is visible even if the tapped link did not take focus');
      const skip=await page.evaluate('('+async function(){
        document.querySelector('.skip').click();
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        return [document.activeElement.id,document.body.dataset.view,location.hash];
      }+')()');
      assert.deepEqual(skip,['main',view,'#'+view],'skip link must keep the current section');
      assert.deepEqual(state,{hash:'#'+view,view,current:[view],visible:[view+'-view']});
      const links=await page.evaluate("Array.from(document.querySelectorAll('a[data-view]'),a=>[a.hash,a.dataset.view])");
      assert.equal(links.length,17);
      for(const [hash,name] of links)assert.equal(hash,'#'+name);
    });
  }
});
