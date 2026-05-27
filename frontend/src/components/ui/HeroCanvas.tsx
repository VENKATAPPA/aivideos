"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Stars, Float } from "@react-three/drei";
import { useRef, Suspense } from "react";
import * as THREE from "three";

function RotatingRing({ radius, speed, color }: { radius: number; speed: number; color: string }) {
  const ref = useRef<THREE.Mesh>(null!);
  useFrame((_, delta) => {
    ref.current.rotation.x += delta * speed * 0.3;
    ref.current.rotation.y += delta * speed;
  });
  return (
    <mesh ref={ref}>
      <torusGeometry args={[radius, 0.02, 16, 100]} />
      <meshBasicMaterial color={color} transparent opacity={0.4} />
    </mesh>
  );
}

function FilmReel() {
  const ref = useRef<THREE.Group>(null!);
  useFrame((_, delta) => {
    ref.current.rotation.z += delta * 0.3;
  });
  return (
    <Float speed={1.5} rotationIntensity={0.3} floatIntensity={0.5}>
      <group ref={ref} position={[3, 0, -2]}>
        <mesh>
          <cylinderGeometry args={[0.8, 0.8, 0.1, 32]} />
          <meshBasicMaterial color="#7C3AED" transparent opacity={0.3} wireframe />
        </mesh>
        {[0, 1, 2, 3, 4, 5, 6, 7].map(i => (
          <mesh key={i} position={[
            Math.cos((i / 8) * Math.PI * 2) * 0.5,
            0.06,
            Math.sin((i / 8) * Math.PI * 2) * 0.5
          ]}>
            <cylinderGeometry args={[0.08, 0.08, 0.12, 8]} />
            <meshBasicMaterial color="#06B6D4" transparent opacity={0.6} />
          </mesh>
        ))}
      </group>
    </Float>
  );
}

function Scene() {
  return (
    <>
      <Stars radius={80} depth={50} count={4000} factor={3} saturation={0} fade speed={1} />
      <RotatingRing radius={4} speed={0.2} color="#7C3AED" />
      <RotatingRing radius={5} speed={0.1} color="#06B6D4" />
      <RotatingRing radius={6} speed={0.15} color="#F59E0B" />
      <FilmReel />
      <Float speed={2} rotationIntensity={0.2} floatIntensity={1}>
        <mesh position={[-3, 0.5, -1]}>
          <octahedronGeometry args={[0.6]} />
          <meshBasicMaterial color="#7C3AED" transparent opacity={0.5} wireframe />
        </mesh>
      </Float>
      <ambientLight intensity={0.5} />
    </>
  );
}

export function HeroCanvas() {
  return (
    <div className="absolute inset-0 pointer-events-none">
      <Canvas camera={{ position: [0, 0, 8], fov: 50 }}>
        <Suspense fallback={null}>
          <Scene />
        </Suspense>
      </Canvas>
      {/* Gradient overlay for readability */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-cinegen-dark/40 to-cinegen-dark pointer-events-none" />
    </div>
  );
}
