"use client";

import { Environment, Lightformer } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { BackSide, Mesh, Object3D, Vector3, type WebGLRenderTarget, type WebGLRenderer } from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { GTAOPass } from "three/examples/jsm/postprocessing/GTAOPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { FXAAShader } from "three/examples/jsm/shaders/FXAAShader.js";

type Zone = { id: string; eye: [number, number, number]; aim: [number, number, number]; intensity: number; angle: number; shadowRooms: string[] };
// Positions are in the Blender building's coordinates, below each room's ceiling.
const ZONES: Zone[] = [
  ...[-5.68,-3.5,-1.32].map((x,i)=>({id:`services-rear-${i}`,eye:[x,7.5,2.5] as [number,number,number],aim:[x,7.9,.8] as [number,number,number],intensity:19,angle:.95,shadowRooms:[]})),
  ...[-5.72,-1.27].map((x,i)=>({id:`services-front-${i}`,eye:[x,4.4,2.5] as [number,number,number],aim:[x,4.8,.8] as [number,number,number],intensity:21,angle:.95,shadowRooms:[]})),
  { id: "atrium", eye: [-1.5, -4, 5.1], aim: [0, -3.6, 0.4], intensity: 155, angle: 0.95, shadowRooms: ["home", "people"] },
  { id: "reception", eye: [-7, -6, 4.8], aim: [-5.3, -4.9, 0.9], intensity: 95, angle: 0.8, shadowRooms: [] },
  { id: "digital", eye: [-10.4, 5.7, 2.8], aim: [-10.4, 6.5, 0.7], intensity: 36, angle: 1.0, shadowRooms: [] },
  { id: "brand", eye: [-3.5, 5.7, 2.8], aim: [-3.5, 6.5, 0.7], intensity: 42, angle: 1.0, shadowRooms: ["services"] },
  { id: "motion", eye: [3.5, 5.7, 2.8], aim: [3.5, 6.5, 0.7], intensity: 36, angle: 1.0, shadowRooms: [] },
  { id: "production", eye: [10.4, 5.7, 2.8], aim: [10.4, 6.5, 0.7], intensity: 32, angle: 1.0, shadowRooms: [] },
  { id: "gallery", eye: [-11.7, -3.0, 4.6], aim: [-13.4, -2.3, 1.4], intensity: 100, angle: 1.05, shadowRooms: ["showcase"] },
  { id: "meeting", eye: [10.2, -5.8, 2.85], aim: [10.2, -6.0, 0.7], intensity: 48, angle: 1.05, shadowRooms: ["contact"] },
  { id: "editorial", eye: [-7.3, 6.0, 6.1], aim: [-7.2, 6.5, 3.6], intensity: 65, angle: 1.05, shadowRooms: ["blog"] },
  { id: "lab", eye: [10.0, -0.1, 2.9], aim: [9.8, -0.6, 0.7], intensity: 42, angle: 1.0, shadowRooms: ["lab"] },
];

function worldPosition(p: [number, number, number], origin: Vector3) {
  return new Vector3(p[0], p[2], -p[1]).sub(origin);
}

function ArchitecturalSpot({ zone, origin, room }: { zone: Zone; origin: Vector3; room: string }) {
  const mobile=useThree(state=>state.size.width<760);
  const target = useMemo(() => {
    const object = new Object3D();
    object.position.copy(worldPosition(zone.aim, origin));
    return object;
  }, [zone, origin]);
  return <>
    <primitive object={target} />
    <spotLight
      name={`AB / ${zone.id} architectural light`}
      position={worldPosition(zone.eye, origin)} target={target}
      color={zone.id === "lab" ? "#B5C6DF" : "#E1E8F2"}
      intensity={zone.intensity * 2} angle={zone.angle} penumbra={0.65} decay={2} distance={12}
      castShadow={zone.shadowRooms.includes(room)}
      shadow-mapSize={mobile?[512,512]:[1024, 1024]} shadow-camera-near={0.15} shadow-camera-far={14}
      shadow-bias={-0.00015} shadow-normalBias={0.018} shadow-radius={3} shadow-intensity={0.88}
    />
  </>;
}

