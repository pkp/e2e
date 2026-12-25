// Seen beside the PR review of pkp/pkp-lib#13767 round 9, the same on main (ojs 72ce089930, ui-library 2d8999b932): on "Body Text",
// text typed right after "Cite" is lost, mid-sentence too. U48 A28 has the mechanism. Facts only.
//   PROBE_FEATURE=pr-13767 PROBE_AGENT=<id> node bin/probe.js ojs shared/playwright/checks/sync/pkp-lib-13767/typing.js
const {forEachApp, launch, signIn, shot, record, tag, idle} = require('../../../probe');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
forEachApp(async (app) => {
  const P='../../../pages/';
  const {WorkflowPage}=require(P+'WorkflowPage.js'); const {BodyTextPage}=require(P+'JatsBodyTextPages.js');
  const p=tag('rrtype');
  const j=await app.api.createContext({tag:p,context:{name:p,acronym:'RRC',contactName:'C',contactEmail:`${p}c@mail.test`},plugins:{citationstylelanguageplugin:{enabled:true}},users:[{username:`${p}mgr`,roles:['manager'],givenName:'M',familyName:'M'},{username:`${p}au`,roles:['author'],givenName:'A',familyName:'A'}]});
  const J=j.path||p;
  const r=await app.api.createSubmission({tag:`${p}s`,context:J,submitter:`${p}au`,title:p,citationsRaw:['Alpha, A. (2020). One.','Beta, B. (2021). Two.'],decisions:['skipExternalReview','sendToProduction']});
  const {page,close}=await launch(app); page.on('dialog',(d)=>d.accept().catch(()=>{}));
  try {
    await signIn(page,`${p}mgr`);
    const b=new BodyTextPage(page,new WorkflowPage(page,J));
    const say=async(k)=>{const v=await page.evaluate(()=>{const e=document.querySelector('sciflow-editor [contenteditable]')||document.querySelector('sciflow-editor').shadowRoot.querySelector('[contenteditable]');return {text:e.innerText,html:e.innerHTML.slice(0,700)}});record('facts',{[k]:v},{merge:true});console.log(k,JSON.stringify(v));};
    const cite=async(n)=>{ if(!(await b.referenceItems().first().isVisible())) await b.sectionHeading('references').click(); await b.citeButton(b.referenceItems().nth(n)).click(); await sleep(700);};
    const type=(t)=>page.keyboard.type(t,{delay:60});
    const where=()=>page.evaluate(()=>{const a=document.activeElement;return a.tagName+(a.shadowRoot&&a.shadowRoot.activeElement?'>'+a.shadowRoot.activeElement.className:'')});
    await b.open(r.submissionId,r.publicationId); await sleep(1000);
    await b.editor().click(); await type('Start '); await cite(0); await say('1 Cite pressed'); record('facts',{focus:await where()},{merge:true}); console.log('focus',await where());
    await type(' typed straight on'); await sleep(500); await say('2 typed straight on after Cite');
    await page.keyboard.press('Enter'); await type('Second para'); await sleep(500); await say('3 Enter, a second paragraph');
    await b.open(r.submissionId,r.publicationId).catch(()=>{}); await sleep(1500);
    await b.editor().click(); await type('Again '); await cite(0);
    await page.keyboard.press('End'); await type(' after End'); await sleep(500); await say('4 End, then typed');
    await b.open(r.submissionId,r.publicationId).catch(()=>{}); await sleep(1500);
    await b.editor().click(); await type('One  two.'); for(let i=0;i<5;i++) await page.keyboard.press('ArrowLeft'); await cite(0); await type(' mid'); await sleep(500); await say('5 Cite mid-sentence, typed on');
    await shot(page,'typed',{viewport:true});
  } catch(e){console.log('ERR',e.stack);} finally {await close();}
});
