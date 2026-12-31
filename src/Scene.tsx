import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef } from "react";
import type { RefObject } from "react";
import * as THREE from "three";
import { asset } from "./content";
import type { Project } from "./content";

export type Motion = { x: number; y: number; spin: number };
type SceneProps = {
  motion: RefObject<Motion>;
  project: Project;
  reduced: boolean;
  visible: boolean;
  onReady: (ready: boolean) => void;
};

function Device({ motion, project, reduced, onReady }: SceneProps) {
  const group = useRef<THREE.Group>(null);
  const outer = useRef<THREE.Group>(null);
  const ring = useRef<THREE.Mesh>(null);
  const initial = useRef(0);
  const loaded = useLoader(
    THREE.TextureLoader,
    asset(project.image || "wayfare.webp"),
  );
  const texture = useMemo(() => {
    const copy = loaded.clone();
    copy.colorSpace = THREE.SRGBColorSpace;
    copy.anisotropy = 4;
    copy.needsUpdate = true;
    return copy;
  }, [loaded]);
  useEffect(() => {
    onReady(true);
    return () => texture.dispose();
  }, [texture, onReady]);
  useEffect(() => {
    if (group.current) group.current.scale.setScalar(reduced ? 1 : 0.88);
  }, [texture, reduced]);
  const bevel = useMemo(() => {
    const w = 3.8,
      h = 2.35,
      r = 0.15;
    const s = new THREE.Shape();
    s.moveTo(-w / 2 + r, -h / 2);
    s.lineTo(w / 2 - r, -h / 2);
    s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
    s.lineTo(w / 2, h / 2 - r);
    s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
    s.lineTo(-w / 2 + r, h / 2);
    s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
    s.lineTo(-w / 2, -h / 2 + r);
    s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
    return new THREE.ExtrudeGeometry(s, {
      depth: 0.16,
      bevelEnabled: true,
      bevelSize: 0.045,
      bevelThickness: 0.035,
      bevelSegments: 3,
      steps: 1,
      curveSegments: 12,
    });
  }, []);
  useEffect(() => () => bevel.dispose(), [bevel]);
  useFrame((state, dt) => {
    if (!group.current || !outer.current || !ring.current) return;
    const t = state.clock.elapsedTime;
    const p = motion.current;
    const damping = 1 - Math.exp(-dt * 6);
    const scale = reduced
      ? 1
      : group.current.scale.x + (1 - group.current.scale.x) * damping;
    group.current.scale.setScalar(scale);
    const rx = reduced ? 0.02 : -0.1 + p.y * 0.24;
    const ry = reduced ? -0.12 : -0.23 + p.x * 0.38 + p.spin;
    group.current.rotation.x += (rx - group.current.rotation.x) * damping;
    group.current.rotation.y += (ry - group.current.rotation.y) * damping;
    group.current.rotation.z +=
      ((reduced ? -0.025 : -0.055 - p.x * 0.045) - group.current.rotation.z) *
      damping;
    group.current.position.y = reduced ? 0 : Math.sin(t * 0.83) * 0.1;
    outer.current.rotation.x +=
      ((reduced ? 0.35 : 0.39 + p.y * 0.19) - outer.current.rotation.x) *
      damping;
    outer.current.rotation.y +=
      ((reduced ? 0.3 : 0.32 + p.x * 0.23) - outer.current.rotation.y) *
      damping;
    if (!reduced) {
      initial.current += dt * 0.09;
      ring.current.rotation.z = initial.current;
    }
  });
  const ratio = texture.image.width / texture.image.height;
  const fitWidth = Math.min(3.63, 2.18 * ratio);
  const fitHeight = fitWidth / ratio;
  return (
    <>
      <ambientLight intensity={1.25} />
      <directionalLight position={[2, 4, 4]} color="#ecffea" intensity={4} />
      <pointLight position={[-3, -2, 2]} color={project.color} intensity={8} />
      <pointLight position={[0, 1, -3]} color="#dfff36" intensity={17} />
      <group ref={outer} rotation={[0.35, 0.3, 0]}>
        <mesh ref={ring} rotation={[0.19, 0.35, 0]}>
          <torusGeometry args={[2.62, 0.027, 12, 120]} />
          <meshStandardMaterial
            color="#d4ff36"
            metalness={0.35}
            roughness={0.27}
            emissive="#557508"
            emissiveIntensity={0.7}
          />
        </mesh>
        <mesh rotation={[0.6, -0.6, 0.4]}>
          <torusGeometry args={[2.73, 0.055, 12, 120, Math.PI * 1.55]} />
          <meshStandardMaterial
            color="#adb8ba"
            metalness={0.62}
            roughness={0.24}
          />
        </mesh>
        <mesh rotation={[1.15, 0.25, -0.1]}>
          <torusGeometry args={[2.44, 0.014, 8, 100]} />
          <meshStandardMaterial
            color="#b3cf9c"
            emissive="#344c1c"
            emissiveIntensity={0.65}
          />
        </mesh>
        {Array.from({ length: 36 }, (_, i) => {
          const angle = (i * Math.PI) / 18;
          return (
            <mesh
              key={i}
              position={[Math.cos(angle) * 2.75, Math.sin(angle) * 2.75, 0]}
              rotation={[0, 0, angle]}
            >
              <boxGeometry args={[i % 3 === 0 ? 0.11 : 0.045, 0.018, 0.022]} />
              <meshStandardMaterial
                color={i % 3 === 0 ? "#d4ff36" : "#5f7164"}
                emissive={i % 3 === 0 ? "#394806" : "#000000"}
              />
            </mesh>
          );
        })}
      </group>
      <group ref={group} rotation={[-0.1, -0.23, -0.055]}>
        <mesh geometry={bevel} position={[0, 0, -0.2]}>
          <meshStandardMaterial
            color="#465148"
            metalness={0.55}
            roughness={0.24}
          />
        </mesh>
        <mesh position={[0, 0, 0.015]}>
          <planeGeometry args={[3.72, 2.28]} />
          <meshStandardMaterial color="#0a110d" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0, 0.023]}>
          <planeGeometry args={[fitWidth, fitHeight]} />
          <meshBasicMaterial map={texture} toneMapped={false} />
        </mesh>
        <mesh position={[0, -1.16, 0.05]}>
          <boxGeometry args={[0.77, 0.019, 0.02]} />
          <meshBasicMaterial color="#d4ff36" />
        </mesh>
        <group position={[0, 0, -0.45]} rotation={[0.04, 0.04, 0.04]}>
          <mesh>
            <boxGeometry args={[3.18, 1.73, 0.045]} />
            <meshStandardMaterial
              color="#22332b"
              metalness={0.35}
              roughness={0.36}
            />
          </mesh>
        </group>
        {[-1, 1].map((sign) => (
          <mesh key={sign} position={[sign * 1.94, 0.83, 0.02]}>
            <boxGeometry args={[0.055, 0.55, 0.05]} />
            <meshStandardMaterial
              color="#d4ff36"
              emissive="#597900"
              emissiveIntensity={0.8}
            />
          </mesh>
        ))}
      </group>
    </>
  );
}
export default function Scene(props: SceneProps) {
  return (
    <Canvas
      className="work-canvas"
      camera={{ position: [0, 0, 7.8], fov: 44 }}
      dpr={[1, 1.5]}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      frameloop={props.reduced || !props.visible ? "demand" : "always"}
      fallback={null}
    >
      <Suspense fallback={null}>
        <Device {...props} />
      </Suspense>
    </Canvas>
  );
}
