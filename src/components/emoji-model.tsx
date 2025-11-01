'use client';

import * as React from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import type { Emotion } from '@/lib/types';
import * as THREE from 'three';

// Preload the models
useGLTF.preload('/models/neutral.glb');
useGLTF.preload('/models/happy.glb');
useGLTF.preload('/models/sad.glb');
useGLTF.preload('/models/angry.glb');
useGLTF.preload('/models/surprised.glb');
useGLTF.preload('/models/disgusted.glb');
useGLTF.preload('/models/fearful.glb');

const emotionModelMap: Record<Emotion, string> = {
  neutral: '/models/neutral.glb',
  happy: '/models/happy.glb',
  sad: '/models/sad.glb',
  angry: '/models/angry.glb',
  surprised: '/models/surprised.glb',
  disgusted: '/models/disgusted.glb',
  fearful: '/models/fearful.glb',
};

// A placeholder component until the models are created
function PlaceholderModel() {
    return (
      <mesh>
        <sphereGeometry args={[1, 32, 32]} />
        <meshStandardMaterial color="orange" />
      </mesh>
    );
}

function Model({ path }: { path: string }) {
  try {
    const { scene } = useGLTF(path);
    // You might need to traverse the scene to find the mesh and apply materials
    return <primitive object={scene} />;
  } catch (e) {
    console.error(`Failed to load model from ${path}`, e);
    return <PlaceholderModel />;
  }
}


export function EmojiModel({ emotion }: { emotion: Emotion }) {
  const modelPath = emotionModelMap[emotion];
  const group = React.useRef<THREE.Group>(null);

  // Gentle floating animation
  useFrame((state) => {
    if (group.current) {
      const t = state.clock.getElapsedTime();
      group.current.position.y = Math.sin(t * 2) * 0.1;
    }
  });

  return (
    <group ref={group} scale={[2.5, 2.5, 2.5]} position={[0, -0.5, 0]}>
        <Model path={modelPath} />
    </group>
  );
}
