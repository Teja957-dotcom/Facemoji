
'use client';
import * as React from 'react';
import * as faceapi from 'face-api.js';
import { Header } from '@/components/header';
import { SettingsPanel } from '@/components/settings-panel';
import EmojiCam, { type FaceDetection, type DetectionState } from '@/components/emoji-cam';
import type { Emotion, EmotionEmojiMap } from '@/lib/types';
import { ALL_EMOTIONS, emotionColors } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Camera, CameraOff, Download, LoaderCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Progress } from '@/components/ui/progress';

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

  // State for 360-degree rotation
  const [isDragging, setIsDragging] = React.useState(false);
  const [startX, setStartX] = React.useState(0);
  const [rotationY, setRotationY] = React.useState(0);
  const [currentRotation, setCurrentRotation] = React.useState(0);
  const emojiRef = React.useRef<HTMLDivElement>(null);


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
    const emojiSpan = emojiElement.querySelector('span');
  
    if (!emojiSpan) return;
  
    // To get a high-resolution image, we'll render at a larger size.
    const scale = 2;
    const width = 1024;
    const height = 512;
    tempCanvas.width = width * scale;
    tempCanvas.height = height * scale;
  
    const ctx = tempCanvas.getContext('2d');
    if (!ctx) return;
  
    ctx.scale(scale, scale);
  
    // Background for the whole canvas
    const computedStyle = window.getComputedStyle(emojiElement);
    ctx.fillStyle = computedStyle.backgroundColor;
    ctx.fillRect(0, 0, width, height);
  
    // --- Draw Emoji on the left half ---
    const emojiStyle = window.getComputedStyle(emojiSpan);
    ctx.font = `${parseFloat(emojiStyle.fontSize) * 2}px ${emojiStyle.fontFamily}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = emojiStyle.color;
    ctx.fillText(emojiSpan.innerText, width / 4, height / 2);
  
    // --- Draw Analysis on the right half ---
    const analysisX = width / 2 + 50;
    const analysisY = 80;
    const analysisWidth = width / 2 - 100;
  
    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--foreground').trim();
    ctx.font = 'bold 24px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('Emotion Analysis', analysisX, analysisY);
  
    const expressions = detectedFaces[0]?.expressions;
    if (expressions) {
      const sortedEmotions = Object.entries(expressions).sort(([, a], [, b]) => b - a);
      
      let currentY = analysisY + 60;
      const barHeight = 16;
      const progressBg = getComputedStyle(document.documentElement).getPropertyValue('--secondary').trim();
      const progressFg = getComputedStyle(document.documentElement).getPropertyValue('--primary').trim();
  
      sortedEmotions.forEach(([emotion, score]) => {
        // Draw emotion label
        ctx.font = '16px Inter, sans-serif';
        ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--muted-foreground').trim();
        ctx.fillText(emotion.charAt(0).toUpperCase() + emotion.slice(1), analysisX, currentY);
  
        // Draw score
        ctx.font = '16px Inter, sans-serif';
        ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--foreground').trim();
        ctx.textAlign = 'right';
        ctx.fillText(`${(score * 100).toFixed(1)}%`, analysisX + analysisWidth, currentY);
        ctx.textAlign = 'left';
  
        currentY += 25;
  
        // Draw progress bar background
        ctx.fillStyle = progressBg;
        ctx.fillRect(analysisX, currentY, analysisWidth, barHeight);
        
        // Draw progress bar foreground
        ctx.fillStyle = progressFg;
        ctx.fillRect(analysisX, currentY, analysisWidth * score, barHeight);
  
        currentY += 40;
      });
    }
  
    const link = document.createElement('a');
    link.download = `facemoji-${dominantEmotion}.png`;
    link.href = tempCanvas.toDataURL('image/png');
    link.click();
  
    toast({
      title: 'Emoji Downloaded!',
      description: `Your ${dominantEmotion} FaceMoji has been saved.`,
    });
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setStartX(e.pageX);
    setCurrentRotation(rotationY);
    if(emojiRef.current) emojiRef.current.style.transition = 'none';
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    const x = e.pageX;
    const delta = x - startX;
    setRotationY(currentRotation + delta);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    if(emojiRef.current) emojiRef.current.style.transition = 'transform 0.5s ease-out';
  };
  
  const handleTouchStart = (e: React.TouchEvent) => {
    setIsDragging(true);
    setStartX(e.touches[0].pageX);
    setCurrentRotation(rotationY);
    if(emojiRef.current) emojiRef.current.style.transition = 'none';
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging) return;
    const x = e.touches[0].pageX;
    const delta = x - startX;
    setRotationY(currentRotation + delta);
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
    if(emojiRef.current) emojiRef.current.style.transition = 'transform 0.5s ease-out';
  };

  const currentEmoji = detectedFaces.length > 0 ? emojiMap[dominantEmotion] : emojiMap.neutral;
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
          onMouseLeave={handleMouseUp}
        >
          <div
            ref={emojiRef}
            className="relative flex items-center justify-center w-full h-full cursor-grab"
            style={{ 
              transform: `rotateY(${rotationY}deg)`,
              transformStyle: 'preserve-3d',
              transition: 'transform 0.5s ease-out'
            }}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            <span 
              className="text-[20vw] drop-shadow-2xl"
              style={{
                transform: 'translateZ(50px)', // Give the emoji some depth
              }}
            >
              {currentEmoji}
            </span>
          </div>
          <div className="flex gap-4 mt-auto">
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
 