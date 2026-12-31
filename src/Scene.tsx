import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef } from "react";
import type { RefObject } from "react";
import * as THREE from "three";
import { asset, sceneProjects } from "./content";
export type Motion = { x: number; y: number; spin: number };
type Props = {
  motion: RefObject<Motion>;
  selected: number;
  reduced: boolean;
  visible: boolean;
  onReady: (ready: boolean) => void;
};
const files = sceneProjects.map((p) => asset(p.image!));
function OrbitalGallery({ motion, selected, reduced, onReady }: Props) {
  const nodes = useRef<(THREE.Group | null)[]>([]);
  const orbit = useRef<THREE.Group>(null);
  const clock = useRef(0);
  const textures = useLoader(THREE.TextureLoader, files);
  const maps = useMemo(
    () =>
      textures.map((texture) => {
        const copy = texture.clone();
        copy.colorSpace = THREE.SRGBColorSpace;
        copy.anisotropy = 4;
        copy.needsUpdate = true;
        return copy;
      }),
    [textures],
  );
  useEffect(() => {
    onReady(true);
    return () => maps.forEach((map) => map.dispose());
  }, [maps, onReady]);
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (!reduced) clock.current += dt;
    const t = clock.current,
      p = motion.current,
      k = reduced ? 1 : 1 - Math.exp(-dt * 4.5);
    if (orbit.current) {
      orbit.current.rotation.z = -0.24 + t * 0.06;
      orbit.current.rotation.x = 0.36 + (reduced ? 0 : p.y * 0.16);
      orbit.current.rotation.y = 0.15 + (reduced ? 0 : p.x * 0.18);
    }
    nodes.current.forEach((g, i) => {
      if (!g) return;
      const slot = i === selected ? 0 : i === (selected + 1) % 3 ? 1 : -1;
      const depth = Math.abs(slot);
      const px = reduced ? 0 : p.x,
        py = reduced ? 0 : p.y;
      const s = 1 - depth * 0.31;
      g.position.x += (slot * 2.48 + px * 0.25 - g.position.x) * k;
      g.position.y +=
        (-depth * 0.22 +
          (reduced ? 0 : Math.sin(t * 0.92 + i * 1.9) * 0.13) +
          py * 0.2 -
          g.position.y) *
        k;
      g.position.z += (-depth * 1.34 - g.position.z) * k;
      g.rotation.y +=
        (-slot * 0.44 +
          px * 0.35 +
          (reduced ? 0 : p.spin * 0.45) -
          g.rotation.y) *
        k;
      g.rotation.x += (-0.075 + py * 0.2 - g.rotation.x) * k;
      g.rotation.z +=
        (slot * 0.11 + Math.sin(t * 0.48 + i) * 0.03 - g.rotation.z) * k;
      g.scale.setScalar(g.scale.x + (s - g.scale.x) * k);
    });
  });
  return (
    <>
      <ambientLight intensity={2.2} />
      <directionalLight position={[0, 5, 5]} intensity={3.8} />
      <pointLight position={[-2, -1, 3]} color="#d9ff52" intensity={10} />
      <group ref={orbit} rotation={[0.36, 0.15, -0.24]}>
        {[2.8, 3.08, 3.42].map((r, i) => (
          <mesh key={r} rotation={[i * 0.37, 0, 0]}>
            <torusGeometry args={[r, 0.013, 8, 128]} />
            <meshBasicMaterial
              color={i === 0 ? "#b9f14c" : "#677b5f"}
              transparent
              opacity={i === 0 ? 0.7 : 0.28}
            />
          </mesh>
        ))}
      </group>
      {maps.map((map, i) => {
        const aspect = map.image.width / map.image.height;
        const w = Math.min(3.68, 2.13 * aspect),
          h = w / aspect;
        const slot = i === selected ? 0 : i === (selected + 1) % 3 ? 1 : -1;
        return (
          <group
            key={files[i]}
            ref={(g) => {
              nodes.current[i] = g;
            }}
            position={[slot * 2.48, 0, -Math.abs(slot) * 1.34]}
            scale={slot === 0 ? 1 : 0.69}
          >
            <mesh position={[0, 0, -0.07]}>
              <boxGeometry args={[3.82, 2.3, 0.15]} />
              <meshStandardMaterial
                color="#29362b"
                metalness={0.48}
                roughness={0.34}
              />
            </mesh>
            <mesh position={[0, 0, 0.012]}>
              <planeGeometry args={[3.74, 2.22]} />
              <meshBasicMaterial color="#07100b" />
            </mesh>
            <mesh position={[0, 0, 0.024]}>
              <planeGeometry args={[w, h]} />
              <meshBasicMaterial map={map} toneMapped={false} />
            </mesh>
            <mesh position={[0, -1.145, 0.04]}>
              <boxGeometry args={[0.82, 0.022, 0.03]} />
              <meshBasicMaterial color={sceneProjects[i].color} />
            </mesh>
          </group>
        );
      })}
    </>
  );
}
export default function Scene(props: Props) {
  return (
    <Canvas
      className="work-canvas"
      camera={{ position: [0, 0, 8.8], fov: 47 }}
      dpr={[1, 1.5]}
      gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
      frameloop={props.reduced || !props.visible ? "demand" : "always"}
      fallback={null}
    >
      <Suspense fallback={null}>
        <OrbitalGallery {...props} />
      </Suspense>
    </Canvas>
  );
}
