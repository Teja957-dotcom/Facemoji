'use client';

import * as React from 'react';
import * as faceapi from 'face-api.js';
import {
  Camera,
  CameraOff,
  Download,
  LoaderCircle,
  AlertCircle,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import type { Emotion, EmotionEmojiMap } from '@/lib/types';
import { Progress } from './ui/progress';
import { Badge } from './ui/badge';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';

type DetectionState =
  | 'idle'
  | 'loading_models'
  | 'initializing'
  | 'running'
  | 'stopped'
  | 'error';

type FaceDetection = {
  detection: faceapi.Detection;
  expressions: faceapi.FaceExpressions;
  dominantEmotion: Emotion;
};

const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model/';

export default function EmojiCam({
  onEmotionChange,
  emojiMap,
}: {
  onEmotionChange: (emotion: Emotion | null) => void;
  emojiMap: EmotionEmojiMap;
}) {
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const [detectionState, setDetectionState] =
    React.useState<DetectionState>('loading_models');
  const [errorMessage, setErrorMessage] = React.useState('');
  const [detectedFaces, setDetectedFaces] = React.useState<FaceDetection[]>([]);
  const detectionIntervalRef = React.useRef<NodeJS.Timeout>();
  const { toast } = useToast();
  const [hasCameraPermission, setHasCameraPermission] = React.useState<
    boolean | undefined
  >(undefined);
  const [isModelsLoaded, setIsModelsLoaded] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);

  const loadModels = React.useCallback(async () => {
    try {
      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
        faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
        faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
        faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL),
      ]);
      setIsModelsLoaded(true);
      setDetectionState('stopped');
    } catch (error) {
      console.error('Failed to load models:', error);
      setErrorMessage(
        'Failed to load AI models. Please check the console.'
      );
      setDetectionState('error');
    }
  }, []);

  React.useEffect(() => {
    loadModels();
  }, [loadModels]);

  const startVideo = React.useCallback(async () => {
    if (detectionState === 'running' || !isModelsLoaded) return;
    setDetectionState('initializing');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: {} });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setHasCameraPermission(true);
    } catch (error) {
      console.error('Camera access denied:', error);
      setHasCameraPermission(false);
      setErrorMessage('Camera access denied. Please enable camera permissions in your browser settings.');
      setDetectionState('error');
    }
  }, [detectionState, isModelsLoaded]);

  const stopVideo = React.useCallback(() => {
    if (videoRef.current?.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
      videoRef.current.srcObject = null;
      setDetectionState('stopped');
      setDetectedFaces([]);
      onEmotionChange(null);
      if (detectionIntervalRef.current) {
        clearInterval(detectionIntervalRef.current);
      }
    }
  }, [onEmotionChange]);

  const handleVideoPlay = () => {
    setDetectionState('running');
    detectionIntervalRef.current = setInterval(async () => {
      if (!videoRef.current || videoRef.current.paused || videoRef.current.ended || !containerRef.current) {
        return;
      }

      const detections = await faceapi
        .detectAllFaces(
          videoRef.current,
          new faceapi.TinyFaceDetectorOptions()
        )
        .withFaceExpressions();

      if (!containerRef.current) return;

      const displaySize = {
        width: containerRef.current.clientWidth,
        height: containerRef.current.clientHeight,
      };

      const resizedDetections = faceapi.resizeResults(detections, displaySize);

      if (resizedDetections.length > 0) {
        const faces = resizedDetections.map(d => {
            const dominantEmotion = Object.entries(d.expressions).reduce((a, b) => b[1] > a[1] ? b : a)[0] as Emotion;
            return { ...d, dominantEmotion };
        });
        setDetectedFaces(faces);
        onEmotionChange(faces[0].dominantEmotion);
      } else {
        setDetectedFaces([]);
        onEmotionChange(null);
      }
    }, 300);
  };

  const handleDownload = () => {
    const video = videoRef.current;
    if (!video || detectedFaces.length === 0) {
      toast({
        variant: 'destructive',
        title: 'Cannot Download',
        description: 'No faces detected to create a snapshot.',
      });
      return;
    }

    const tempCanvas = document.createElement('canvas');
    const container = containerRef.current;
    if (!container) return;

    // Use the container's client dimensions which match the video's display size
    tempCanvas.width = container.clientWidth;
    tempCanvas.height = container.clientHeight;

    const ctx = tempCanvas.getContext('2d');
    if (!ctx) return;
    
    // Calculate scale to draw video centered and covering the canvas
    const videoAspectRatio = video.videoWidth / video.videoHeight;
    const canvasAspectRatio = tempCanvas.width / tempCanvas.height;
    let sx, sy, sWidth, sHeight;

    if (videoAspectRatio > canvasAspectRatio) {
        sHeight = video.videoHeight;
        sWidth = sHeight * canvasAspectRatio;
        sx = (video.videoWidth - sWidth) / 2;
        sy = 0;
    } else {
        sWidth = video.videoWidth;
        sHeight = sWidth / canvasAspectRatio;
        sx = 0;
        sy = (video.videoHeight - sHeight) / 2;
    }

    ctx.drawImage(video, sx, sy, sWidth, sHeight, 0, 0, tempCanvas.width, tempCanvas.height);
    
    ctx.font = `${tempCanvas.width / 10}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    detectedFaces.forEach(face => {
      const { x, y, width, height } = face.detection.box;
      const centerX = x + width / 2;
      const centerY = y + height / 2;
      ctx.fillText(emojiMap[face.dominantEmotion], centerX, centerY);
    });

    const link = document.createElement('a');
    link.download = 'facemoji-group.png';
    link.href = tempCanvas.toDataURL('image/png');
    link.click();

    toast({
      title: 'Snapshot Downloaded!',
      description: 'Your FaceMoji has been saved.',
    });
  };
  
  React.useEffect(() => {
    // We only want to load models, not start video
    // The cleanup function will still stop the video if the component unmounts
    return () => {
      stopVideo();
    };
  }, [stopVideo]);

  const dominantFace = detectedFaces.length > 0 ? detectedFaces[0] : null;

  return (
    <div ref={containerRef} className="relative h-full w-full bg-secondary">
      <video
        ref={videoRef}
        onPlay={handleVideoPlay}
        autoPlay
        muted
        playsInline
        className="absolute h-full w-full object-cover"
      />
      {detectedFaces.map((face, i) => (
        <div
          key={i}
          className="pointer-events-none absolute transition-all duration-200"
          style={{
            left: face.detection.box.x,
            top: face.detection.box.y,
            width: face.detection.box.width,
            height: face.detection.box.height,
          }}
        >
          <span
            className="flex h-full w-full items-center justify-center text-5xl drop-shadow-lg sm:text-7xl"
            style={{ fontSize: face.detection.box.width * 0.6 }}
          >
            {emojiMap[face.dominantEmotion]}
          </span>
        </div>
      ))}
      {detectionState === 'loading_models' && (
         <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/90 p-4 text-center">
          <LoaderCircle className="h-12 w-12 animate-spin text-primary" />
          <p className="mt-4 text-lg text-muted-foreground">Loading AI models...</p>
        </div>
      )}
      {hasCameraPermission === false && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/90 p-4 text-center">
          <Alert variant="destructive" className="max-w-md">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Camera Access Denied</AlertTitle>
            <AlertDescription>
              Please enable camera permissions in your browser settings to use
              this feature.
            </AlertDescription>
          </Alert>
        </div>
      )}
      <div className="absolute inset-0 flex items-center justify-center bg-black/30 p-4 opacity-0 transition-opacity hover:opacity-100">
        <div className="flex flex-col items-center gap-4 sm:flex-row">
          {(detectionState === 'stopped' ||
            detectionState === 'error') &&
            hasCameraPermission !== false && (
              <Button
                size="lg"
                onClick={startVideo}
                disabled={
                  detectionState === 'loading_models' ||
                  detectionState === 'initializing'
                }
              >
                {detectionState === 'loading_models' ||
                detectionState === 'initializing' ? (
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
              <Button
                size="lg"
                onClick={handleDownload}
                className="bg-accent text-accent-foreground hover:bg-accent/90"
              >
                <Download />
                Download
              </Button>
            </>
          )}
        </div>
      </div>

      {detectionState === 'error' && hasCameraPermission !== false && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/90 p-4 text-center">
          <AlertCircle className="h-12 w-12 text-destructive" />
          <h3 className="mt-4 text-lg font-semibold">An Error Occurred</h3>
          <p className="mt-2 text-sm text-muted-foreground">{errorMessage}</p>
          <Button onClick={startVideo} className="mt-6">
            Try Again
          </Button>
        </div>
      )}

      {detectionState === 'running' && detectedFaces.length > 0 && (
        <div className="animate-in fade-in absolute bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:w-80 rounded-lg bg-card/80 p-4 shadow-lg backdrop-blur-sm">
          <div className="mb-2 flex items-center gap-2">
            <Users className="text-primary" />
            <h4 className="font-semibold">Emotion Analysis</h4>
            <Badge variant="secondary" className="ml-auto">
              {detectedFaces.length} Face(s)
            </Badge>
          </div>
          {dominantFace && (
            <div className="space-y-2">
              {Object.entries(dominantFace.expressions)
                .sort(([, a], [, b]) => b - a)
                .map(([emotion, score]) => (
                  <div key={emotion}>
                    <div className="mb-1 flex justify-between text-sm">
                      <span className="capitalize text-muted-foreground">
                        {emotion}
                      </span>
                      <span className="font-medium">
                        {(score * 100).toFixed(1)}%
                      </span>
                    </div>
                    <Progress value={score * 100} className="h-2" />
                  </div>
                ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
