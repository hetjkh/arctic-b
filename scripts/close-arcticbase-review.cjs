(async()=>{
  const v=await(await fetch('http://127.0.0.1:9223/json/version')).json();
  const ws=new WebSocket(v.webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r,{once:true}));
  ws.send(JSON.stringify({id:1,method:'Browser.close'}));setTimeout(()=>process.exit(0),1500);
})().catch(()=>process.exit(0));
