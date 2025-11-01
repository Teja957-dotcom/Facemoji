
'use client';
import * as React from 'react';
import * as faceapi from 'face-api.js';
import { Header } from '@/components/header';
import { SettingsPanel } from '@/components/settings-panel';
import EmojiCam, { type FaceDetection } from '@/components/emoji-cam';
import type { Emotion, EmotionEmojiMap, EmotionSoundMap } from '@/lib/types';
import { emotionColors, ALL_EMOTIONS } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Camera, CameraOff, Download, LoaderCircle, RotateCw, ImageUp } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/card';
import { getEmojiSoundSuggestions } from '@/lib/actions';

const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model/';

const initialEmojiMap: EmotionEmojiMap = {
  neutral: '😐',
  happy: '🙂',
  laughing: '😂',
  sad: '😢',
  angry: '😡',
  surprised: '😮',
  disgusted: '🤢',
  fearful: '😱',
};

const floatingEmojiOptions = ['❤️', '⭐', '✨', '🎉', '😂', '😍', '🥳', '😎', '🤩', '🤯'];

type ReactionStep = 
  | 'LOADING_ASSETS'
  | 'AWAITING_FIRST'
  | 'ANIMATING_FIRST'
  | 'AWAITING_SECOND'
  | 'ANIMATING_SECOND'
  | 'COMPLETED';

