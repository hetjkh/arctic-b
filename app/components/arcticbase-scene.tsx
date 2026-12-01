"use client";

import { Canvas, useThree, type ThreeEvent } from "@react-three/fiber";
import { SERVICES, ServiceAnchors, ServicesInterface, serviceFromObject, type ServiceId } from "./arcticbase-services";
import { OrbitControls, useGLTF, useProgress } from "@react-three/drei";
import { StudioLighting, StudioPostProcessing } from "./arcticbase-lighting";
import gsap from "gsap";
import {
  Suspense,
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useCallback,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import {
  AnimationMixer,
  ACESFilmicToneMapping,
  Box3,
  LoopRepeat,
  Mesh,
  NoColorSpace,
  PCFShadowMap,
  SRGBColorSpace,
  Vector3,
  type Material,
  type Object3D,
  type Texture,
} from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import "./arcticbase-studio.css";

const MODEL_URL = "/models/arcticbase-studio.glb?v=services-20261127-final";

/** Blender Z-up → glTF / Three.js Y-up */
function blenderToThree(x: number, y: number, z: number) {
  return new Vector3(x, z, -y);
}

type RoomId =
  | "home"
  | "services"
  | "showcase"
  | "people"
  | "blog"
  | "lab"
  | "contact";

type RoomDef = {
  id: RoomId;
  label: string;
  eye: [number, number, number];
  look: [number, number, number];
};

/** Exact Blender section cameras from Arcticbase_Studio_Updated.blend */
const ROOMS: RoomDef[] = [
  {
    id: "home",
    label: "Home",
    eye: [4.8, -8.2, 2.9],
    look: [2.1605, -5.202, 2.6882],
  },
  {
    id: "services",
    label: "Services",
    eye: [-3.5, 3.65, 2.25],
    look: [-3.5, 6.6, 1.15],
  },
  {
    id: "showcase",
    label: "Showcase",
    eye: [-10.7, -5.1, 1.65],
    look: [-13.7528, -2.5292, 1.9178],
  },
  {
    id: "people",
    label: "People",
    eye: [4.8, -7.2, 2.2],
    look: [1.7591, -4.6478, 1.7113],
  },
  {
    id: "blog",
    label: "Blog",
    eye: [-2.9, 4.95, 4.85],
    look: [-6.6066, 6.4387, 4.6373],
  },
  {
    id: "lab",
    label: "Lab",
    eye: [12.8, 1.25, 2.3],
    look: [9.6351, -1.0306, 1.4157],
  },
  {
    id: "contact",
    label: "Contact",
    eye: [6.9, -3.65, 1.85],
    look: [10.0472, -6.0679, 1.3511],
  },
];

type StudioNav = {
  service: ServiceId | null;
  setService: Dispatch<SetStateAction<ServiceId | null>>;
  hovered: ServiceId | null;
  setHovered: Dispatch<SetStateAction<ServiceId | null>>;
  room: RoomId;
  setRoom: (id: RoomId) => void;
  flying: boolean;
  setFlying: Dispatch<SetStateAction<boolean>>;
  ready: boolean;
  setReady: Dispatch<SetStateAction<boolean>>;
};

const NavContext = createContext<StudioNav | null>(null);

function useNav() {
  const ctx = useContext(NavContext);
  if (!ctx) throw new Error("NavContext missing");
  return ctx;
}

function LoaderOverlay() {
  const { progress, active, loaded, total } = useProgress();
  if (!active && progress >= 100) return null;

  const pct =
    total > 0
      ? Math.min(100, Math.round((loaded / total) * 100))
      : Math.min(100, Math.round(progress));

  return (
    <div className="ab-loader" aria-live="polite">
      <p className="ab-loader-kicker">Arcticbase</p>
      <p className="ab-loader-title">Loading studio</p>
      <div className="ab-loader-track" aria-hidden="true">
        <span style={{ width: `${pct}%` }} />
      </div>
      <p className="ab-loader-pct">{pct}%</p>
    </div>
  );
}

function visibleBounds(object: Object3D) {
  const box = new Box3();
  object.updateWorldMatrix(true, true);
  object.traverse((child) => {
    if (!child.visible) return;
    const mesh = child as Object3D & {
      isMesh?: boolean;
      geometry?: { computeBoundingBox: () => void; boundingBox: Box3 | null };
    };
    if (!mesh.isMesh || !mesh.geometry) return;
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
    if (!mesh.geometry.boundingBox) return;
    const childBox = mesh.geometry.boundingBox.clone();
    childBox.applyMatrix4(child.matrixWorld);
    box.union(childBox);
  });
  return box;
}

type MeshStandardLike = Material & {
  map?: Texture | null;
  emissiveMap?: Texture | null;
  aoMap?: Texture | null;
  metalnessMap?: Texture | null;
  roughnessMap?: Texture | null;
  normalMap?: Texture | null;
  emissive?: { setRGB: (r: number, g: number, b: number) => void };
  emissiveIntensity?: number;
};

function fixMaterialTextures(material: Material, anisotropy: number) {
  const mat = material as MeshStandardLike;
  if (material.name === "NeonHair" || material.name === "NeonBrows") {
    material.alphaTest = 0.03;
    material.depthWrite = false;
  }
  const maps = ["map", "emissiveMap", "aoMap", "metalnessMap", "roughnessMap", "normalMap"] as const;

  for (const key of maps) {
    const texture = mat[key];
    if (!texture || typeof texture !== "object" || !("colorSpace" in texture)) continue;
    if (key === "map" || key === "emissiveMap") {
      texture.colorSpace = SRGBColorSpace;
    } else {
      texture.colorSpace = NoColorSpace;
    }
    texture.needsUpdate = true;
    texture.anisotropy = anisotropy;
  }

  material.needsUpdate = true;
}

const HIDE_NAME =
  /^(_AB_|(?:Drawing|Spatial plan|Annotation|Dimension|Sheet)\s*\/)/i;

function roomPose(room: RoomDef, origin: Vector3) {
  return {
    eye: blenderToThree(...room.eye).sub(origin),
    look: blenderToThree(...room.look).sub(origin),
  };
}

function RoomCamera({
  object,
  origin,
}: {
  object: Object3D;
  origin: Vector3;
}) {
  const { camera, controls, invalidate } = useThree();
  const { room, service, setFlying, setReady } = useNav();
  const tweenRef = useRef<gsap.core.Tween | null>(null);
  const placedRef = useRef(false);
  const lastRoom = useRef<RoomId | null>(null);
  const lastService = useRef<ServiceId | null>(null);
  const returnPose = useRef<{eye:Vector3;look:Vector3}|null>(null);
  const orbit = controls as OrbitControlsImpl | null;

  useEffect(() => {
    if (placedRef.current || !orbit) return;

    const place = () => {
      if (placedRef.current) return;
      const box = visibleBounds(object);
      if (box.isEmpty()) return;

      const size = box.getSize(new Vector3());
      camera.near = 0.08;
      camera.far = Math.max(180, Math.max(size.x, size.y, size.z) * 6);
      camera.updateProjectionMatrix();

      const initialRoom = ROOMS.find(entry => entry.id === room) ?? ROOMS[0];
      const pose = roomPose(initialRoom, origin);
      camera.position.copy(pose.eye);
      orbit.target.copy(pose.look);
      orbit.update();

      placedRef.current = true;
      lastRoom.current = initialRoom.id;
      setReady(true);
      invalidate();
    };

    const frame = window.requestAnimationFrame(place);
    const retry = window.setTimeout(place, 120);

    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(retry);
    };
  }, [camera, invalidate, object, orbit, origin, room, setReady]);

  useEffect(() => () => {
    tweenRef.current?.kill();
  }, []);

  useEffect(() => {
    if (!placedRef.current || (lastRoom.current === room && lastService.current === service)) return;

    const def = ROOMS.find((entry) => entry.id === room);
    if (!def) return;

    const enteringServices = room === "services" && lastRoom.current !== room;
    const selected = room === "services" ? SERVICES.find(s=>s.id===service) : undefined;
    if (selected && !lastService.current && orbit) returnPose.current={eye:camera.position.clone(),look:orbit.target.clone()};
    let pose = roomPose(def, origin);
    if (selected) {
      const eye=object.getObjectByName(`AB_Camera_${selected.object}`);
      const look=object.getObjectByName(`AB_Target_${selected.object}`);
      pose=eye&&look?{eye:eye.getWorldPosition(new Vector3()),look:look.getWorldPosition(new Vector3())}:roomPose({id:"services",label:selected.title,eye:[...selected.eye],look:[...selected.look]},origin);
      // Leave space for the information panel on the right of the viewport.
      if(window.innerWidth>760){const right=pose.look.clone().sub(pose.eye).normalize().cross(camera.up);pose.look.addScaledVector(right,.38);}
      else pose.look.y-=.5;
    } else if(room==="services" && lastService.current && returnPose.current) pose=returnPose.current;
    lastRoom.current = room;
    lastService.current = service;
    tweenRef.current?.kill();

    if (!orbit) {
      camera.position.copy(pose.eye);
      camera.lookAt(pose.look);
      setFlying(false);
      invalidate();
      return;
    }

    setFlying(true);
    orbit.enabled = false;

    const fromPos = camera.position.clone();
    const fromTarget = orbit.target.clone();
    const state = { t: 0 };
    const distance = fromPos.distanceTo(pose.eye);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const duration = reduced ? 0 : enteringServices ? 4.2 : Math.min(1.55, Math.max(0.85, distance * 0.09));

    tweenRef.current = gsap.to(state, {
      t: 1,
      duration,
      ease: "power3.inOut",
      onUpdate: () => {
        camera.position.lerpVectors(fromPos, pose.eye, state.t);
        orbit.target.lerpVectors(fromTarget, pose.look, state.t);
        if(enteringServices&&!reduced) {
          // Reveal the two side studios, then settle on the three rear disciplines.
          const film=blenderToThree(-5.6,4.85,1.3).sub(origin);
          const brand=blenderToThree(-1.35,4.85,1.3).sub(origin);
          camera.position.lerpVectors(fromPos,pose.eye,Math.min(1,state.t*2));
          if(state.t<.5)orbit.target.lerpVectors(fromTarget,film,state.t*2);
          else if(state.t<.75)orbit.target.lerpVectors(film,brand,(state.t-.5)*4);
          else orbit.target.lerpVectors(brand,pose.look,(state.t-.75)*4);
        }
        orbit.update();
        invalidate();
      },
      onComplete: () => {
        camera.position.copy(pose.eye);
        orbit.target.copy(pose.look);
        orbit.update();
        orbit.enabled = true;
        setFlying(false);
        invalidate();
      },
    });
  }, [camera, invalidate, object, orbit, origin, room, service, setFlying]);

  return null;
}

