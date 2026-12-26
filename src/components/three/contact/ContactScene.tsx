import { OrbitControls, useGLTF } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";

import Computer, { MODEL_PATH } from "./Computer";

interface ContactSceneProps {
  /** Low tier: 1x resolution and no shadow map. */
  lite: boolean;
}

const ContactScene = ({ lite }: ContactSceneProps) => {
  // Wait for the model out here, before there is a canvas: the poster stays up
  // while it downloads, and <Computer> finds it cached. Waiting inside would
  // hide and re-show the live canvas, which under StrictMode costs it its
  // WebGL context (see TechIconScene).
  useGLTF(MODEL_PATH);

  return (
    <Canvas
      shadows={!lite}
      dpr={lite ? 1 : [1, 1.5]}
      frameloop="demand"
      gl={{ powerPreference: lite ? "low-power" : "default" }}
      camera={{ position: [0, 3, 7], fov: 45 }}
    >
      <ambientLight intensity={0.5} color="#fff4e6" />

      <directionalLight position={[5, 5, 3]} intensity={2.5} color="#ffd9b3" />

      <directionalLight
        position={[5, 9, 1]}
        castShadow={!lite}
        intensity={2.5}
        color="#ffd9b3"
      />

      <OrbitControls
        enableZoom={false}
        minPolarAngle={Math.PI / 5}
        maxPolarAngle={Math.PI / 2}
      />

      <group scale={[1, 1, 1]}>
        <mesh
          receiveShadow={!lite}
          position={[0, -1.5, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[30, 30]} />
          <meshStandardMaterial color="#a46b2d" />
        </mesh>
      </group>

      <group scale={0.0027} position={[0, -1.5, -2]}>
        <Computer />
      </group>
    </Canvas>
  );
};

export default ContactScene;
