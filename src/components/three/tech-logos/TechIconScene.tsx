import { Suspense } from "react";
import { Environment, Float, OrbitControls, useGLTF } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";

import type { TechStackIcon } from "@/types";

interface TechIconSceneProps {
  model: TechStackIcon;
  isVisible: boolean;
  /** Low tier: render on demand at 1x, no HDR environment and no float loop.
   *  The logo still turns when dragged — OrbitControls asks for each frame. */
  lite: boolean;
}

const TechIconScene = ({ model, isVisible, lite }: TechIconSceneProps) => {
  const scene = useGLTF(model.modelPath);

  const logo = (
    <group scale={model.scale} rotation={model.rotation}>
      <primitive object={scene.scene} />
    </group>
  );

  return (
    <Canvas
      dpr={lite ? 1 : [1, 1.5]}
      frameloop={lite ? "demand" : isVisible ? "always" : "never"}
      gl={{ powerPreference: lite ? "low-power" : "default" }}
    >
      {/* without the HDR environment the PBR logos go dark, so the lite rig
          leans on plain lights instead */}
      <ambientLight intensity={lite ? 1.4 : 0.3} />
      <directionalLight position={[5, 5, 5]} intensity={lite ? 2.2 : 1} />
      {lite ? (
        <directionalLight position={[-5, 2, 4]} intensity={1} />
      ) : (
        <>
          <spotLight
            position={[10, 15, 10]}
            angle={0.3}
            penumbra={1}
            intensity={2}
          />
          {/* The HDR loads after the canvas is already up, and the wait has to
              stay in here. Left to reach the <Suspense> around the card, it
              hides and re-shows the whole canvas; StrictMode then re-runs
              Canvas's cleanup, which force-loses the live WebGL context half a
              second later and leaves a white box. */}
          <Suspense fallback={null}>
            <Environment preset="city" />
          </Suspense>
        </>
      )}

      {/* Float gently bobs and turns the logo every frame */}
      {lite ? (
        logo
      ) : (
        <Float speed={5.5} rotationIntensity={0.5} floatIntensity={0.9}>
          {logo}
        </Float>
      )}

      <OrbitControls enableZoom={false} />
    </Canvas>
  );
};

export default TechIconScene;
