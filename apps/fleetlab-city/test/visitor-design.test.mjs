import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {installFakeDom} from '../../../playground/fleetlab/test/helpers/fake-dom.mjs';
import {simulationCatalog,createSimulationCatalog} from '../../../playground/fleetlab/src/ui/simulation-catalog.js';
import {QUESTION_FAMILIES} from '../hosted/visitor-families.mjs';
import {decorateVisitors,animateOutcomeCounts} from '../hosted/visitor.mjs';
import {createDepotFlowLab} from '../../../playground/fleetlab/src/ui/depot-flow-lab.js';
import {requestOutcomes} from '../../../playground/fleetlab/src/ui/operations-lab.js';
import {startDispatch} from '../../../playground/fleetlab/src/ui/dispatch-app.js';
import {performDispatchJob} from '../../../playground/fleetlab/src/runtime/dispatch-job.js';

test('concept diagrams follow the active lesson without duplicates or changing results',()=>{
 const restore=installFakeDom(),previous=globalThis.MutationObserver,callbacks=new Map();
 globalThis.MutationObserver=class{constructor(fn){this.fn=fn;}observe(target){callbacks.set(target,this.fn);}};
 const lab=createDepotFlowLab();document.body.appendChild(lab.element);
 try{
  decorateVisitors(document);decorateVisitors(document);
  assert.equal(lab.element.querySelectorAll('.visitor-diagram').length,1);
  assert.equal(lab.element.querySelector('.visitor-diagram img').getAttribute('alt'),'Two autonomous pods sharing one network link, each with a deadline.');
  lab.setLesson({id:'crossed-priorities'});callbacks.get(lab.element.querySelector('.flow-hero'))([]);
  assert.equal(lab.element.querySelectorAll('.visitor-diagram').length,1);
  assert.equal(lab.element.querySelector('.visitor-diagram img').getAttribute('alt'),'Four pods with mismatched upload sizes and deadlines sharing one link.');
  assert.equal(lab.element.querySelector('.visitor-diagram figcaption').textContent,'Concept illustration · not simulation output');
  assert.equal(lab.getState().result,null);
 }finally{lab.destroy();globalThis.MutationObserver=previous;restore();}
});

test('nine curated question families cover all catalogue lessons exactly once',()=>{
 const ids=QUESTION_FAMILIES.flatMap(f=>f.lessons);
 assert.equal(QUESTION_FAMILIES.length,9);
 assert.equal(new Set(ids).size,ids.length);
 assert.deepEqual(ids.sort(),simulationCatalog().map(r=>r.id).sort());
});
test('illustrated navigation delegates filtering, remains idempotent and clears selection',()=>{
 const restore=installFakeDom();try{
  const root=createSimulationCatalog().element;document.body.appendChild(root);
  decorateVisitors(document);decorateVisitors(document);
  assert.equal(document.querySelectorAll('#visitor-families').length,1);
  const buttons=root.querySelectorAll('[data-family]');assert.equal(buttons.length,9);
  buttons[1].click();assert.equal(buttons[1].getAttribute('aria-pressed'),'true');
  assert.equal(root.querySelectorAll('.catalog-card').length,5);
  assert.equal(root.querySelector('.catalog-library-title').textContent,'Charging & energy · lesson library');
  const search=root.querySelector('input');search.value='no such lesson';search.dispatchEvent(new Event('input'));
  assert.equal(root.querySelectorAll('.catalog-card').length,0);
  root.querySelector('.catalog-count-row button').click();
  assert.ok(buttons.every(b=>b.getAttribute('aria-pressed')==='false'));
  assert.equal(root.querySelectorAll('.catalog-card').length,61);
  assert.equal(root.querySelector('.catalog-library-title').textContent,'The complete learning library');
  assert.equal(root.querySelector('#visitor-family-status').textContent,'All question families');
 }finally{restore();}
});
test('City tiles delegate to the existing section controls without adding run state',()=>{
 const restore=installFakeDom();try{
  const welcome=document.createElement('section');welcome.id='welcome-view';document.body.appendChild(welcome);
  const tabs=document.createElement('nav');tabs.className='tabs';document.body.appendChild(tabs);
  let selected=null;for(const name of ['atlas','compare','replay','models']){const b=document.createElement('a');b.setAttribute('href','#'+name);b.setAttribute('data-view',name);b.addEventListener('click',()=>selected=name);tabs.appendChild(b);}
  decorateVisitors(document);decorateVisitors(document);
  assert.equal(document.querySelectorAll('.visitor-city-card').length,4);
  for(const card of document.querySelectorAll('.visitor-city-card')){card.click();assert.equal(selected,card.getAttribute('data-city-section'));}
 }finally{restore();}
});

