"use client";

import { Html } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { Color, Mesh, MeshStandardMaterial, Vector3, type Object3D } from "three";
import gsap from "gsap";

// Editorial content is deliberately independent of geometry and camera code.
export const SERVICES = [
  { id: "web", object: "WebDevelopment", title: "Website & App Development", short: "Web & App", intro: "Build digital experiences that look exceptional and work seamlessly.", offers: ["Website development", "E-commerce development", "Application development", "UI/UX design"], deliverables: "Responsive websites, online stores, app interfaces, interactive prototypes and design systems.", alt: "Website design from the supplied Arcticbase portfolio", eye: [-5.68,5.91,1.7], look: [-5.68,8.11,1.4] },
  { id: "social", object: "SocialMedia", title: "Social Media Marketing", short: "Social Media", intro: "Create meaningful digital presence and engaging social campaigns.", offers: ["Social media strategy", "Content planning", "Creative campaigns", "Social media management"], deliverables: "Content calendars, campaign concepts, platform-ready posts, reels and community guidelines.", alt: "Creative campaign artwork from the supplied portfolio", eye: [-3.5,5.91,1.7], look: [-3.5,8.11,1.4] },
  { id: "graphic", object: "GraphicDesign", title: "Graphic Design", short: "Graphic Design", intro: "Turn ideas into powerful visual communication.", offers: ["Social media creatives", "Campaign designs", "Marketing materials", "Digital and print graphics"], deliverables: "Campaign artwork, posters, social assets, publication layouts and print-ready production files.", alt: "Metamorphosis artwork from the supplied graphic design portfolio", eye: [-1.32,5.91,1.7], look: [-1.32,8.11,1.4] },
  { id: "video", object: "VideoProduction", title: "Video Production", short: "Video Production", intro: "Create cinematic content that captures attention.", offers: ["Creative direction", "Video production", "Reels and short-form content", "Video editing and motion graphics"], deliverables: "Creative treatments, edited films, vertical cuts, motion graphics and platform-ready exports.", alt: "A frame from the supplied production footage", eye: [-4.05,3.55,2.15], look: [-5.6,4.95,1.25] },
  { id: "brand", object: "BrandDesign", title: "Brand Design", short: "Brand Design", intro: "Build distinctive identities that people recognise and remember.", offers: ["Brand identity", "Logo design", "Typography and colour systems", "Brand guidelines"], deliverables: "Identity systems, logo suites, typography and colour specifications, packaging concepts and guideline books.", alt: "Identity application from the supplied portfolio", eye: [-3.0,3.55,2.05], look: [-1.27,4.95,1.3] },
] as const;
export type ServiceId = typeof SERVICES[number]["id"];

export function serviceFromObject(object: Object3D | null): ServiceId | null {
  for (let o=object; o; o=o.parent) {
    const def=SERVICES.find(s=>o.name===`AB_Service_${s.object}`);
    if (def) return def.id;
  }
  return null;
}

export function ServiceAnchors({ scene, selected, hovered, onHover, onSelect }: { scene: Object3D; selected: ServiceId | null; hovered: ServiceId | null; onHover: (id: ServiceId | null)=>void; onSelect: (id: ServiceId)=>void }) {
  const { invalidate, gl } = useThree();
  useEffect(()=>{gl.domElement.style.cursor=hovered&&!selected?'pointer':'';return ()=>{gl.domElement.style.cursor='';};},[gl,hovered,selected]);
  useEffect(()=>{
    // Isolate shared glTF materials by service before animating them.
    const cache = new Map<string, MeshStandardMaterial>();
    const originals = new Map<Mesh, Mesh["material"]>();
    scene.traverse(o=>{
      if (!(o instanceof Mesh)) return;
      const id=serviceFromObject(o);
      const old=o.material;
      const clone=(m: MeshStandardMaterial)=>{
        if (!m.isMeshStandardMaterial) return m;
        const key=m.uuid+":"+(id||"environment");
        if (!cache.has(key)) {
          const c=m.clone(); c.userData.abBaseColor=c.color.clone(); c.userData.abBaseEmission=c.emissive.clone(); c.userData.abBaseIntensity=c.emissiveIntensity; c.userData.abService=id;
          cache.set(key,c);
        }
        return cache.get(key)!;
      };
      originals.set(o,old);
      o.material=Array.isArray(old)?old.map(m=>clone(m as MeshStandardMaterial)):clone(old as MeshStandardMaterial);
    });
    return ()=>{originals.forEach((m,o)=>{o.material=m;});cache.forEach(m=>m.dispose());};
  },[scene]);
  useEffect(()=>{
    const tweens: gsap.core.Tween[]=[]; const done=new Set<string>();
    scene.traverse(o=>{
      if (!(o instanceof Mesh)) return;
      for (const m of (Array.isArray(o.material)?o.material:[o.material]) as MeshStandardMaterial[]) {
        if (done.has(m.uuid)||!m.userData.abBaseColor) continue;
        done.add(m.uuid);
        const id=m.userData.abService;const active=id===(selected||hovered);
        const target=(m.userData.abBaseColor as Color).clone().multiplyScalar(selected&&!active? .62:1);
        const glow=(m.userData.abBaseEmission as Color).clone();
        if(active)glow.lerp(new Color("#B5C6DF"),.12);
        const duration=window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:.3;
        tweens.push(gsap.to(m.color,{r:target.r,g:target.g,b:target.b,duration,onUpdate:invalidate}));
        tweens.push(gsap.to(m.emissive,{r:glow.r,g:glow.g,b:glow.b,duration,onUpdate:invalidate}));
      }
    });
    return ()=>tweens.forEach(t=>t.kill());
  },[hovered,selected,scene,invalidate]);
  return <>{SERVICES.map((s,i)=>{
    const anchor=scene.getObjectByName(`AB_Anchor_${s.object}`);
    if(!anchor)return null;
    return <Html key={s.id} position={anchor.getWorldPosition(new Vector3())} center distanceFactor={5} zIndexRange={[3,1]} style={{pointerEvents:selected?'none':'auto',visibility:selected?'hidden':'visible'}}>
      <button className={`ab-zone-anchor ${hovered===s.id?'is-hovered':''}`} aria-label={`Explore ${s.title}`} onPointerEnter={()=>onHover(s.id)} onPointerLeave={()=>onHover(null)} onFocus={()=>onHover(s.id)} onBlur={()=>onHover(null)} onClick={()=>onSelect(s.id)} tabIndex={selected?-1:0}>
        <span>{String(i+1).padStart(2,'0')}</span><strong>{s.short}</strong>
      </button>
    </Html>;
  })}</>;
}

