// Which ways off a page count as leaving a text box first (they raise "change", so the page may ask "Leave site?")? Headed
// Chromium, real pointer and keys through XTEST (x.py), a bare page whose question is set on "change", as the app's is.
// Playwright's own pages always count as focused, so the kit cannot show this. Needs Xvfb, python3, libXtst. From the repo root:
//   NODE_PATH=$PWD/node_modules xvfb-run -a -s "-screen 0 1000x700x24" node <this folder>/run.js <way>
// ways: bar 500 63 (press the address bar, type another) · ctrll · press 95 63 ("Reload") · press 22 63 ("Back") ·
//       press 257 20 (the tab's cross) · press 292 20 (new tab) · f5 · ctrlr · altleft · ctrlw
const {spawn,execFileSync}=require('child_process'),fs=require('fs'),path=require('path'),os=require('os');
const D=__dirname,P=D+'/profile-'+process.pid,sleep=ms=>new Promise(r=>setTimeout(r,ms));
const x=(...a)=>execFileSync('python3',[D+'/x.py',...a.map(String)]);
(async()=>{
 const bin=require('playwright').chromium.executablePath();
 const c=spawn(bin,['--no-first-run','--no-sandbox','--window-position=0,0','--window-size=1000,700','--remote-debugging-port=0','--user-data-dir='+P,'file://'+D+'/page.html'],{stdio:'ignore'});
 try{
 for(let i=0;i<60&&!fs.existsSync(P+'/DevToolsActivePort');i++)await sleep(500); await sleep(1500);
 const port=fs.readFileSync(P+'/DevToolsActivePort','utf8').split('\n')[0];
 const t=(await(await fetch(`http://127.0.0.1:${port}/json`)).json()).find(q=>q.type==='page');
 const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0;const w={},dl=[];
 ws.onmessage=m=>{m=JSON.parse(m.data);if(m.id)w[m.id](m.result);else if(m.method==='Page.javascriptDialogOpening')dl.push(m.params.type)};
 const s=(method,params={})=>new Promise(r=>{w[++id]=r;ws.send(JSON.stringify({id,method,params}))});
 const ev=async e=>(await s('Runtime.evaluate',{expression:e,returnByValue:true})).result?.value;
 await s('Page.enable');
 await s('Page.navigate',{url:'file://'+D+'/page.html?2'});await sleep(1000);
 const top=await ev('outerHeight-innerHeight');
 x('click',300,top+200);await sleep(300);x('type','draft');await sleep(400);
 console.log('typed',await ev('a.value'),await ev('JSON.stringify([ev,document.hasFocus()])'));
 const how=process.argv[2];
 const st=()=>ev('JSON.stringify([ev,document.hasFocus()])');
 const X=process.argv[3],Y=process.argv[4];
 if(how==='bar'){x('click',X,Y);await sleep(700);console.log('bar pressed',await st());x('mod','Control_L','a');x('type','about:blank');x('key','Return');}
 if(how==='press'){x('click',X,Y);}
 if(how==='ctrll'){x('mod','Control_L','l');await sleep(700);console.log('ctrl+l',await st());x('type','about:blank');x('key','Return');}
 if(how==='f5')x('key','F5'); if(how==='ctrlr')x('mod','Control_L','r'); if(how==='altleft')x('mod','Alt_L','Left');
 if(how==='ctrlw')x('mod','Control_L','w');
 await sleep(1500);console.log(how,X||'',Y||'','dialogs',dl, 'page now',await Promise.race([ev('location.href.slice(-20)+" box:"+(window.a&&a.value)'),sleep(1500).then(()=>'(no answer: question open or tab gone)')]));
 }finally{c.kill();await sleep(500);fs.rmSync(P,{recursive:true,force:true});}
 process.exit(0)})().catch(e=>{console.log('ERR',e);process.exit(1)});