test('Home has one purpose heading, a first lesson and the existing film retained',()=>{
 const restore=installFakeDom();try{
  const home=document.createElement('main');home.className='studio-overview';document.body.appendChild(home);
  const feature=document.createElement('section');feature.className='design-readiness';home.appendChild(feature);
  const link=document.createElement('a');link.className='design-primary';link.href='/network-flows/capacity/';feature.appendChild(link);
  const copy=document.createElement('div');copy.className='film-copy';home.appendChild(copy);
  const title=document.createElement('h1');title.textContent='Old heading';copy.appendChild(title);
  const video=document.createElement('video');video.setAttribute('src','original-film.mp4');home.appendChild(video);
  decorateVisitors(document);decorateVisitors(document);
  assert.equal(home.querySelectorAll('h1').length,1);
  assert.equal(home.querySelector('.visitor-first-action').textContent,'Start with a 3-minute lesson →');
  assert.equal(link.getAttribute('href'),'/#/depot-flow-lab?lesson=two-vehicles');
  assert.equal(home.querySelector('video'),video);assert.equal(video.getAttribute('src'),'original-film.mp4');
 }finally{restore();}
});
test('dispatch opportunity-cost art has the supplied alt, concept caption and no duplicate insertion',()=>{
 const restore=installFakeDom();try{
  const bench=document.createElement('div'),copy=document.createElement('p');bench.className='bench';copy.id='chapter-copy';bench.appendChild(copy);document.body.appendChild(bench);
  decorateVisitors(document);decorateVisitors(document);
  const art=bench.querySelector('.dispatch-concept');assert.ok(art);assert.equal(document.querySelectorAll('.dispatch-concept').length,1);assert.equal(copy.nextSibling,art);
  assert.equal(art.querySelector('img').getAttribute('alt'),'Dispatching the car now strands the next rider.');
  assert.equal(art.querySelector('figcaption').textContent,'Concept illustration · not simulation output');
 }finally{restore();}
});
test('Rebalancing chapter copy, inside #lesson but outside a .bench, never receives the Dispatch art',()=>{
 const page=readFileSync(new URL('../../../playground/fleetlab/rebalancing/index.html',import.meta.url),'utf8');
 assert.ok(page.includes('id="lesson"')&&page.includes('id="chapter-copy"'));assert.doesNotMatch(page,/class="(?:[^"]*\s)?bench(?:\s[^"]*)?"/);
 const restore=installFakeDom();try{
  const lesson=document.createElement('div'),column=document.createElement('div'),section=document.createElement('section'),copy=document.createElement('p'),map=document.createElement('section');
  lesson.id='lesson';lesson.className='lesson-layout';copy.id='chapter-copy';map.className='map-bench';section.appendChild(copy);column.appendChild(section);column.appendChild(map);lesson.appendChild(column);document.body.appendChild(lesson);
  // Both rejected lookups would match here: the unscoped id and '#lesson #chapter-copy'.
  assert.equal(document.getElementById('chapter-copy'),copy);assert.equal(document.querySelector('#lesson #chapter-copy'),copy);
  decorateVisitors(document);decorateVisitors(document);
  assert.equal(document.querySelectorAll('.dispatch-concept').length,0);assert.equal(document.querySelectorAll('img[src="/diagrams/D-05-opportunity-cost.webp"]').length,0);
 }finally{restore();}
});
// The real Dispatch page, nested as shipped; the fake DOM has no HTML parser.
function mountDispatchPage(){
 const html=readFileSync(new URL('../../../playground/fleetlab/dispatch/index.html',import.meta.url),'utf8'),stack=[document.body],empty=new Set(['br','img','input','link','meta']);
 for(const [,text,close,tag,attrs] of html.slice(html.indexOf('<body>')+6,html.indexOf('</body>')).matchAll(/([^<]*)<(\/?)([a-z0-9]+)\b([^>]*)>/g)){
  if(text.trim())stack.at(-1).appendChild(document.createTextNode(text.replaceAll('&amp;','&')));
  if(close){stack.pop();continue;}
  const n=document.createElement(tag);for(const [,key,value=''] of attrs.matchAll(/([\w:-]+)(?:="([^"]*)")?/g))n.setAttribute(key,value.replaceAll('&amp;','&'));
  stack.at(-1).appendChild(n);if(!empty.has(tag))stack.push(n);
 }
}
test('Dispatch keeps one D-05 beside chapter 1 copy through failure and navigation, and other chapters hide it',()=>{
 const D05='img[src="/diagrams/D-05-opportunity-cost.webp"]',HIDE='#lesson:not([data-chapter="0"]) .dispatch-concept';
 assert.equal(readFileSync(new URL('../hosted/visitor.css',import.meta.url),'utf8').split(HIDE+'{display:none}').length,2,'the chapter hide rule is unchanged');
 for(const mode of ['worker error','startup throw']){
  const restore=installFakeDom();try{
   mountDispatchPage();const sent=[],worker={postMessage:m=>sent.push(m),terminate(){}};
   const app=startDispatch({createWorker:()=>{if(mode==='startup throw')throw Error('worker unavailable');return worker;}});
   if(mode==='worker error')worker.onmessage({data:{id:sent.at(-1).id,type:'error',error:'Unavailable test worker'}});
   decorateVisitors(document);decorateVisitors(document);
   const by=id=>document.getElementById(id),lesson=by('lesson'),art=document.querySelector('.dispatch-concept');
   const one=()=>{assert.equal(document.querySelectorAll(D05).length,1,mode);assert.equal(by('chapter-copy').nextSibling,art,mode);assert.equal(document.querySelector('#main > .hero').querySelector('figure,img,.visitor-ambient-art'),null,mode);};
   one();assert.ok(lesson.contains(art));assert.equal(by('watch').disabled,true);assert.equal(by('takeaway').textContent,'');assert.match(by('status').textContent,/unavailable/i);
   if(mode==='worker error'){assert.equal(lesson.getAttribute('data-chapter'),'0');assert.equal(art.matches(HIDE),false);assert.equal(by('error').hidden,false);}
   else{assert.equal(lesson.hasAttribute('data-chapter'),false);assert.equal(art.matches(HIDE),true,'accepted residual: a constructor throw never shows D-05');}
   const live=()=>{assert.equal(by('next').disabled,false,mode);for(const b of document.querySelectorAll('button[data-chapter]'))assert.equal(b.disabled,false,mode);};
   live();by('next').click();one();live();assert.equal(by('chapter-position').textContent,'2 / 6');assert.equal(art.matches(HIDE),true);
   document.querySelector('button[data-chapter="3"]').click();one();live();assert.equal(art.matches(HIDE),true);
   document.querySelector('button[data-chapter="0"]').click();one();live();assert.equal(art.matches(HIDE),mode==='startup throw');
   if(mode==='worker error'){by('retry').click();worker.onmessage({data:performDispatchJob(sent.at(-1))});one();assert.equal(by('watch').disabled,false);by('watch').click();one();assert.equal(art.matches(HIDE),true);}
   decorateVisitors(document);one();app.dispose();
  }finally{restore();}
 }
});

test('replay ribbon moves before the scrubber without cloning intervals or losing seek listeners',()=>{
 const restore=installFakeDom();try{
  const panel=document.createElement('section');document.body.appendChild(panel);
  const timeline=document.createElement('div');timeline.className='timeline';const time=document.createElement('input');time.id='time';timeline.appendChild(time);panel.appendChild(timeline);
  const bar=document.createElement('div');bar.id='shift-bar';const interval=document.createElement('button');bar.appendChild(interval);panel.appendChild(bar);let sought=0;interval.addEventListener('click',()=>sought++);
  const axis=document.createElement('div');axis.className='shift-axis';panel.appendChild(axis);
  decorateVisitors(document);decorateVisitors(document);
  assert.equal(document.querySelectorAll('#shift-bar').length,1);assert.equal(panel.querySelector('.visitor-shift-preview').querySelector('#shift-bar'),bar);
  assert.ok(panel.children.indexOf(panel.querySelector('.visitor-shift-preview'))<panel.children.indexOf(timeline));interval.click();assert.equal(sought,1);
  assert.match(document.querySelector('.visitor-hold-key').textContent,/15-second/);assert.match(document.querySelector('.visitor-hold-key').textContent,/No interpolation/);
 }finally{restore();}
});

test('accepted reveal keeps visible and accessible integers exact at every frame, and runs once per result',()=>{
 const restore=installFakeDom();try{
  const root=document.createElement('section');document.body.appendChild(root);root.setAttribute('data-stale','false');root.setAttribute('data-result-accepted','true');
  const row=document.createElement('li');row.setAttribute('data-request-count','177');row.textContent='Completed: 177';root.appendChild(row);
  let frame,requested=0;
  const options={request:fn=>(frame=fn,++requested),cancel:()=>{},allowed:()=>true,now:()=>0};
  const stop=animateOutcomeCounts(root,options);
  assert.equal(row.textContent,'Completed: 177');frame(0);assert.equal(row.textContent,'Completed: 177');frame(600);assert.equal(row.textContent,'Completed: 177');assert.equal(row.getAttribute('aria-label'),'Completed: 177');assert.equal(row.querySelector('span').getAttribute('aria-hidden'),'true');
  assert.equal(root.style.getPropertyValue('--count-progress'),'0.875');
  frame(1200);assert.equal(row.textContent,'Completed: 177');assert.equal(row.getAttribute('aria-label'),'Completed: 177');
  assert.equal(root.classList.contains('visitor-count-reveal'),false);stop();assert.equal(row.getAttribute('data-request-count'),'177');
  const before=requested;animateOutcomeCounts(root,options);assert.equal(requested,before);
 }finally{restore();}
});

const outcomeMetrics={completed_trips:80,unserved_requests:12,pending_requests:5,in_progress_trips:3,total_requests:100};
test('the accepted request partition never displays partial totals during reveal',()=>{
 const restore=installFakeDom();try{
  const root=requestOutcomes({completed_trips:95,unserved_requests:176,pending_requests:4,in_progress_trips:9,total_requests:284},false,{accepted:true});document.body.appendChild(root);
  let frame;animateOutcomeCounts(root,{request:fn=>(frame=fn,1),cancel:()=>{},allowed:()=>true,now:()=>0});
  for(const time of [0,1,300,600,1199,1200]){
   frame(time);const rows=root.querySelectorAll('[data-request-count]');
   assert.deepEqual(rows.map(row=>row.textContent),['Completed: 95','Unserved: 176','Waiting: 4','In progress: 9']);
   assert.equal(rows.reduce((sum,row)=>sum+Number(row.textContent.split(': ')[1]),0),284);
  }
 }finally{restore();}
});

test('unaccepted, stale, incomplete and initially restricted summaries remain exact without reveal',()=>{
 const restore=installFakeDom();try{
  for(const [metrics,stale,accepted,allowed] of [[outcomeMetrics,false,false,true],[outcomeMetrics,true,true,true],[null,false,true,true],[outcomeMetrics,false,true,false]]){
   const root=requestOutcomes(metrics,stale,{accepted});document.body.appendChild(root);const exact=root.textContent;let requested=0;
   const options={request:()=>requested++,cancel:()=>{},allowed:()=>allowed,now:()=>0};animateOutcomeCounts(root,options);assert.equal(requested,0);assert.equal(root.textContent,exact);assert.equal(root.classList.contains('visitor-count-reveal'),false);
   if(accepted&&!stale&&metrics&&!allowed){animateOutcomeCounts(root,{...options,allowed:()=>true});assert.equal(requested,0,'lifting a restriction does not restart acceptance motion');}
  }
 }finally{restore();}
});

test('restriction, staleness, detachment and cancellation retain final counts and never restart',()=>{
 const restore=installFakeDom();try{
  for(const kind of ['restriction','stale','detach','cancel']){
   const root=requestOutcomes(outcomeMetrics,false,{accepted:true});document.body.appendChild(root);const row=root.querySelector('[data-request-count]');let frame,allowed=true,requested=0;
   const options={request:fn=>(frame=fn,++requested),cancel:()=>{},allowed:()=>allowed,now:()=>0};const stop=animateOutcomeCounts(root,options);frame(600);assert.equal(row.textContent,'Completed: 80');assert.equal(row.getAttribute('aria-label'),'Completed: 80');
   if(kind==='restriction')allowed=false;else if(kind==='stale')root.setAttribute('data-stale','true');else if(kind==='detach')root.remove();else stop();frame(700);
   assert.equal(row.textContent,'Completed: 80');assert.equal(row.getAttribute('aria-label'),'Completed: 80');assert.equal(root.classList.contains('visitor-count-reveal'),false);
   allowed=true;root.setAttribute('data-stale','false');document.body.appendChild(root);const before=requested;animateOutcomeCounts(root,options);assert.equal(requested,before);
  }
 }finally{restore();}
});

function visualMotionHarness({duration='1200ms'}={}){
 const restore=installFakeDom(),previous=globalThis.MutationObserver,mutations=[],intersections=[];
 class MutationObserver{constructor(fn){this.fn=fn;mutations.push(this);}observe(target,options){this.target=target;this.options=options;}}
 class IntersectionObserver{constructor(fn){this.fn=fn;this.targets=new Set();intersections.push(this);}observe(target){this.targets.add(target);}unobserve(target){this.targets.delete(target);}}
 globalThis.MutationObserver=MutationObserver;Object.assign(window,{MutationObserver,IntersectionObserver,performance:{now:()=>0},getComputedStyle:()=>({getPropertyValue:()=>duration})});
 const container=document.createElement('div');container.className='ops-outcome-visual';document.body.appendChild(container);decorateVisitors(document);
 return {container,restore,replace(root){container.replaceChildren(root);mutations.find(o=>o.target===container&&o.options.childList).fn();},attributes(target){for(const observer of mutations)if(observer.target===target&&observer.options.attributes)observer.fn();},show(root,visible=true){for(const observer of intersections)if(observer.targets.has(root))observer.fn([{target:root,isIntersecting:visible}]);},close(){globalThis.MutationObserver=previous;restore();}};
}
test('accepted summary waits until visible, uses the CSS count duration and ignores arbitrary rerenders',()=>{
 const x=visualMotionHarness({duration:'2s'});try{
  const root=requestOutcomes(outcomeMetrics,false,{accepted:true}),row=root.querySelector('[data-request-count]');x.replace(root);
  assert.equal(x.restore.dom.frames.pending,0);assert.equal(row.textContent,'Completed: 80');x.show(root,false);assert.equal(x.restore.dom.frames.pending,0);
  x.show(root);x.restore.dom.frames.flush(1000);assert.equal(row.textContent,'Completed: 80');assert.equal(row.getAttribute('aria-label'),'Completed: 80');
  assert.equal(root.style.getPropertyValue('--count-progress'),'0.875');x.replace(root);x.restore.dom.frames.flush(1500);assert.equal(root.style.getPropertyValue('--count-progress'),'0.984375');assert.equal(row.textContent,'Completed: 80','repeated rendering retains the exact accepted count');x.restore.dom.frames.flush(2000);assert.equal(row.textContent,'Completed: 80');
  x.replace(root);x.show(root);assert.equal(x.restore.dom.frames.pending,0);
  const restored=requestOutcomes(outcomeMetrics,false);x.replace(restored);x.show(restored);assert.equal(x.restore.dom.frames.pending,0);
 }finally{x.close();}
});
test('pause, hidden tab or page and reduced motion consume pending or active acceptance without resuming it',()=>{
 for(const kind of ['pause','hidden','page','system','override'])for(const active of [false,true]){
  const x=visualMotionHarness();try{
   const root=requestOutcomes(outcomeMetrics,false,{accepted:true}),row=root.querySelector('[data-request-count]');x.replace(root);if(active){x.show(root);x.restore.dom.frames.flush(600);assert.equal(row.textContent,'Completed: 80');}
   const control=document.querySelector('.visitor-motion-control');
   if(kind==='pause')control.click();else if(kind==='hidden'){document.hidden=true;document.dispatchEvent(new Event('visibilitychange'));}else if(kind==='page'){x.container.hidden=true;x.attributes(x.container);}else if(kind==='system')x.restore.dom.media.set('(prefers-reduced-motion: reduce)',true);else{document.documentElement.setAttribute('data-motion','reduce');x.attributes(document.documentElement);}
   assert.equal(row.textContent,'Completed: 80');assert.equal(x.restore.dom.frames.pending,0);
   if(kind==='pause')control.click();else if(kind==='system')x.restore.dom.media.set('(prefers-reduced-motion: reduce)',false);else if(kind==='page'){x.container.hidden=false;x.attributes(x.container);}else if(kind==='override'){document.documentElement.removeAttribute('data-motion');x.attributes(document.documentElement);}else{document.hidden=false;document.dispatchEvent(new Event('visibilitychange'));}
   x.show(root);x.replace(root);assert.equal(x.restore.dom.frames.pending,0);assert.equal(row.textContent,'Completed: 80');
  }finally{x.close();}
 }
});

test('the user-pause signal marks only the visitor\'s own pause and persists while reduced motion disables the control',()=>{
 const x=visualMotionHarness();try{
  const root=document.documentElement,control=document.querySelector('.visitor-motion-control'),held=()=>root.hasAttribute('data-visitor-user-paused');
  assert.equal(held(),false);document.hidden=true;document.dispatchEvent(new Event('visibilitychange'));assert.equal(root.getAttribute('data-visitor-motion'),'paused');assert.equal(held(),false);
  document.hidden=false;document.dispatchEvent(new Event('visibilitychange'));control.click();assert.equal(control.textContent,'Resume visual motion');assert.equal(root.getAttribute('data-visitor-motion'),'paused');assert.equal(held(),true);
  x.restore.dom.media.set('(prefers-reduced-motion: reduce)',true);assert.equal(control.disabled,true);assert.equal(control.textContent,'Visual motion: reduced');assert.equal(held(),true);
  x.restore.dom.media.set('(prefers-reduced-motion: reduce)',false);assert.equal(held(),true);
  root.setAttribute('data-motion','reduce');x.attributes(root);assert.equal(control.disabled,true);assert.equal(held(),true);
  root.removeAttribute('data-motion');x.attributes(root);assert.equal(held(),true);
  control.click();assert.equal(control.textContent,'Pause visual motion');assert.equal(root.getAttribute('data-visitor-motion'),'running');assert.equal(held(),false);
 }finally{x.close();}
});

test('replacing a summary finishes its old reveal and never revives it when reinserted',()=>{
 const x=visualMotionHarness();try{
  const first=requestOutcomes(outcomeMetrics,false,{accepted:true}),row=first.querySelector('[data-request-count]');x.replace(first);x.show(first);x.restore.dom.frames.flush(600);assert.equal(row.textContent,'Completed: 80');
  const second=requestOutcomes(outcomeMetrics,false,{accepted:true});x.replace(second);assert.equal(row.textContent,'Completed: 80');assert.equal(x.restore.dom.frames.pending,0);
  x.replace(first);x.show(second);x.show(first);assert.equal(x.restore.dom.frames.pending,0);assert.equal(row.textContent,'Completed: 80');
 }finally{x.close();}
});

test('detaching a pending summary consumes its reveal before the same page is reattached',()=>{
 const x=visualMotionHarness();try{
  const root=requestOutcomes(outcomeMetrics,false,{accepted:true});x.replace(root);x.container.remove();x.show(root,false);
  document.body.appendChild(x.container);x.show(root);assert.equal(x.restore.dom.frames.pending,0);assert.equal(root.querySelector('[data-request-count]').textContent,'Completed: 80');
 }finally{x.close();}
});

test('approved hero treatment adds concept artwork without numeric overlays or replay controls',()=>{
 const restore=installFakeDom();try{
  const hero=document.createElement('section');hero.className='r1-hero';document.body.appendChild(hero);
  const figure=document.createElement('figure'),caption=document.createElement('figcaption');caption.textContent='Concept illustration · not simulation output';figure.appendChild(caption);hero.appendChild(figure);
  const control=document.createElement('button');control.textContent='Run comparison';let runs=0;control.addEventListener('click',()=>runs++);hero.appendChild(control);
  decorateVisitors(document);decorateVisitors(document);
  assert.equal(hero.querySelectorAll('.visitor-ambient-art').length,1);assert.equal(figure.getAttribute('data-ambient-kind'),'rebalancing');assert.match(hero.textContent,/Concept illustration · not simulation output/);
  assert.equal(hero.querySelectorAll('button').length,1);assert.equal(runs,0);assert.doesNotMatch(hero.textContent,/48.hours|V12|65 min|countdown/);
 }finally{restore();}
});
test('the Dispatch hero stays text-only: no figure, artwork or ambient treatment is added',()=>{
 const restore=installFakeDom();try{
  const main=document.createElement('main');main.id='main';document.body.appendChild(main);
  const hero=document.createElement('section');hero.className='hero';main.appendChild(hero);
  decorateVisitors(document);decorateVisitors(document);
  assert.equal(hero.querySelector('figure,img,.visitor-ambient-art'),null);assert.equal(hero.hasAttribute('data-ambient-ready'),false);
  assert.equal(document.querySelectorAll('img[src="/diagrams/D-05-opportunity-cost.webp"]').length,0);
 }finally{restore();}
});

test('public reporting is sourced, labeled and separate from model results without starting a run',()=>{
 const restore=installFakeDom();try{
  const hero=document.createElement('section');hero.className='r1-hero';document.body.appendChild(hero);
  const art=document.createElement('figure');hero.appendChild(art);
  const results=document.createElement('section');results.id='results';document.body.appendChild(results);
  let runs=0;const run=document.createElement('button');run.addEventListener('click',()=>runs++);document.body.appendChild(run);
  decorateVisitors(document);decorateVisitors(document);
  const note=hero.querySelector('.visitor-field');assert.ok(note);
  assert.equal(hero.querySelectorAll('.visitor-field').length,1);
  assert.match(note.textContent,/Public reporting · not FleetLab simulation evidence/);
  const citation=note.querySelector('a');assert.equal(new URL(citation.getAttribute('href')).protocol,'https:');assert.match(citation.textContent,/↗$/);
  assert.ok(hero.children.indexOf(note)>hero.children.indexOf(art));assert.equal(results.textContent,'');assert.equal(runs,0);
 }finally{restore();}
});

test('fleet-day field notes follow lesson replacement and disappear for unsupported or generic frames',()=>{
 const restore=installFakeDom(),previous=globalThis.MutationObserver,callbacks=new Map();
 globalThis.MutationObserver=class{constructor(fn){this.fn=fn;}observe(target){callbacks.set(target,this.fn);}};
 try{
  const intro=document.createElement('div');document.body.appendChild(intro);
  const teaching=document.createElement('div');teaching.className='ops-teaching';intro.appendChild(teaching);
  const select=id=>{const frame=document.createElement('section');frame.className='teaching-frame';frame.setAttribute('data-frame',id);teaching.replaceChildren(frame);callbacks.get(teaching)?.();};
  select('depot-count');decorateVisitors(document);decorateVisitors(document);
  assert.equal(intro.querySelectorAll('.visitor-field').length,1);assert.match(intro.querySelector('.visitor-field').textContent,/Lyft/);
  select('staffing-readiness');assert.equal(intro.querySelectorAll('.visitor-field').length,1);assert.match(intro.querySelector('.visitor-field').textContent,/Waymo/);assert.doesNotMatch(intro.querySelector('.visitor-field').textContent,/Lyft/);
  select('region-launch');assert.equal(intro.querySelectorAll('.visitor-field').length,1);assert.match(intro.querySelector('.visitor-field').textContent,/As of late September 2026/);assert.match(intro.querySelector('.visitor-field a').textContent,/Covington · October 1, 2026 ↗/);
  for(const id of ['charging','capacity','unavailable']){select(id);assert.equal(intro.querySelectorAll('.visitor-field').length,0);}
  select('upload');assert.match(intro.querySelector('.visitor-field').textContent,/NTT/);assert.equal(teaching.querySelector('.visitor-field'),null);
 }finally{globalThis.MutationObserver=previous;restore();}
});

test('phone headers show the logo, Menu, the open navigation and Pause in their Tab order',()=>{
 const phone=file=>readFileSync(new URL(file,import.meta.url),'utf8').match(/@media\(max-width:767px\)\{[^@]*?(?:studio-menu|design-shell-menu)[^@]*/)[0];
 const order=(css,selector)=>Number(css.match(new RegExp(selector.replace(/[.[\]=]/g,'\\$&')+'\\{[^}]*?order:(\\d+)'))[1]);
 for(const [file,menu,nav,pause] of [['../../../playground/fleetlab/styles.css','.studio-header .studio-menu','.studio-header nav[data-expanded=true]','.studio-header .visitor-motion-control'],
  ['../hosted/brand.css','.design-shell-menu','.design-shell>.design-global-nav[data-expanded=true]','.design-shell>.visitor-motion-control']]){
  const css=phone(file);assert.ok(order(css,menu)<order(css,nav)&&order(css,nav)<order(css,pause),file);
 }
});

test('the hub limits panel is a named landmark',()=>{
 const html=readFileSync(new URL('../hosted/network-hub.html',import.meta.url),'utf8');
 assert.match(html,/<aside class="hub-boundary" aria-labelledby="hub-limits"><h2 id="hub-limits">/);
});

test('each Home "Open setup" link names the lesson it opens',()=>{
 const restore=installFakeDom();
 try{
  const home=document.createElement('main');home.className='studio-overview';document.body.appendChild(home);decorateVisitors(document);
  const labels=home.querySelectorAll('#visitor-insights a').filter(a=>a.textContent==='Open setup →').map(a=>a.getAttribute('aria-label'));
  assert.equal(labels.length,4);assert.equal(new Set(labels).size,4);for(const label of labels)assert.match(label,/^Open setup: \S/);
 }finally{restore();}
});
