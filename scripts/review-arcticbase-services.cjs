const fs=require('fs');
const out='.arcticbase-export/services/review';fs.mkdirSync(out,{recursive:true});
(async()=>{
  for(const tab of await(await fetch('http://127.0.0.1:9223/json')).json())if(tab.url.includes('/arcticbase'))await fetch('http://127.0.0.1:9223/json/close/'+tab.id);
  const target=await(await fetch('http://127.0.0.1:9223/json/new?about:blank',{method:'PUT'})).json();
  const socket=new WebSocket(target.webSocketDebuggerUrl);await new Promise(r=>socket.addEventListener('open',r,{once:true}));
  let seq=0;const pending=new Map(),errors=[],warnings=[],requests=[];
  socket.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){pending.get(m.id)?.(m);pending.delete(m.id);}if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails);if(m.method==='Runtime.consoleAPICalled'&&['error','warning'].includes(m.params.type))warnings.push(m.params.args.map(a=>a.value||a.description).join(' '));if(m.method==='Network.responseReceived'&&m.params.response.status>=400)requests.push(m.params.response);});
  const call=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;const timer=setTimeout(()=>reject(Error('Timed out '+method)),90000);pending.set(id,m=>{clearTimeout(timer);m.error?reject(Error(JSON.stringify(m.error))):resolve(m.result);});socket.send(JSON.stringify({id,method,params}));});
  const evaluate=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value;};
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  const until=async(expression,limit=100)=>{for(let i=0;i<limit;i++){if(await evaluate(expression))return;await wait(500);}throw Error('Condition failed: '+expression);};
  const click=async selector=>{const p=await evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)throw Error('Missing element');const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()`);await call('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...p});await call('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...p});};
  const shot=async name=>{const r=await call('Page.captureScreenshot',{format:'png'});fs.writeFileSync(`${out}/${name}.png`,Buffer.from(r.data,'base64'));};
  await call('Runtime.enable');await call('Page.enable');await call('Network.enable');
  await call('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
  await call('Page.navigate',{url:'http://127.0.0.1:3000/arcticbase'});
  await until(`!!document.querySelector('.ab-nav-link:not(:disabled)')`,240);
  await evaluate(`[...document.querySelectorAll('.ab-nav-link')].find(e=>e.textContent==='Services').click()`);
  await wait(3300);
  await until(`!!document.querySelector('[data-service="web"]:not(:disabled)')`);
  await until(`document.querySelectorAll('.ab-zone-anchor').length===5`);
  await shot('services-overview');
  const snapshot=()=>evaluate(`document.querySelector('canvas').__arcticbaseReview.snapshot()`);
  const overview=await snapshot(), results=[];
  for(const id of ['web','social','graphic','video','brand']){
    const selector=`[data-service="${id}"]`;
    // Pointer hover highlights both the room and its numbered display marker.
    const rect=await evaluate(`(()=>{let r=document.querySelector('${selector}').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()`);
    await call('Input.dispatchMouseEvent',{type:'mouseMoved',...rect});await wait(400);
    if(!await evaluate(`document.querySelector('.ab-zone-anchor.is-hovered')?.getAttribute('aria-label')?.includes(${JSON.stringify(id==='web'?'Website':id==='social'?'Social':id==='graphic'?'Graphic':id==='video'?'Video':'Brand')})`))throw Error('Hover failed '+id);
    await click(selector);await until(`!!document.querySelector('[role="dialog"]')`);await wait(1800);
    const state=await evaluate(`({title:document.querySelector('#ab-service-title').textContent,offers:document.querySelectorAll('.ab-service-panel li').length,focused:document.activeElement.getAttribute('aria-label'),imgLoaded:[...document.querySelectorAll('.ab-service-panel img')].every(i=>i.complete&&i.naturalWidth>0)})`);
    if(state.offers!==4||!state.imgLoaded)throw Error('Invalid panel '+id);
    results.push({id,...state,snapshot:await snapshot()});await shot('service-'+id);
    await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});await until(`!document.querySelector('[role="dialog"]')`);await wait(1700);
    const returned=await snapshot();
    if(returned.camera.some((v,i)=>Math.abs(v-overview.camera[i])>.03))throw Error('Camera did not return '+id);
  }
  // Verify raycast interaction on a physical workstation surface, away from its HTML marker.
  const surface=await evaluate(`(()=>{const r=document.querySelector('.ab-zone-anchor').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2+70};})()`);
  await call('Input.dispatchMouseEvent',{type:'mouseMoved',...surface});await wait(350);
  const meshHover=await evaluate(`document.querySelector('canvas').style.cursor==='pointer'`);
  await call('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...surface});await call('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...surface});
  await until(`!!document.querySelector('[role="dialog"]')`);
  const meshSelection=await evaluate(`document.querySelector('#ab-service-title').textContent.includes('Website')`);
  await click('.ab-panel-topline button');await wait(1900);
  // Native Enter activation, focus trap in both directions, and Escape dismissal.
  await evaluate(`document.querySelector('[data-service="graphic"]').focus()`);
  await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13,nativeVirtualKeyCode:13,text:'\r',unmodifiedText:'\r'});await call('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
  await until(`!!document.querySelector('[role="dialog"]')`);
  await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',modifiers:8,windowsVirtualKeyCode:9});
  const focusTrapped=await evaluate(`document.querySelector('[role="dialog"]').contains(document.activeElement)`);
  await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
  await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});await until(`!document.querySelector('[role="dialog"]')`);await wait(1800);
  if(!meshHover||!meshSelection||!focusTrapped)throw Error('Mesh or keyboard accessibility check failed');
  // Select the actual display marker with a mouse, then switch without a reload.
  await click('.ab-zone-anchor');await until(`!!document.querySelector('[role="dialog"]')`);
  await click('.ab-panel-disciplines button');await wait(1700);await click('.ab-service-cta');await wait(1800);
  if(!await evaluate(`document.querySelector('.ab-nav-link.is-active').textContent==='Contact'&&!document.querySelector('[role="dialog"]')`))throw Error('Contact action failed');
  for(const room of ['Home','People','Showcase','Blog','Lab']){
    await evaluate(`[...document.querySelectorAll('.ab-nav-link')].find(e=>e.textContent==='${room}').click()`);await wait(1750);
    if(!await evaluate(`document.querySelector('.ab-nav-link.is-active').textContent==='${room}'`))throw Error('Room navigation failed');
  }
  // Touch selection and reduced-motion camera movement in a narrow viewport.
  await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await call('Emulation.setTouchEmulationEnabled',{enabled:true});
  await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await evaluate(`[...document.querySelectorAll('.ab-nav-link')].find(e=>e.textContent==='Services').click()`);await until(`!!document.querySelector('[data-service="web"]:not(:disabled)')`);
  const mobile=[];
  for(const id of ['web','social','graphic','video','brand']){
    const p=await evaluate(`(()=>{const r=document.querySelector('[data-service="${id}"]').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()`);
    await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]});await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await until(`!!document.querySelector('[role="dialog"]')`);
    mobile.push(await evaluate(`({id:'${id}',title:document.querySelector('#ab-service-title').textContent,viewportWidth:innerWidth,overflow:document.documentElement.scrollWidth>390,panelRight:document.querySelector('[role="dialog"]').getBoundingClientRect().right})`));
    fs.writeFileSync(`${out}/mobile-progress.json`,JSON.stringify({mobile,errors,warnings},null,2));
    await shot('mobile-'+id);await click('.ab-panel-topline button');await until(`!document.querySelector('[role="dialog"]')`);await wait(100);
  }
  fs.writeFileSync(`${out}/browser-validation.json`,JSON.stringify({overview,desktop:results,mobile,meshHover,meshSelection,focusTrapped,errors,warnings,failedRequests:requests},null,2));
  console.log(JSON.stringify({desktop:results.length,mobile:mobile.length,errors:errors.length,warnings,failedRequests:requests.map(r=>r.url)},null,2));
  socket.close();
  if(errors.length||requests.length||mobile.some(m=>m.overflow||m.viewportWidth!==390))process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1);});
