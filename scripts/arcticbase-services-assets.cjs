const fs = require('fs');
const sharp = require('sharp');
const path = require('path');
const out = 'public/images/arcticbase-services';
fs.mkdirSync(out, { recursive: true });
const entries = [
  ['web', 'portfolio/sites/wwtravels.jpg', 'DIGITAL EXPERIENCES', 'DESIGN / DEVELOP / DELIVER'],
  ['social', 'portfolio/graphic/character-day.png', 'CONTENT COMMAND', 'STRATEGY / CONTENT / COMMUNITY'],
  ['graphic', 'portfolio/graphic/metamorphosis-forest.png', 'VISUAL EXPERIMENTS', 'IMAGE / TYPE / COMPOSITION'],
  ['video', 'portfolio/graphic/valorant-poster.png', 'POST PRODUCTION', 'ASSEMBLE / COLOUR / SOUND'],
  ['brand', 'portfolio/sites/unboxing.jpg', 'IDENTITY SYSTEMS', 'MARK / TYPE / MATERIAL'],
];
(async () => {
  const {execFileSync} = require('child_process');
  execFileSync('ffmpeg', ['-hide_banner','-loglevel','error','-y','-ss','1','-i','portfolio/Video-81823.mp4','-frames:v','1','-vf','scale=1200:-2',`${out}/video-frame.png`]);
  for (const [id, input, title, subtitle] of entries) {
    const source=id==='video'?`${out}/video-frame.png`:input;
    const preview = await sharp(source).resize(1200, 800, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 86 }).toBuffer();
    fs.writeFileSync(path.join(out, `${id}.webp`), preview);
    const art = await sharp(source).resize(690, 650, { fit: 'cover', position: 'top' }).png().toBuffer();
    const lines = Array.from({ length: 13 }, (_, i) => `<rect x="36" y="${185+i*35}" width="${[230,160,280,200,130][i%5]}" height="7" rx="3" fill="${i%3===0?'#b5c6df':'#56647a'}" opacity="${i%2?.6:1}"/>`).join('');
    const timeline = Array.from({length: 17}, (_,i)=>`<rect x="${38+i*67}" y="${735+(i%3)*20}" width="60" height="13" rx="2" fill="${['#788396','#414958','#b5c6df'][i%3]}"/>`).join('');
    let svg = `<svg width="1200" height="820" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
      <rect width="1200" height="820" fill="#101217"/><rect x="0" y="0" width="1200" height="52" fill="#20252f"/>
      <g fill="#e1e8f2" font-family="sans-serif"><text x="28" y="33" font-size="18" letter-spacing="4">ARCTICBASE / ${title}</text><text x="28" y="104" font-size="14" letter-spacing="3">${subtitle}</text>
      <text x="32" y="153" font-size="12" fill="#788396">${id==='web'?'EXPLORER / responsive-layout.tsx':id==='social'?'CAMPAIGN PLANNER / CONTENT LIBRARY':id==='video'?'MEDIA / SEQUENCE 01':id==='brand'?'SYSTEM / IDENTITY EXPLORATION':'LAYERS / ART DIRECTION'}</text></g>
      ${lines}<rect x="382" y="130" width="784" height="560" rx="9" fill="#20252f"/>
      <image x="430" y="146" width="690" height="525" preserveAspectRatio="xMidYMin slice" xlink:href="data:image/png;base64,${art.toString('base64')}"/>
      <path d="M28 711H1170" stroke="#414958"/><g fill="#788396" font-family="sans-serif" font-size="10"><text x="32" y="704">${id==='video'?'TIMELINE / VIDEO 01 / AUDIO 01':'WORKSPACE / CONCEPT STUDIES / ARCTICBASE PORTFOLIO'}</text></g>${timeline}</svg>`;
    if(id==='social'||id==='graphic') {
      const artworks=id==='social'?['character-day.png','powerbi-event.png','ibt-event.png']:['metamorphosis-forest.png','metamorphosis-pc.png','valorant-poster.png'];
      const images=await Promise.all(artworks.map(f=>sharp('portfolio/graphic/'+f).resize(340,560,{fit:'cover'}).png().toBuffer()));
      svg=`<svg width="1200" height="820" xmlns="http://www.w3.org/2000/svg"><rect width="1200" height="820" fill="#101217"/><g fill="#e1e8f2" font-family="sans-serif"><text x="42" y="65" font-size="24" letter-spacing="5">${id==='social'?'SOCIAL / CONTENT COMMAND':'GRAPHIC LAB / SELECTED EXPLORATIONS'}</text><text x="42" y="102" font-size="13" fill="#788396" letter-spacing="3">${id==='social'?'CONTENT LIBRARY / CAMPAIGN PLANNING / VERTICAL FORMATS':'ART DIRECTION / TYPE / PRINT / DIGITAL'}</text></g>${images.map((im,i)=>`<rect x="${38+i*380}" y="143" width="352" height="575" fill="#414958"/><image x="${44+i*380}" y="149" width="340" height="560" href="data:image/png;base64,${im.toString('base64')}"/>`).join('')}<g fill="#b5c6df" font-family="sans-serif" font-size="14"><text x="44" y="756">${id==='social'?'MON / CONCEPT':'01 / IMAGE STUDY'}</text><text x="424" y="756">${id==='social'?'WED / CREATE':'02 / COMPOSITION'}</text><text x="804" y="756">${id==='social'?'FRI / PUBLISH':'03 / CAMPAIGN ART'}</text></g></svg>`;
    }
    if(id==='brand')svg=`<svg width="1200" height="820" xmlns="http://www.w3.org/2000/svg"><rect width="1200" height="820" fill="#e1e8f2"/><g fill="#101217" font-family="sans-serif"><text x="55" y="65" font-size="18" letter-spacing="5">ARCTICBASE / IDENTITY SYSTEM</text><text x="45" y="225" font-size="115" font-weight="700" letter-spacing="-8">ARCTICBASE</text><text x="55" y="278" font-size="17" letter-spacing="10">CREATIVE BY NATURE.</text><text x="55" y="405" font-size="80">Aa Bb Cc</text><text x="55" y="457" font-size="19" letter-spacing="3">FORM / VOICE / PERSONALITY</text></g>${['#101217','#20252f','#414958','#788396','#b5c6df'].map((c,i)=>`<rect x="${55+i*220}" y="522" width="210" height="125" fill="${c}"/><text x="${55+i*220}" y="675" font-family="monospace" font-size="18" fill="#414958">${c.toUpperCase()}</text>`).join('')}<path d="M55 721H1145" stroke="#788396"/><text x="55" y="768" fill="#414958" font-size="17" font-family="sans-serif" letter-spacing="4">01 / WORDMARK     02 / TYPOGRAPHY     03 / COLOUR SYSTEM</text></svg>`;
    await sharp(Buffer.from(svg)).png().toFile(path.join(out, `${id}-screen.png`));
  }
  // Actual supplied footage for the production screen and panel.
  fs.copyFileSync('portfolio/ai-vidies.webm', `${out}/production.webm`);
  console.log('Created five portfolio previews and five screen atlases.');
})();
