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
import { cn } from '@/lib/utils';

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

const floatingEmojiOptions = ['❤️', '⭐', '✨', '🎉', '😂', '😍', '🥳', '😎', '🤩', '🤯'];

const FloatingEmojis = React.memo(({ isAnimating }: { isAnimating: boolean }) => {
  if (!isAnimating) return null;

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {Array.from({ length: 15 }).map((_, i) => {
        const style = {
          left: `${Math.random() * 100}%`,
          animationDuration: `${2 + Math.random() * 3}s`,
          animationDelay: `${Math.random() * 2}s`,
          fontSize: `${1.5 + Math.random() * 1.5}rem`,
        };
        return (
          <span
            key={i}
            className="floating-emoji absolute bottom-0"
            style={style}
          >
            {floatingEmojiOptions[Math.floor(Math.random() * floatingEmojiOptions.length)]}
          </span>
        );
      })}
    </div>
  );
});
FloatingEmojis.displayName = 'FloatingEmojis';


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
  const [isAnimating, setIsAnimating] = React.useState(false);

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

  React.useEffect(() => {
    if (dominantEmotion !== 'neutral') {
      setIsAnimating(true);
      const animationTimer = setTimeout(() => {
        setIsAnimating(false);
      }, 800); // Animation duration
      const resetTimer = setTimeout(() => {
        setDominantEmotion('neutral');
      }, 5000); // Reset after 5 seconds

      return () => {
        clearTimeout(animationTimer);
        clearTimeout(resetTimer);
      };
    }
  }, [dominantEmotion]);

  const handleDetectionChange = (faces: FaceDetection[], state: DetectionState) => {
    setDetectedFaces(faces);
    if (state === 'running' && faces.length > 0) {
      const primaryFace = faces.sort((a, b) => b.detection.box.width - a.detection.box.width)[0];
      // Only update if the emotion is new and we are not in the middle of a reaction cycle
      if (primaryFace.dominantEmotion !== dominantEmotion && !isAnimating) {
        setDominantEmotion(primaryFace.dominantEmotion);
      }
    } else if (state === 'running' && faces.length === 0) {
       if (!isAnimating) {
        setDominantEmotion('neutral');
      }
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
    const emojiElement = emojiDisplayRef.current;
    if (!emojiElement || detectedFaces.length === 0) {
      toast({
        variant: 'destructive',
        title: 'Cannot Download',
        description: 'No emoji to download.',
      });
      return;
    }
  
    const tempCanvas = document.createElement('canvas');
    const emojiSpan = emojiElement.querySelector('.main-emoji');
  
    if (!emojiSpan) return;
  
    const scale = 2;
    const width = 1024;
    const height = 512;
    tempCanvas.width = width * scale;
    tempCanvas.height = height * scale;
  
    const ctx = tempCanvas.getContext('2d');
    if (!ctx) return;
  
    ctx.scale(scale, scale);
  
    const computedStyle = window.getComputedStyle(emojiElement);
    ctx.fillStyle = computedStyle.backgroundColor;
    ctx.fillRect(0, 0, width, height);
  
    const emojiStyle = window.getComputedStyle(emojiSpan);
    ctx.font = `${parseFloat(emojiStyle.fontSize) * 2}px ${emojiStyle.fontFamily}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = emojiStyle.color;
    ctx.fillText(emojiSpan.textContent || '', width / 4, height / 2);
    
    const link = document.createElement('a');
    link.download = `facemoji-${dominantEmotion}.png`;
    link.href = tempCanvas.toDataURL('image/png');
    link.click();
  
    toast({
      title: 'Emoji Downloaded!',
      description: `Your ${dominantEmotion} FaceMoji has been saved.`,
    });
  };

  const currentEmoji = emojiMap[dominantEmotion] || emojiMap.neutral;
  const bgColor = emotionColors[dominantEmotion] || emotionColors.neutral;
  const showFloatingEmojis = isAnimating && dominantEmotion !== 'neutral';

  return (
    <div className="flex h-screen w-full flex-col bg-background">
      <Header>
        <SettingsPanel emojiMap={emojiMap} setEmojiMap={setEmojiMap} />
      </Header>
      <main className="flex flex-1 flex-col md:flex-row">
        <div 
          ref={emojiDisplayRef}
          className="relative flex flex-1 flex-col items-center justify-center bg-gradient-animation p-8 md:w-1/2"
          style={{ background: bgColor }}
        >
          <FloatingEmojis isAnimating={showFloatingEmojis} />
          <div className="relative flex items-center justify-center w-full h-full">
            <span className={cn(
              "main-emoji text-[20vw] drop-shadow-2xl",
              isAnimating && "animate-jump"
              )}>
              {currentEmoji}
            </span>
          </div>
          <div className="flex gap-4 mt-auto absolute bottom-8">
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
                videoRef={videoRef}
                detectionState={detectionState}
                hasCameraPermission={hasCameraPermission}
            />
        </div>
      </main>
    </div>
  );
}
