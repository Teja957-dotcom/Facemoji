
'use client';
import * as React from 'react';
import * as faceapi from 'face-api.js';
import { Header } from '@/components/header';
import { SettingsPanel } from '@/components/settings-panel';
import EmojiCam, { type FaceDetection, type DetectionState } from '@/components/emoji-cam';
import type { Emotion, EmotionEmojiMap } from '@/lib/types';
import { emotionColors } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Camera, CameraOff, Download, LoaderCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { EmojiModel } from '@/components/emoji-model';

const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model/';

const initialEmojiMap: EmotionEmojiMap = {
  neutral: '😐',
  happy: '🙂',
  sad: '😢',
  angry: '😡',
  surprised: '😮',
  disgusted: '🤢',
  fearful: '😨',
};

export default function App() {
  const [emojiMap, setEmojiMap] = React.useState<EmotionEmojiMap>(initialEmojiMap);
  const [detectedFaces, setDetectedFaces] = React.useState<FaceDetection[]>([]);
  const [detectionState, setDetectionState] = React.useState<DetectionState>('loading_models');
  const [dominantEmotion, setDominantEmotion] = React.useState<Emotion>('neutral');
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const emojiDisplayRef = React.useRef<HTMLDivElement>(null);
  const [isModelsLoaded, setIsModelsLoaded] = React.useState(false);
  const [hasCameraPermission, setHasCameraPermission] = React.useState<boolean | undefined>(undefined);
  const { toast } = useToast();
  const [isClient, setIsClient] = React.useState(false);

  React.useEffect(() => {
    // This ensures the component is only rendered on the client
    setIsClient(true);
  }, []);


  React.useEffect(() => {
    const loadModels = async () => {
      try {
        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
          faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL),
          faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
          faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
        ]);
        setIsModelsLoaded(true);
        setDetectionState('stopped');
      } catch (error) {
        console.error('Failed to load models:', error);
        setDetectionState('error');
      }
    };
    loadModels();
  }, []);

  const handleDetectionChange = (faces: FaceDetection[], state: DetectionState) => {
    setDetectedFaces(faces);
    if (state === 'running' && faces.length > 0) {
      const primaryFace = faces.sort((a, b) => b.detection.box.width - a.detection.box.width)[0];
      setDominantEmotion(primaryFace.dominantEmotion);
    } else if (faces.length === 0) {
      setDominantEmotion('neutral');
    }
  };

  const startVideo = async () => {
    if (detectionState === 'running' || !isModelsLoaded) return;
    setDetectionState('initializing');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: {} });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => {
          setDetectionState('running');
        };
      }
      setHasCameraPermission(true);
    } catch (error) {
      console.error('Camera access denied:', error);
      setHasCameraPermission(false);
      setDetectionState('error');
    }
  };

  const stopVideo = () => {
    if (videoRef.current?.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
      videoRef.current.srcObject = null;
      setDetectionState('stopped');
      setDetectedFaces([]);
      setDominantEmotion('neutral');
    }
  };

  const handleDownload = () => {
    // This function might need to be adapted for 3D model screenshotting
    toast({
        variant: 'destructive',
        title: 'Download Not Implemented',
        description: 'Downloading the 3D emoji is not yet supported.',
      });
  };

  const bgColor = emotionColors[dominantEmotion];

  return (
    <div className="flex h-screen w-full flex-col bg-background">
      <Header>
        <SettingsPanel emojiMap={emojiMap} setEmojiMap={setEmojiMap} />
      </Header>
      <main className="flex flex-1 flex-col md:flex-row">
        <div 
          ref={emojiDisplayRef}
          className="flex flex-1 flex-col items-center justify-center bg-gradient-animation p-8 md:w-1/2"
          style={{ background: bgColor }}
        >
          {isClient && (
            <Canvas camera={{ position: [0, 0, 5], fov: 45 }} className="w-full h-full">
              <ambientLight intensity={1.5} />
              <directionalLight position={[10, 10, 5]} intensity={1} />
              <React.Suspense fallback={null}>
                  <EmojiModel emotion={dominantEmotion} />
              </React.Suspense>
              <OrbitControls enableZoom={false} enablePan={false} />
            </Canvas>
          )}
          <div className="absolute bottom-8 flex gap-4">
            {detectionState !== 'running' ? (
                <Button size="lg" onClick={startVideo} disabled={!isModelsLoaded || detectionState === 'initializing'}>
                    {detectionState === 'loading_models' || detectionState === 'initializing' ? <LoaderCircle className="animate-spin" /> : <Camera />}
                    Start Camera
                </Button>
            ) : (
                <Button size="lg" onClick={stopVideo} variant="destructive">
                    <CameraOff />
                    Stop Camera
                </Button>
            )}
            <Button size="lg" onClick={handleDownload} className="bg-accent text-accent-foreground hover:bg-accent/90" disabled={detectionState !== 'running'}>
              <Download />
              Download Moji
            </Button>
          </div>
        </div>
        <div className="flex items-center justify-center p-4 md:w-1/2 md:p-8">
            <EmojiCam 
                onDetectionChange={handleDetectionChange}
                emojiMap={emojiMap}
                videoRef={videoRef}
                detectionState={detectionState}
                startVideo={startVideo}
                stopVideo={stopVideo}
                hasCameraPermission={hasCameraPermission}
            />
        </div>
      </main>
    </div>
  );
}