function StudioModel({ origin, interactive }: { origin: Vector3; interactive: boolean }) {
  const { room, service, setService, hovered, setHovered, flying } = useNav();
  const { gl, invalidate } = useThree();
  const { scene, animations } = useGLTF(MODEL_URL);
  const mixer = useMemo(() => new AnimationMixer(scene), [scene]);
  const [modelReady, setModelReady] = useState(false);
  const recentered = useRef(false);
  const pointerStart=useRef<[number,number]|null>(null);
  const selectObject=(e:ThreeEvent<MouseEvent>)=>{
    if(room!=="services"||flying)return;
    e.stopPropagation();
    const id=serviceFromObject(e.object);
    if(id&&pointerStart.current&&Math.hypot(e.clientX-pointerStart.current[0],e.clientY-pointerStart.current[1])<7){e.stopPropagation();setService(id);setHovered(null);}
  };

  useEffect(() => {
    if (!recentered.current) {
      const box = visibleBounds(scene);
      if (!box.isEmpty()) {
        const center = box.getCenter(new Vector3());
        origin.copy(center);
        scene.position.sub(center);
        scene.updateWorldMatrix(true, true);
        recentered.current = true;
      }
    }

    scene.traverse((object) => {
      const name = object.name?.trim() || "";
      if (name && HIDE_NAME.test(name)) {
        object.visible = false;
        return;
      }

      if (!(object instanceof Mesh)) return;

      object.frustumCulled = true;
      const materials = Array.isArray(object.material)
        ? object.material
        : [object.material];

      // Embed hero skips shadow casters entirely — biggest continuous GPU win.
      if (interactive) {
        object.castShadow = !materials.every(material => material.transparent && material.opacity < 0.5);
        object.receiveShadow = true;
      } else {
        object.castShadow = false;
        object.receiveShadow = false;
      }

      for (const material of materials) {
        if (material) fixMaterialTextures(material, Math.min(interactive ? 8 : 2, gl.capabilities.getMaxAnisotropy()));
      }
    });

    setModelReady(true);
  }, [gl, interactive, origin, scene]);

  useEffect(() => {
    if (!animations.length) return;
    const actions = animations.map((clip) => {
      const action = mixer.clipAction(clip);
      action.setLoop(LoopRepeat, Infinity);
      action.play();
      return action;
    });
    return () => {
      actions.forEach((action) => action.stop());
      mixer.stopAllAction();
    };
  }, [animations, mixer]);

  useEffect(() => {
    if (!animations.length) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = true;
    const fps = interactive ? 12 : 6;
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio > 0.12;
      if (!visible) return;
      mixer.update(1 / fps);
      invalidate();
    }, { threshold: [0, 0.12, 0.35, 0.7] });
    observer.observe(gl.domElement);

    // Low-rate animation clock — enough for doors/people without locking the GPU.
    const id = window.setInterval(() => {
      if (!visible || document.hidden || reduced.matches) return;
      mixer.update(1 / fps);
      invalidate();
    }, 1000 / fps);
    return () => {
      observer.disconnect();
      window.clearInterval(id);
    };
  }, [animations.length, gl, interactive, invalidate, mixer]);

  return (
    <>
      <primitive object={scene}
        onPointerDown={(e:ThreeEvent<PointerEvent>)=>{pointerStart.current=[e.clientX,e.clientY];}}
        onClick={selectObject}
        onPointerMove={(e:ThreeEvent<PointerEvent>)=>{if(room==="services"&&!service&&!flying){e.stopPropagation();setHovered(serviceFromObject(e.object));}}}
        onPointerLeave={()=>setHovered(null)}
      />
      {interactive && modelReady && room==="services" ? <ServiceAnchors scene={scene} selected={service} hovered={hovered} onHover={setHovered} onSelect={id=>{if(!flying){setService(id);setHovered(null);}}} /> : null}
      {modelReady ? <StudioLighting origin={origin} room={room} lite={!interactive} /> : null}
      {modelReady ? <RoomCamera object={scene} origin={origin} /> : null}
    </>
  );
}