export function StudioLighting({ origin, room, lite = false }: { origin: Vector3; room: string; lite?: boolean }) {
  const mobile=useThree(state=>state.size.width<760);
  const visibleZones: Record<string, string[]> = {
    home: ["atrium", "reception", "brand", "motion"], people: ["atrium", "reception", "brand", "motion"],
    services: ["brand", "services-rear-0", "services-rear-1", "services-rear-2", "services-front-0", "services-front-1"], showcase: ["gallery", "reception", "atrium", "digital"],
    contact: ["meeting", "atrium", "reception", "lab"], blog: ["editorial", "brand", "motion", "production"], lab: ["lab", "production", "motion", "meeting"],
  };
  const keyTarget = useMemo(() => {
    const target = new Object3D();
    target.position.copy(worldPosition([0, -2, 0.5], origin));
    return target;
  }, [origin]);

  // Marketing embed: one key light + IBL. Full studio keeps the richer architectural set.
  if (lite) {
    return <>
      <ambientLight intensity={0.32} color="#B5C6DF" />
      <hemisphereLight intensity={0.55} color="#B5C6DF" groundColor="#414958" />
      <primitive object={keyTarget} />
      <directionalLight
        name="AB / lite key" position={worldPosition([9, -6.5, 5.6], origin)}
        target={keyTarget} intensity={1.55} color="#E1E8F2" castShadow={false}
      />
      <pointLight position={worldPosition([4, -4.5, 2.7], origin)} intensity={2.2} distance={6} decay={2} color="#B5C6DF" />
      <Environment frames={1} resolution={64} environmentIntensity={0.62}>
        <mesh scale={50}><sphereGeometry args={[1, 16, 8]} /><meshBasicMaterial color="#788396" side={BackSide} /></mesh>
        <Lightformer intensity={2} color="#E1E8F2" position={[0, 5, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[12, 2, 1]} />
        <Lightformer intensity={1.2} color="#B5C6DF" position={[-8, 3, 0]} rotation={[0, Math.PI / 2, 0]} scale={[9, 3, 1]} />
      </Environment>
    </>;
  }

  return <>
    <ambientLight intensity={0.18} color="#B5C6DF" />
    <hemisphereLight intensity={0.4} color="#B5C6DF" groundColor="#414958" />
    <primitive object={keyTarget} />
    <directionalLight
      name="AB / lateral architectural key" position={worldPosition([9, -6.5, 5.6], origin)}
      target={keyTarget} intensity={1.3} color="#E1E8F2" castShadow
      shadow-mapSize={mobile?[1024,1024]:[2048, 2048]} shadow-camera-left={-18} shadow-camera-right={18}
      shadow-camera-top={12} shadow-camera-bottom={-12} shadow-camera-near={0.5} shadow-camera-far={42}
      shadow-bias={-0.00008} shadow-normalBias={0.025} shadow-radius={3} shadow-intensity={0.88}
    />
    {ZONES.filter(zone => visibleZones[room]?.includes(zone.id)).map(zone => <ArchitecturalSpot key={zone.id} zone={zone} origin={origin} room={room} />)}
    {/* Restrained screen bounce and a soft character fill, without additional shadow maps. */}
    <pointLight position={worldPosition([-1.7, -5.75, 1.5], origin)} intensity={0.65} distance={1.9} decay={2} color="#B5C6DF" />
    <pointLight position={worldPosition([4, -4.5, 2.7], origin)} intensity={3} distance={5} decay={2} color="#B5C6DF" />
    {/* Local procedural studio IBL: portable and independent of a remote HDR download. */}
    <Environment frames={1} resolution={128} environmentIntensity={0.55}>
      <mesh scale={50}><sphereGeometry args={[1, 24, 12]} /><meshBasicMaterial color="#788396" side={BackSide} /></mesh>
      <Lightformer intensity={2} color="#E1E8F2" position={[0, 5, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[12, 2, 1]} />
      <Lightformer intensity={1.5} color="#B5C6DF" position={[-8, 3, 0]} rotation={[0, Math.PI / 2, 0]} scale={[9, 3, 1]} />
      <Lightformer intensity={1} color="#E1E8F2" position={[8, 3, 0]} rotation={[0, -Math.PI / 2, 0]} scale={[9, 2, 1]} />
      <Lightformer intensity={0.4} color="#788396" position={[0, 1, -8]} scale={[12, 4, 1]} />
    </Environment>
  </>;
}

// Glass and alpha-cut hair cards must not become solid occluders in the AO normal pass.
class InteriorGTAOPass extends GTAOPass {
  override render(renderer: WebGLRenderer, write: WebGLRenderTarget, read: WebGLRenderTarget, delta: number, mask: boolean) {
    const hidden: Mesh[] = [];
    this.scene.traverse(object => {
      if (!(object instanceof Mesh) || !object.visible) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      if (materials.every(mat => mat.transparent || mat.alphaTest > 0)) {
        hidden.push(object); object.visible = false;
      }
    });
    const shadowUpdate = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;
    try { super.render(renderer, write, read, delta, mask); }
    finally { hidden.forEach(mesh => { mesh.visible = true; }); renderer.shadowMap.autoUpdate = shadowUpdate; }
  }
}

export function StudioPostProcessing({ lite = false }: { lite?: boolean } = {}) {
  const { gl, scene, camera, size, invalidate } = useThree();
  const pipeline = useMemo(() => {
    if (lite) return null;
    const composer = new EffectComposer(gl);
    const render = new RenderPass(scene, camera);
    const ao = new InteriorGTAOPass(scene, camera, 1, 1);
    ao.updateGtaoMaterial({ radius: 0.28, thickness: 0.8, samples: 4, distanceExponent: 2, distanceFallOff: 0.9, screenSpaceRadius: false });
    ao.updatePdMaterial({ radius: 3, samples: 4, rings: 1 });
    ao.blendIntensity = 0.45;
    const output = new OutputPass();
    const antialias = new ShaderPass(FXAAShader);
    composer.addPass(render); composer.addPass(ao); composer.addPass(output); composer.addPass(antialias);
    return { composer, render, ao, output, antialias };
  }, [gl, scene, camera, lite]);
  useEffect(() => {
    if (!pipeline) return;
    pipeline.composer.setPixelRatio(gl.getPixelRatio());
    pipeline.composer.setSize(size.width, size.height);
    const aoScale=size.width<760?.35:.5;
    pipeline.ao.setSize(Math.max(1, Math.round(size.width * gl.getPixelRatio() * aoScale)), Math.max(1, Math.round(size.height * gl.getPixelRatio() * aoScale)));
    pipeline.antialias.uniforms.resolution.value.set(1 / (size.width * gl.getPixelRatio()), 1 / (size.height * gl.getPixelRatio()));
    invalidate();
  }, [gl, size, pipeline, invalidate]);
  useEffect(() => {
    if (!pipeline || process.env.NODE_ENV !== "development") return;
    const canvas = gl.domElement as HTMLCanvasElement & { __arcticbaseReview?: unknown };
    canvas.__arcticbaseReview = {
      snapshot: () => {
        let casters = 0, receivers = 0;
        const characters: Record<string, { meshes: number; skinnedMeshes: number; casters: number; receivers: number }> = {};
        const lights: { name: string; map: boolean }[] = [];
        scene.traverseVisible(object => {
          if (object instanceof Mesh) {
            if (object.castShadow) casters++; if (object.receiveShadow) receivers++;
            const id = object.userData.AB_neon_id;
            if (id) {
              const actor = characters[String(id)] ??= { meshes: 0, skinnedMeshes: 0, casters: 0, receivers: 0 };
              actor.meshes++; if ("isSkinnedMesh" in object && object.isSkinnedMesh) actor.skinnedMeshes++;
              if (object.castShadow) actor.casters++; if (object.receiveShadow) actor.receivers++;
            }
          }
          const light = object as Object3D & { isLight?: boolean; castShadow?: boolean; shadow?: { map: unknown } };
          if (light.isLight && light.castShadow) lights.push({ name: light.name, map: !!light.shadow?.map });
        });
        return { shadows: gl.shadowMap.enabled, shadowType: gl.shadowMap.type, ao: pipeline.ao.enabled, casters, receivers, lights, characters, camera: camera.position.toArray() };
      },
      shadows: (enabled: boolean) => {
        gl.shadowMap.enabled = enabled;
        scene.traverse(object => { if (object instanceof Mesh) (Array.isArray(object.material) ? object.material : [object.material]).forEach(material => { material.needsUpdate = true; }); });
        invalidate();
      },
      ao: (enabled: boolean) => { pipeline.ao.enabled = enabled; invalidate(); },
    };
    return () => { delete canvas.__arcticbaseReview; };
  }, [gl, scene, camera, pipeline, invalidate]);
  useEffect(() => () => {
    if (!pipeline) return;
    pipeline.render.dispose(); pipeline.ao.dispose(); pipeline.output.dispose(); pipeline.antialias.dispose(); pipeline.composer.dispose();
  }, [pipeline]);
  useFrame((_, delta) => { pipeline?.composer.render(delta); }, 1);
  return null;
}
