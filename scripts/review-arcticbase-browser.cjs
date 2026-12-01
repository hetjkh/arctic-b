const fs = require('fs');
const output = process.argv[2] || '.arcticbase-export';
fs.mkdirSync(output, { recursive: true });
(async () => {
  const health = await fetch('http://localhost:3000/arcticbase', { method: 'HEAD', signal: AbortSignal.timeout(10000) });
  if (!health.ok) throw Error('Local page is unavailable: HTTP ' + health.status);
  // This is an isolated review profile; release previous review tabs and their GPU contexts.
  for (const page of await (await fetch('http://127.0.0.1:9223/json')).json()) {
    if (page.type === 'page') await fetch('http://127.0.0.1:9223/json/close/' + page.id);
  }
  const target = await (await fetch('http://127.0.0.1:9223/json/new?about:blank', { method: 'PUT' })).json();
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise(r => socket.addEventListener('open', r, { once: true }));
  let id = 0;
  const pending = new Map(), errors = [], consoleErrors = [];
  socket.addEventListener('message', e => {
    const msg = JSON.parse(e.data);
    if (msg.id) { pending.get(msg.id)?.(msg); pending.delete(msg.id); }
    if (msg.method === 'Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails);
    if (msg.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(msg.params.type)) consoleErrors.push(msg.params.args.map(a => a.value || a.description).join(' '));
  });
  const call = (method, params = {}) => new Promise((resolve, reject) => {
    const key = ++id;
    const timer = setTimeout(() => { pending.delete(key); reject(Error('Timeout: ' + method)); }, 45000);
    pending.set(key, msg => { clearTimeout(timer); msg.error ? reject(Error(JSON.stringify(msg.error))) : resolve(msg.result); });
    socket.send(JSON.stringify({ id: key, method, params }));
  });
  await call('Runtime.enable'); await call('Page.enable');
  await call('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await call('Page.navigate', { url: 'http://localhost:3000/arcticbase' });
  let state;
  for (let attempt = 0; attempt < 45; attempt++) {
    await new Promise(r => setTimeout(r, 2000));
    state = (await call('Runtime.evaluate', { expression: `JSON.stringify({ready:!!document.querySelector('.ab-nav-link:not(:disabled)'),loading:document.querySelector('.ab-loader')?.innerText,canvas:!!document.querySelector('canvas')})`, returnByValue: true })).result.value;
    if (JSON.parse(state).ready) break;
  }
  if (!JSON.parse(state).ready || !JSON.parse(state).canvas) throw Error('Studio did not finish loading; screenshots were not overwritten.');
  await new Promise(r => setTimeout(r, 1500));
  const shot = await call('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(output + '/repaired-home.png', Buffer.from(shot.data, 'base64'));
  const snapshots = {};
  const evaluate = async expression => (await call('Runtime.evaluate', { expression, returnByValue: true })).result.value;
  const snapshot = async () => JSON.parse(await evaluate(`JSON.stringify(document.querySelector('canvas')?.__arcticbaseReview?.snapshot() || {})`));
  snapshots.home = await snapshot();
  if (process.argv.includes('--shadows-ab')) {
    await evaluate(`document.querySelector('canvas')?.__arcticbaseReview?.shadows(false)`);
    await new Promise(r => setTimeout(r, 2000));
    const disabled = await call('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(output + '/home-shadows-disabled.png', Buffer.from(disabled.data, 'base64'));
    await evaluate(`document.querySelector('canvas')?.__arcticbaseReview?.shadows(true)`);
    await new Promise(r => setTimeout(r, 2000));
  }
  console.log(state, 'runtime errors:', errors.length);
  for (const room of ['People', 'Services', 'Showcase', 'Blog', 'Lab', 'Contact']) {
    await call('Runtime.evaluate', { expression: `[...document.querySelectorAll('.ab-nav-link')].find(b=>b.textContent==='${room}')?.click()` });
    await new Promise(r => setTimeout(r, 3300));
    const image = await call('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(`${output}/repaired-${room.toLowerCase()}.png`, Buffer.from(image.data, 'base64'));
    snapshots[room.toLowerCase()] = await snapshot();
    console.log('Captured', room);
  }
  fs.writeFileSync(output + '/browser-review.json', JSON.stringify({ state: JSON.parse(state), errors, consoleErrors, snapshots }, null, 2));
  await call('Page.close'); socket.close();
})().catch(e => { console.error(e); process.exit(1); });
