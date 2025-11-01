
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

export type DetectionState =
  | 'idle'
  | 'loading_models'
  | 'initializing'
  | 'running'
  | 'stopped'
  | 'error';

export type FaceDetection = {
  detection: faceapi.Detection;
  expressions: faceapi.FaceExpressions;
  dominantEmotion: Emotion;
};

const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model/';

export default function EmojiCam({
  onDetectionChange,
  emojiMap,
  videoRef,
  detectionState,
  startVideo,
  stopVideo,
  hasCameraPermission,
}: {
  onDetectionChange: (faces: FaceDetection[], state: DetectionState) => void;
  emojiMap: EmotionEmojiMap;
  videoRef: React.RefObject<HTMLVideoElement>;
  detectionState: DetectionState;
  startVideo: () => void;
  stopVideo: () => void;
  hasCameraPermission: boolean | undefined;
}) {
  const [detectedFaces, setDetectedFaces] = React.useState<FaceDetection[]>([]);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const animationFrameRef = React.useRef<number>();
  const isDetectingRef = React.useRef<boolean>(false);
  const { toast } = useToast();

  const runDetection = React.useCallback(async () => {
    if (isDetectingRef.current || !videoRef.current || videoRef.current.paused || videoRef.current.ended) {
      animationFrameRef.current = requestAnimationFrame(runDetection);
      return;
    }

    if (!containerRef.current) {
        animationFrameRef.current = requestAnimationFrame(runDetection);
        return;
    }

    isDetectingRef.current = true;
    
    const video = videoRef.current;
    const container = containerRef.current;
    
    const displaySize = {
        width: container.clientWidth,
        height: container.clientHeight,
    };
    faceapi.matchDimensions(container, displaySize);

    const detections = await faceapi
        .detectAllFaces(video, new faceapi.TinyFaceDetectorOptions({ scoreThreshold: 0.5 }))
        .withFaceExpressions();
    
    const resizedDetections = faceapi.resizeResults(detections, displaySize);

    if (resizedDetections.length > 0) {
        const faces = resizedDetections.map(d => {
            const dominantEmotion = Object.entries(d.expressions).reduce((a, b) => b[1] > a[1] ? b : a)[0] as Emotion;
            return { ...d, dominantEmotion };
        });
        setDetectedFaces(faces);
        onDetectionChange(faces, 'running');
    } else {
        setDetectedFaces([]);
        onDetectionChange([], 'running');
    }
    
    isDetectingRef.current = false;
    animationFrameRef.current = requestAnimationFrame(runDetection);
  }, [videoRef, onDetectionChange]);


  React.useEffect(() => {
    if (detectionState === 'running' && !animationFrameRef.current) {
      isDetectingRef.current = false;
      animationFrameRef.current = requestAnimationFrame(runDetection);
    } else if (detectionState !== 'running' && animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = undefined;
    }
    
    return () => {
        if(animationFrameRef.current) {
            cancelAnimationFrame(animationFrameRef.current);
        }
    }
  }, [detectionState, runDetection]);

  const primaryFace = detectedFaces.sort((a, b) => b.detection.box.width - a.detection.box.width)[0];


  return (
    <div ref={containerRef} className="relative h-full w-full bg-secondary rounded-lg overflow-hidden shadow-lg">
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        className="absolute h-full w-full object-cover"
        style={{ transform: 'scaleX(-1)' }}
      />
      
      {detectedFaces.map((face, i) => (
        <div
          key={i}
          className="absolute text-4xl"
          style={{
            left: face.detection.box.x,
            top: face.detection.box.y - 40,
          }}
        >
          {emojiMap[face.dominantEmotion]}
        </div>
      ))}
      
      {primaryFace && (
        <div
            className="absolute rounded-lg border-2 border-primary p-2 bg-background/50 backdrop-blur-sm"
            style={{
                width: primaryFace.detection.box.width,
                height: primaryFace.detection.box.height,
                left: primaryFace.detection.box.x,
                top: primaryFace.detection.box.y,
            }}
        >
            <div className="absolute -bottom-24 left-0 w-full bg-background/80 p-2 rounded-lg text-xs">
                <h4 className="font-bold mb-1">Emotion Analysis</h4>
                {Object.entries(primaryFace.expressions).map(([emotion, score]) => (
                    <div key={emotion} className="flex items-center gap-2">
                        <span className="w-16 capitalize text-muted-foreground">{emotion}</span>
                        <Progress value={score * 100} className="h-1.5" />
                    </div>
                ))}
            </div>
        </div>
      )}


      {(detectionState === 'stopped' || detectionState === 'loading_models' || detectionState === 'initializing' || hasCameraPermission === false) && (
         <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/90 p-4 text-center">
            {detectionState === 'loading_models' && (
              <>
                <LoaderCircle className="h-12 w-12 animate-spin text-primary" />
                <p className="mt-4 text-lg text-muted-foreground">Loading AI models...</p>
              </>
            )}
            {detectionState === 'initializing' && (
              <>
                <LoaderCircle className="h-12 w-12 animate-spin text-primary" />
                <p className="mt-4 text-lg text-muted-foreground">Initializing camera...</p>
              </>
            )}
            {hasCameraPermission === false && (
                <Alert variant="destructive" className="max-w-md">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Camera Access Denied</AlertTitle>
                    <AlertDescription>
                    Please enable camera permissions in your browser settings to use
                    this feature.
                    </AlertDescription>
                </Alert>
            )}
            {detectionState === 'stopped' && hasCameraPermission !== false && (
                <div className='flex flex-col items-center justify-center'>
                    <Camera className="h-16 w-16 text-muted-foreground/50 mb-4" />
                    <h3 className="text-xl font-semibold">Camera is off</h3>
                    <p className="text-muted-foreground">Press the "Start Camera" button to begin.</p>
                </div>
            )}
        </div>
      )}

      {detectionState === 'error' && hasCameraPermission !== false && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/90 p-4 text-center">
          <AlertCircle className="h-12 w-12 text-destructive" />
          <h3 className="mt-4 text-lg font-semibold">An Error Occurred</h3>
          <p className="mt-2 text-sm text-muted-foreground">Could not start camera.</p>
          <Button onClick={startVideo} className="mt-6">
            Try Again
          </Button>
        </div>
      )}

      {detectionState === 'running' && detectedFaces.length > 1 && (
        <Badge variant="secondary" className="absolute top-4 left-4">
            <Users className="mr-2" />
            {detectedFaces.length} Faces Detected
        </Badge>
      )}
    </div>
  );
}
