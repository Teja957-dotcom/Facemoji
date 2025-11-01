
'use client';

import * as React from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { EmojiModel } from '@/components/emoji-model';
import type { Emotion } from '@/lib/types';

export default function EmojiCanvas({ emotion }: { emotion: Emotion }) {
  return (
    <Canvas camera={{ position: [0, 0, 5], fov: 45 }} className="w-full h-full">
      <ambientLight intensity={1.5} />
      <directionalLight position={[10, 10, 5]} intensity={1} />
      <React.Suspense fallback={null}>
        <EmojiModel emotion={emotion} />
      </React.Suspense>
      <OrbitControls enableZoom={false} enablePan={false} />
    </Canvas>
  );
}