function Scene({ origin, interactive }: { origin: Vector3; interactive: boolean }) {
  const { flying } = useNav();
  const { invalidate } = useThree();

  return (
    <>
      <color attach="background" args={["#0a0e14"]} />

      <Suspense fallback={null}>
        <StudioModel origin={origin} interactive={interactive} />
      </Suspense>
      {interactive ? <StudioPostProcessing /> : null}

      <OrbitControls
        makeDefault
        enablePan={interactive && !flying}
        enableZoom={interactive && !flying}
        enableRotate={interactive && !flying}
        enableDamping={interactive}
        dampingFactor={0.08}
        minDistance={0.6}
        maxDistance={28}
        maxPolarAngle={Math.PI * 0.49}
        rotateSpeed={0.55}
        zoomSpeed={0.7}
        panSpeed={0.55}
        onChange={() => { if (interactive) invalidate(); }}
      />
    </>
  );
}

function TopNav() {
  const { room, setRoom, ready } = useNav();

  return (
    <header className="ab-chrome">
      <div className="ab-brand">
        <span className="ab-mark">Arcticbase</span>
        <span className="ab-sub">Polar Works · Studio</span>
      </div>

      <nav className="ab-nav" aria-label="Studio rooms">
        {ROOMS.map((entry) => {
          const active = room === entry.id;
          return (
            <button
              key={entry.id}
              type="button"
              className={`ab-nav-link${active ? " is-active" : ""}`}
              aria-current={active ? "page" : undefined}
              disabled={!ready}
              onClick={() => {
                if (entry.id !== room) setRoom(entry.id);
              }}
            >
              {entry.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}

function NavProvider({ children, activeRoom }: { children: ReactNode; activeRoom?: RoomId }) {
  const [selectedRoom, updateRoom] = useState<RoomId>("home");
  const room = activeRoom ?? selectedRoom;
  const [service, setService] = useState<ServiceId|null>(null);
  const [hovered, setHovered] = useState<ServiceId|null>(null);
  const setRoom=useCallback((id:RoomId)=>{setService(null);setHovered(null);updateRoom(id);},[]);
  const [flying, setFlying] = useState(false);
  const [ready, setReady] = useState(false);

  const value = useMemo(
    () => ({ room, setRoom, service, setService, hovered, setHovered, flying, setFlying, ready, setReady }),
    [room, setRoom, service, hovered, flying, ready],
  );

  return <NavContext.Provider value={value}>{children}</NavContext.Provider>;
}

export function ArcticbaseStudio({ embed = false, room }: { embed?: boolean; room?: RoomId } = {}) {
  const origin = useMemo(() => new Vector3(), []);
  const [booted, setBooted] = useState(false);

  useEffect(() => {
    // Fullscreen mode locks body scroll. Embed (site hero) must not.
    if (!embed) document.documentElement.dataset.arcticbase = "1";
    // Preload only after the hero decides to mount — avoids competing with first paint.
    if (!embed) useGLTF.preload(MODEL_URL);
    return () => {
      delete document.documentElement.dataset.arcticbase;
    };
  }, [embed]);

  return (
    <NavProvider activeRoom={room}>
      <ArcticbaseShell embed={embed} origin={origin} onBooted={() => setBooted(true)} booted={booted} />
    </NavProvider>
  );
}

function ArcticbaseShell({
  origin,
  onBooted,
  booted,
  embed = false,
}: {
  origin: Vector3;
  onBooted: () => void;
  booted: boolean;
  embed?: boolean;
}) {
  const { ready, room, service, setService, hovered, setHovered, flying, setRoom } = useNav();
  const closeService=useCallback(()=>{
    const finish=()=>{setService(null);setHovered(null);};
    const panel=document.querySelector<HTMLElement>('.ab-service-panel');
    if(!panel||window.matchMedia('(prefers-reduced-motion: reduce)').matches){finish();return;}
    panel.animate([{opacity:1,transform:'translateX(0)'},{opacity:0,transform:'translateX(20px)'}],{duration:180,easing:'ease-in',fill:'forwards'}).finished.then(finish).catch(finish);
  },[setService,setHovered]);

  useEffect(() => {
    if (ready) onBooted();
  }, [onBooted, ready]);

  return (
    <div
      className={`ab-stage${embed ? " ab-stage--embed" : ""}`}
      role={embed ? "img" : undefined}
      aria-label={embed ? "Arctic Base studio model" : undefined}
    >
      <div className="ab-canvas-wrap">
        <Canvas
          className="ab-canvas"
          style={embed ? { pointerEvents: "none" } : undefined}
          dpr={embed ? [1, 1] : [1, 1.25]}
          frameloop="demand"
          shadows={embed ? false : { type: PCFShadowMap }}
          camera={{ position: [0, 1.6, 4], fov: 55, near: 0.08, far: 200 }}
          gl={{
            antialias: !embed,
            powerPreference: "high-performance",
            stencil: false,
            depth: true,
            alpha: false,
          }}
          onCreated={({ gl }) => {
            gl.outputColorSpace = SRGBColorSpace;
            gl.toneMapping = ACESFilmicToneMapping;
            gl.toneMappingExposure = embed ? 1.18 : 1.1;
            gl.setPixelRatio(Math.min(window.devicePixelRatio, embed ? 1 : 1.25));
            if (embed) {
              gl.shadowMap.enabled = false;
              gl.shadowMap.autoUpdate = false;
            }
          }}
        >
          <Scene origin={origin} interactive={!embed} />
        </Canvas>
        <LoaderOverlay />
      </div>

      {!embed ? <TopNav /> : null}
      {!embed && ready && room==="services" ? <ServicesInterface selected={service} hovered={hovered} flying={flying} onHover={setHovered} onSelect={id=>{setService(id);setHovered(null);}} onClose={closeService} onContact={()=>setRoom("contact")} /> : null}

      <div className={`ab-ready ${booted ? "is-on" : ""}`} aria-hidden="true" />
    </div>
  );
}