export function ServicesInterface({ selected, hovered, flying, onHover, onSelect, onClose, onContact }: { selected: ServiceId | null; hovered: ServiceId | null; flying: boolean; onHover:(id:ServiceId|null)=>void; onSelect:(id:ServiceId)=>void; onClose:()=>void; onContact:()=>void }) {
  const service=SERVICES.find(s=>s.id===selected);
  const panel=useRef<HTMLElement>(null);
  const close=useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    if (!selected)return;
    const trigger=document.activeElement as HTMLElement|null;
    close.current?.focus();
    const key=(e:KeyboardEvent)=>{
      if(e.key==='Escape'){e.preventDefault();onClose();}
      if(e.key==='Tab'){
        const els=Array.from(panel.current?.querySelectorAll<HTMLElement>('button,a[href]')||[]);
        const first=els[0],last=els.at(-1);
        if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}
        else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}
      }
    };
    document.addEventListener('keydown',key);
    return ()=>{document.removeEventListener('keydown',key);if(trigger?.isConnected)trigger.focus();};
  },[selected,onClose]);
  return <>
    <section className={`ab-service-index ${selected?'has-selection':''}`} aria-label="Explore Arcticbase services">
      <div className="ab-services-caption"><span>THE SERVICES ATELIER</span><p>Five disciplines. One creative space.</p><small>Explore a workstation or choose a discipline below.</small></div>
      <div className="ab-services-switcher">{SERVICES.map((s,i)=><button key={s.id} data-service={s.id} className={selected===s.id||hovered===s.id?'is-active':''} aria-pressed={selected===s.id} disabled={flying} onPointerEnter={()=>onHover(s.id)} onPointerLeave={()=>onHover(null)} onFocus={()=>onHover(s.id)} onBlur={()=>onHover(null)} onClick={()=>onSelect(s.id)}><span>0{i+1}</span>{s.short}</button>)}</div>
    </section>
    {service?<aside key={service.id} ref={panel} className="ab-service-panel" role="dialog" aria-modal="true" aria-labelledby="ab-service-title" aria-describedby="ab-service-intro">
      <div className="ab-panel-topline"><span>ARCTICBASE / DISCIPLINE 0{SERVICES.indexOf(service)+1}</span><button ref={close} onClick={onClose} aria-label="Close service and return to room">Back to room <span aria-hidden>↗</span></button></div>
      <p className="ab-panel-kicker">Ideas become experiences.</p><h1 id="ab-service-title">{service.title}</h1><p id="ab-service-intro" className="ab-panel-intro">{service.intro}</p>
      <figure className="ab-service-preview">{service.id==='video'?<video src="/images/arcticbase-services/production.webm" poster="/images/arcticbase-services/video.webp" controls playsInline preload="none" aria-label="Arcticbase portfolio video"/>:<img src={`/images/arcticbase-services/${service.id}.webp`} alt={service.alt} width={1200} height={800}/>}<figcaption>SELECTED WORK / ARCTICBASE PORTFOLIO</figcaption></figure>
      <h2>What we offer</h2><ul>{service.offers.map((offer,i)=><li key={offer}><span>0{i+1}</span>{offer}</li>)}</ul>
      <h2>What we create</h2><p className="ab-deliverables">{service.deliverables}</p>
      <button className="ab-service-cta" onClick={onContact}>Start a project <span aria-hidden>↗</span></button>
      <div className="ab-panel-disciplines" aria-label="Other disciplines">{SERVICES.filter(s=>s.id!==selected).map(s=><button key={s.id} onClick={()=>onSelect(s.id)}>{s.short} ↗</button>)}</div>
    </aside>:null}
  </>;
}
