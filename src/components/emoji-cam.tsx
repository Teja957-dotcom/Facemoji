'use client';

import * as React from 'react';
import * as faceapi from 'face-api.js';
import {
  Camera,
  CameraOff,
  Download,
  LoaderCircle,
  AlertCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import type { Emotion, EmotionEmojiMap } from '@/lib/types';

type DetectionState =
  | 'idle'
  | 'loading_models'
  | 'initializing'
  | 'running'
  | 'stopped'
  | 'error';

const emojiMap: EmotionEmojiMap = {
  neutral: '😐',
  happy: '🙂',
  sad: '😢',
  angry: '😡',
  surprised: '😮',
  disgusted: '🤢',
  fearful: '😨',
};

const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model/';

export default function EmojiCam() {
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const [detectionState, setDetectionState] =
    React.useState<DetectionState>('idle');
  const [errorMessage, setErrorMessage] = React.useState('');
  const [detectedEmotion, setDetectedEmotion] = React.useState<Emotion | null>(
    null
  );
  const detectionIntervalRef = React.useRef<NodeJS.Timeout>();
  const { toast } = useToast();

  const loadModels = React.useCallback(async () => {
    setDetectionState('loading_models');
    try {
      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
        faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
        faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
        faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL),
      ]);
    } catch (error) {
      console.error('Failed to load models:', error);
      setErrorMessage(
        'Failed to load AI models. Please check the console.'
      );
      setDetectionState('error');
    }
  }, []);

  const startVideo = React.useCallback(async () => {
    if (detectionState === 'loading_models' || detectionState === 'initializing')
      return;

    await loadModels();
    setDetectionState('initializing');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: {} });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (error) {
      console.error('Camera access denied:', error);
      setErrorMessage('Camera access denied. Please enable camera permissions in your browser settings.');
      setDetectionState('error');
    }
  }, [detectionState, loadModels]);

  const stopVideo = React.useCallback(() => {
    if (videoRef.current?.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
      videoRef.current.srcObject = null;
      setDetectionState('stopped');
      setDetectedEmotion(null);
      if (detectionIntervalRef.current) {
        clearInterval(detectionIntervalRef.current);
      }
    }
  }, []);

  const handleVideoPlay = () => {
    setDetectionState('running');
    detectionIntervalRef.current = setInterval(async () => {
      if (!videoRef.current || videoRef.current.paused || videoRef.current.ended) {
        return;
      }

      const detections = await faceapi
        .detectSingleFace(
          videoRef.current,
          new faceapi.TinyFaceDetectorOptions()
        )
        .withFaceExpressions();

      if (detections) {
        const expressions = detections.expressions;
        const dominantEmotion = Object.keys(expressions).reduce((a, b) =>
          expressions[a as keyof typeof expressions] > expressions[b as keyof typeof expressions] ? a : b
        ) as Emotion;
        setDetectedEmotion(dominantEmotion);
      } else {
        setDetectedEmotion(null);
      }
    }, 300);
  };

  const handleDownload = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !detectedEmotion) {
      toast({
        variant: 'destructive',
        title: 'Cannot Download',
        description: 'No face detected to create a snapshot.',
      });
      return;
    }

    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = video.videoWidth;
    tempCanvas.height = video.videoHeight;
    const ctx = tempCanvas.getContext('2d');

    if (!ctx) return;

    ctx.drawImage(video, 0, 0, tempCanvas.width, tempCanvas.height);
    
    ctx.font = `${tempCanvas.width / 5}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const detections = (faceapi.detectSingleFace(video, new faceapi.TinyFaceDetectorOptions())).withFaceExpressions();

    detections.then(result => {
      if (result) {
        const { x, y, width, height } = result.detection.box;
        const centerX = x + width / 2;
        const centerY = y + height / 2;
        ctx.fillText(emojiMap[detectedEmotion], centerX, centerY);
      } else {
         // Fallback to center if no detection on this frame
        ctx.fillText(emojiMap[detectedEmotion], tempCanvas.width / 2, tempCanvas.height / 2);
      }
  
      const link = document.createElement('a');
      link.download = 'facemoji.png';
      link.href = tempCanvas.toDataURL('image/png');
      link.click();
  
      toast({
        title: 'Snapshot Downloaded!',
        description: 'Your FaceMoji has been saved.',
      });
    });
  };

  React.useEffect(() => {
    return () => {
      stopVideo();
    };
  }, [stopVideo]);

  return (
    <div className="relative h-full w-full">
      <video
        ref={videoRef}
        onPlay={handleVideoPlay}
        autoPlay
        muted
        playsInline
        className="h-full w-full object-cover"
      ></video>
      <canvas ref={canvasRef} className="absolute inset-0" />
      {detectedEmotion && (
        <div
          className="pointer-events-none absolute inset-0 flex items-center justify-center transition-opacity duration-300"
          key={detectedEmotion}
        >
          <span
            className="animate-in fade-in zoom-in-50 text-7xl drop-shadow-lg sm:text-9xl"
          >
            {emojiMap[detectedEmotion]}
          </span>
        </div>
      )}

      <div className="absolute inset-0 flex items-center justify-center bg-black/30 p-4 opacity-0 transition-opacity hover:opacity-100">
        <div className="flex flex-col sm:flex-row items-center gap-4">
          {(detectionState === 'idle' || detectionState === 'stopped' || detectionState === 'error') && (
            <Button
              size="lg"
              onClick={startVideo}
              disabled={detectionState === 'loading_models' || detectionState === 'initializing'}
            >
              {detectionState === 'loading_models' || detectionState === 'initializing' ? (
                <LoaderCircle className="animate-spin" />
              ) : (
                <Camera />
              )}
              Start Camera
            </Button>
          )}

          {detectionState === 'running' && (
            <>
              <Button size="lg" onClick={stopVideo} variant="destructive">
                <CameraOff />
                Stop Camera
              </Button>
              <Button size="lg" onClick={handleDownload} className="bg-accent hover:bg-accent/90 text-accent-foreground">
                <Download />
                Download
              </Button>
            </>
          )}
        </div>
      </div>
      
      {detectionState === 'error' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/90 text-center p-4">
            <AlertCircle className="h-12 w-12 text-destructive" />
            <h3 className="mt-4 text-lg font-semibold">An Error Occurred</h3>
            <p className="mt-2 text-sm text-muted-foreground">{errorMessage}</p>
            <Button onClick={startVideo} className="mt-6">Try Again</Button>
        </div>
      )}
    </div>
  );
}
