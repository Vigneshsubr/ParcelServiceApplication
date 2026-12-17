import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, OrbitControls, RoundedBox } from '@react-three/drei';

function ParcelBox({ position, size = [1.4, 1.05, 1.2], color = '#d29b62', rotation = [0, 0, 0] }) {
  const [w, h, d] = size;
  return (
    <group position={position} rotation={rotation}>
      <RoundedBox args={[w, h, d]} radius={0.06} smoothness={4} castShadow receiveShadow>
        <meshStandardMaterial color={color} roughness={0.62} metalness={0.05} />
      </RoundedBox>
      {/* Top packing tape */}
      <mesh position={[0, h / 2 + 0.008, 0]}>
        <boxGeometry args={[w * 0.24, 0.015, d * 0.98]} />
        <meshStandardMaterial color="#f5deb3" roughness={0.4} />
      </mesh>
      {/* Front accent strap */}
      <mesh position={[0, 0, d / 2 + 0.006]}>
        <boxGeometry args={[w * 0.14, h * 0.96, 0.014]} />
        <meshStandardMaterial color="#ea580c" roughness={0.35} />
      </mesh>
      {/* Shipping label */}
      <mesh position={[w * 0.22, h * 0.14, d / 2 + 0.008]}>
        <boxGeometry args={[w * 0.34, h * 0.28, 0.012]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.5} />
      </mesh>
    </group>
  );
}

function ParcelStackScene() {
  const stackRef = useRef(null);
  const ringRef = useRef(null);

  useFrame((state, delta) => {
    if (stackRef.current) {
      stackRef.current.rotation.y += delta * 0.35;
      stackRef.current.position.y = Math.sin(state.clock.elapsedTime * 1.4) * 0.08;
    }
    if (ringRef.current) {
      ringRef.current.rotation.z -= delta * 0.45;
    }
  });

  return (
    <>
      <ambientLight intensity={0.85} />
      <directionalLight position={[4, 6, 5]} intensity={1.4} color="#fff7ed" />
      <pointLight position={[-4, 2, 3]} intensity={1.1} color="#f97316" />
      <pointLight position={[3, -2, -3]} intensity={0.7} color="#38bdf8" />

      <Float speed={1.8} rotationIntensity={0.22} floatIntensity={0.35}>
        <group ref={stackRef} position={[0, 0.1, 0]}>
          <ParcelBox position={[0, -0.45, 0]} size={[1.75, 1.0, 1.4]} color="#c98e55" />
          <ParcelBox
            position={[-0.22, 0.5, 0.08]}
            size={[1.2, 0.85, 1.05]}
            color="#dca46c"
            rotation={[0, 0.22, 0]}
          />
          <ParcelBox
            position={[0.55, 0.35, -0.25]}
            size={[0.75, 0.65, 0.72]}
            color="#b97b42"
            rotation={[0, -0.35, 0]}
          />
        </group>
      </Float>

      {/* Route orbit ring */}
      <group rotation={[Math.PI / 2.25, 0, 0]} position={[0, -1.25, 0]}>
        <mesh ref={ringRef}>
          <torusGeometry args={[1.95, 0.04, 16, 72]} />
          <meshStandardMaterial color="#f97316" emissive="#ea580c" emissiveIntensity={0.45} />
        </mesh>
        <mesh>
          <torusGeometry args={[1.45, 0.02, 12, 64]} />
          <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.35} />
        </mesh>
      </group>

      <OrbitControls enableZoom={false} enablePan={false} autoRotate autoRotateSpeed={0.6} />
    </>
  );
}

export default function ParcelHeroCanvas() {
  return (
    <Canvas
      camera={{ position: [3.2, 2.1, 4.1], fov: 42 }}
      dpr={[1, 1.75]}
      style={{ width: '100%', height: '100%' }}
    >
      <ParcelStackScene />
    </Canvas>
  );
}
