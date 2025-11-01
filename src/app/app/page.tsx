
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
            variant: "destructive",
            title: "Cannot Download",
            description: "No emoji to download.",
        });
        return;
    }

    const tempCanvas = document.createElement("canvas");
    const emojiSpan = emojiElement.querySelector('span');

    if (!emojiSpan) return;

    // To get a high-resolution image, we'll render at a larger size.
    const scale = 4; 
    const size = 512;
    tempCanvas.width = size;
    tempCanvas.height = size;
    
    const ctx = tempCanvas.getContext("2d");
    if (!ctx) return;
    
    // Get the background color
    const computedStyle = window.getComputedStyle(emojiElement);
    ctx.fillStyle = computedStyle.backgroundColor;
    ctx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);
    
    // Get emoji styles
    const emojiStyle = window.getComputedStyle(emojiSpan);
    ctx.font = `${parseFloat(emojiStyle.fontSize) * scale}px ${emojiStyle.fontFamily}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = emojiStyle.color;

    // Draw emoji in the center
    ctx.fillText(emojiSpan.innerText, tempCanvas.width / 2, tempCanvas.height / 2);

    const link = document.createElement('a');
    link.download = `facemoji-${dominantEmotion}.png`;
    link.href = tempCanvas.toDataURL('image/png');
    link.click();

    toast({
        title: "Emoji Downloaded!",
        description: `Your ${dominantEmotion} FaceMoji has been saved.`,
    });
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
        >
          <div className="relative flex items-center justify-center w-full h-full">
            <span className="text-[20vw] drop-shadow-2xl transition-transform duration-500 ease-in-out transform scale-100 group-hover:scale-110">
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