type ReactionData = {
  emotion: Emotion;
  expressions: faceapi.FaceExpressions;
};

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
  const [soundMap, setSoundMap] = React.useState<EmotionSoundMap | null>(null);
  const [detectionState, setDetectionState] = React.useState<'idle' |'loading_models' | 'initializing' | 'running' | 'stopped' | 'error'>('loading_models');
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const audioRef = React.useRef<HTMLAudioElement>(null);
  const emojiDisplayRef = React.useRef<HTMLDivElement>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [isModelsLoaded, setIsModelsLoaded] = React.useState(false);
  const [hasCameraPermission, setHasCameraPermission] = React.useState<boolean | undefined>(undefined);
  const { toast } = useToast();
  
  const [reactionStep, setReactionStep] = React.useState<ReactionStep>('LOADING_ASSETS');
  const [firstReaction, setFirstReaction] = React.useState<ReactionData | null>(null);
  const [secondReaction, setSecondReaction] = React.useState<ReactionData | null>(null);
  const [currentEmoji, setCurrentEmoji] = React.useState<string>(initialEmojiMap.neutral);
  const [currentBgColor, setCurrentBgColor] = React.useState<string>(emotionColors.neutral);
  const [isAnimating, setIsAnimating] = React.useState(false);
  const [uploadedImage, setUploadedImage] = React.useState<string | null>(null);

  const getDominantEmotion = React.useCallback((expressions: faceapi.FaceExpressions): Emotion => {
    if (expressions.happy > 0.95) {
      return 'laughing';
    }
    if (expressions.fearful > 0.2 && expressions.fearful > expressions.surprised) {
      return 'fearful';
    }
    let dominantEmotion: Emotion = 'neutral';
    let maxScore = 0;
    for (const [emotion, score] of Object.entries(expressions)) {
      if (score > maxScore) {
        maxScore = score;
        dominantEmotion = emotion as Emotion;
      }
    }
    return dominantEmotion;
  }, []);

  React.useEffect(() => {
    const loadAssets = async () => {
      setReactionStep('LOADING_ASSETS');
      try {
        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
          faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL),
          faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
          faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
        ]);
        setIsModelsLoaded(true);
        setDetectionState('stopped');
        
        const sounds = await getEmojiSoundSuggestions();
        if ('error' in sounds) {
            toast({ variant: "destructive", title: "Could not generate sounds", description: sounds.error });
            setSoundMap({});
        } else {
            setSoundMap(sounds);
        }

        setReactionStep('AWAITING_FIRST');
        
      } catch (error) {
        console.error('Failed to load assets:', error);
        setDetectionState('error');
        setReactionStep('AWAITING_FIRST'); 
      }
    };
    loadAssets();
  }, [toast]);
  
  const triggerAnimation = (emotion: Emotion, step: 'first' | 'second' | 'single') => {
    setCurrentEmoji(emojiMap[emotion] || initialEmojiMap[emotion]);
    setCurrentBgColor(emotionColors[emotion]);
    setIsAnimating(true);
    
    if (audioRef.current && soundMap && soundMap[emotion]) {
        audioRef.current.src = soundMap[emotion];
        audioRef.current.play().catch(err => console.error("Failed to play sound:", err));
    }

    setTimeout(() => {
      setIsAnimating(false);
      
      if (step !== 'single') {
        setCurrentEmoji(initialEmojiMap.neutral);
        setCurrentBgColor(emotionColors.neutral);
      }

      if (step === 'first') {
        setReactionStep('AWAITING_SECOND');
      } else if (step === 'second') {
        setReactionStep('COMPLETED');
      } else {
        // After single animation, go back to awaiting first
        setReactionStep('AWAITING_FIRST');
      }
    }, 5000);
  };

  const handleDetectionChange = (faces: FaceDetection[]) => {
    if (faces.length === 0) return;

    const primaryFace = faces.sort((a, b) => b.detection.box.width - a.detection.box.width)[0];
    const newEmotion = primaryFace.dominantEmotion;

    if (newEmotion !== 'neutral') {
      const reactionData: ReactionData = {
        emotion: newEmotion,
        expressions: primaryFace.expressions,
      };

      if (reactionStep === 'AWAITING_FIRST') {
        setFirstReaction(reactionData);
        setReactionStep('ANIMATING_FIRST');
        triggerAnimation(newEmotion, 'first');
      } else if (reactionStep === 'AWAITING_SECOND') {
        setSecondReaction(reactionData);
        setReactionStep('ANIMATING_SECOND');
        triggerAnimation(newEmotion, 'second');
      }
    }
  };

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !isModelsLoaded) return;
  
    handleReset();
    setDetectionState('initializing'); // Show loading state
  
    const imageUrl = URL.createObjectURL(file);
    setUploadedImage(imageUrl);
  
    const image = await faceapi.bufferToImage(file);
    const detections = await faceapi
      .detectAllFaces(image, new faceapi.TinyFaceDetectorOptions({ scoreThreshold: 0.5 }))
      .withFaceLandmarks()
      .withFaceExpressions();
  
    setDetectionState('stopped'); // Reset state after detection
  
    if (detections.length > 0) {
      const primaryDetection = detections[0];
      const emotion = getDominantEmotion(primaryDetection.expressions);
      const reactionData: ReactionData = {
        emotion,
        expressions: primaryDetection.expressions,
      };
      setFirstReaction(reactionData); // Store for download
      setSecondReaction(null); // Clear second reaction
      setReactionStep('ANIMATING_FIRST'); // Start animation
      triggerAnimation(emotion, 'single'); // Use 'single' step for uploads
    } else {
      toast({
        variant: 'destructive',
        title: 'Detection Failed',
        description: 'Could not find a face in the uploaded image.',
      });
      setUploadedImage(null);
      setReactionStep('AWAITING_FIRST');
    }
  };


  const startVideo = async () => {
    if (detectionState === 'running' || !isModelsLoaded) return;
    handleReset();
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
    }
    setDetectionState('stopped');
  };

  const handleDownload = () => {
    const reactionToDownload = secondReaction || firstReaction;
    if (!reactionToDownload) {
        toast({
            variant: "destructive",
            title: "Cannot Download",
            description: "No reaction has been captured yet.",
        });
        return;
    }

    const { emotion, expressions } = reactionToDownload;

    const tempCanvas = document.createElement('canvas');
    const scale = 2;
    const width = 1024;
    const height = 512;
    tempCanvas.width = width * scale;
    tempCanvas.height = height * scale;

    const ctx = tempCanvas.getContext('2d');
    if (!ctx) return;

    ctx.scale(scale, scale);
    ctx.fillStyle = emotionColors[emotion];
    ctx.fillRect(0, 0, width, height);

    // Draw Emoji
    ctx.font = `200px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'black';
    ctx.fillText(emojiMap[emotion] || initialEmojiMap[emotion], width / 4, height / 2);

    // Draw Analysis
    const analysisX = width / 2 + 50;
    const analysisY = 60;
    const analysisWidth = width / 2 - 100;
    ctx.fillStyle = 'black';
    ctx.font = 'bold 28px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('Emotion Analysis', analysisX, analysisY);

    const sortedEmotions = Object.entries(expressions).sort(([, a], [, b]) => b - a);
    let currentY = analysisY + 60;
    const barHeight = 18;
    const progressBg = '#e0e0e0';
    const progressFg = '#3b82f6';

    sortedEmotions.forEach(([emotion, score]) => {
        ctx.font = '18px Inter, sans-serif';
        ctx.fillStyle = '#333';
        ctx.fillText(emotion.charAt(0).toUpperCase() + emotion.slice(1), analysisX, currentY);

        ctx.font = 'bold 18px Inter, sans-serif';
        ctx.fillStyle = '#000';
        ctx.textAlign = 'right';
        ctx.fillText(`${(score * 100).toFixed(1)}%`, analysisX + analysisWidth, currentY);
        ctx.textAlign = 'left';

        currentY += 30;
        ctx.fillStyle = progressBg;
        ctx.fillRect(analysisX, currentY, analysisWidth, barHeight);
        ctx.fillStyle = progressFg;
        ctx.fillRect(analysisX, currentY, analysisWidth * score, barHeight);
        currentY += 40;
    });

    const link = document.createElement('a');
    link.download = `facemoji-${emotion}.png`;
    link.href = tempCanvas.toDataURL('image/png');
    link.click();

    toast({
        title: 'Emoji Downloaded!',
        description: `Your ${emotion} FaceMoji has been saved.`,
    });
};

const handleReset = () => {
    stopVideo();
    setFirstReaction(null);
    setSecondReaction(null);
    setCurrentEmoji(initialEmojiMap.neutral);
    setCurrentBgColor(emotionColors.neutral);
    setIsAnimating(false);
    setUploadedImage(null);
    if (fileInputRef.current) {
        fileInputRef.current.value = '';
    }
    if (isModelsLoaded) {
      setReactionStep('AWAITING_FIRST');
    } else {
      setReactionStep('LOADING_ASSETS');
    }
  };


  const getInstructionText = () => {
    if (detectionState === 'initializing' && !uploadedImage) return 'Initializing...';
    if (reactionStep === 'LOADING_ASSETS') return 'Loading AI assets & sounds...';
    if (detectionState !== 'running' && !uploadedImage) {
      return 'Start camera or upload an image.';
    }
    if (uploadedImage && detectionState !== 'running') {
        if(isAnimating) return 'Great reaction!';
        return 'Upload another image?';
    }

    switch(reactionStep) {
      case 'AWAITING_FIRST': return 'Show me your first reaction!';
      case 'ANIMATING_FIRST': return 'Great reaction!';
      case 'AWAITING_SECOND': return 'Now, show me another reaction!';
      case 'ANIMATING_SECOND': return 'Awesome second reaction!';
      case 'COMPLETED': return 'All done! You can download your last Moji or reset.';
      default: return 'Ready when you are!';
    }
  }
  
  const isLoading = reactionStep === 'LOADING_ASSETS' || (detectionState === 'initializing' && !uploadedImage);

  return (
    <div className="flex h-screen w-full flex-col bg-background">
      <Header>
        <SettingsPanel emojiMap={emojiMap} setEmojiMap={setEmojiMap} />
      </Header>
      <main className="flex flex-1 flex-col md:flex-row">
        <div 
          ref={emojiDisplayRef}
          className="relative flex flex-1 flex-col items-center justify-center bg-gradient-animation p-8 md:w-1/2"
          style={{ background: currentBgColor }}
        >
          <audio ref={audioRef} />
          <FloatingEmojis isAnimating={isAnimating} />
           <Card className="absolute top-4 left-4 right-4 bg-white/30 backdrop-blur-sm border-none">
            <CardContent className="p-4 text-center">
              <p className="text-lg font-semibold text-gray-800">{getInstructionText()}</p>
            </CardContent>
          </Card>
          <div className="relative flex flex-1 items-center justify-center w-full h-full">
            <span className={cn(
              "main-emoji text-[20vw] drop-shadow-2xl",
              isAnimating && (currentEmoji === '😂' ? "animate-bounce" : "animate-jump")
              )}>
              {currentEmoji}
            </span>
          </div>
          <Card className="bg-white/30 backdrop-blur-sm border-none shadow-lg w-full max-w-md">
            <CardContent className="p-4 flex flex-wrap items-center justify-center gap-2">
                <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleImageUpload}
                    accept="image/png, image/jpeg, image/jpg"
                    className="hidden"
                />
                {detectionState !== 'running' ? (
                    <Button size="lg" onClick={startVideo} disabled={!isModelsLoaded || isLoading}>
                        {isLoading ? <LoaderCircle className="animate-spin" /> : <Camera />}
                        Start Camera
                    </Button>
                ) : (
                    <Button size="lg" onClick={() => { stopVideo(); }} variant="destructive">
                        <CameraOff />
                        Stop Camera
                    </Button>
                )}
                 <Button
                    size="lg"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={!isModelsLoaded || isLoading || detectionState === 'running'}
                >
                    <ImageUp />
                    Upload Image
                </Button>
                <Button 
                    size="lg" 
                    onClick={handleDownload} 
                    className="bg-accent text-accent-foreground hover:bg-accent/90" 
                    disabled={!firstReaction || isAnimating}
                >
                  <Download />
                  Download Moji
                </Button>
                <Button 
                  size="lg" 
                  variant="outline" 
                  onClick={handleReset}
                  disabled={isLoading || isAnimating }
                >
                  <RotateCw />
                  Reset
                </Button>
            </CardContent>
          </Card>
        </div>
        <div className="flex items-center justify-center p-4 md:w-1/2 md:p-8">
            <EmojiCam 
                onDetectionChange={handleDetectionChange}
                videoRef={videoRef}
                detectionState={detectionState}
                hasCameraPermission={hasCameraPermission}
                isDetecting={(reactionStep === 'AWAITING_FIRST' || reactionStep === 'AWAITING_SECOND') && detectionState === 'running'}
                uploadedImage={uploadedImage}
            />
        </div>
      </main>
    </div>
  );
}
