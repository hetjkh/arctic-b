const fs=require('fs');
(async()=>{
const tabs=await(await fetch('http://127.0.0.1:9223/json')).json();const tab=tabs.find(t=>t.url.includes('/arcticbase'));if(!tab)throw Error('No studio tab');
const ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r,{once:true}));let id=0;const p=new Map();ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id)p.get(m.id)?.(m.result);});const call=(method,params={})=>new Promise(r=>{p.set(++id,r);ws.send(JSON.stringify({id,method,params}));});
const r=await call('Runtime.evaluate',{expression:process.argv[2]||`JSON.stringify({dialog:!!document.querySelector('[role="dialog"]'),buttons:[...document.querySelectorAll('[data-service]')].map(b=>({id:b.dataset.service,disabled:b.disabled,rect:b.getBoundingClientRect().toJSON(),hit:document.elementFromPoint(b.getBoundingClientRect().x+20,b.getBoundingClientRect().y+20)?.outerHTML.slice(0,350)})),anchors:[...document.querySelectorAll('.ab-zone-anchor')].map(b=>({label:b.getAttribute('aria-label'),rect:b.getBoundingClientRect().toJSON()})),body:document.body.innerText.slice(-1800)})`,returnByValue:true});console.log(r.result);
const s=await call('Page.captureScreenshot',{format:'png'});fs.writeFileSync('.arcticbase-export/services/review/current.png',Buffer.from(s.data,'base64'));ws.close();
})().catch(e=>{console.error(e);process.exit(1)});
